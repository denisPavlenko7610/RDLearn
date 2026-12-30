# Разговор, а не допрос

После ответа человек пишет: «А за кошку?» Для поиска это вопрос ни о чём: два слова и никакого смысла. Нужно хранить разговор и перед поиском превращать такие вопросы в **самостоятельные**: «Сколько стоит провезти кошку?»

## Архив Горизонта

Кай подошёл к окошку: «Сколько за собаку?» — «Пятнадцать». — «А за кошку?» Помощник молча смотрел на него. Он уже забыл, о чём речь. Кай вздохнул и начал сначала, потом ещё раз, потом нарисовал кошку.

## Хранить

```python change src/archivist/tables.py
-from sqlalchemy.dialects.postgresql import TSVECTOR
+from sqlalchemy.dialects.postgresql import JSONB, TSVECTOR
 from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
```

```python change src/archivist/tables.py
     words: Mapped[str] = mapped_column(
         TSVECTOR, Computed("to_tsvector('russian', heading || ' ' || text)", persisted=True), deferred=True
     )
+
+
+class Talk(Base):
+    __tablename__ = "talks"
+
+    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
+    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
+
+
+class Turn(Base):
+    """One question and its answer, exactly as the person saw them."""
+
+    __tablename__ = "turns"
+
+    id: Mapped[int] = mapped_column(Identity(), primary_key=True)
+    talk_id: Mapped[UUID] = mapped_column(ForeignKey("talks.id", ondelete="CASCADE"), index=True)
+    question: Mapped[str]
+    searched: Mapped[str]
+    answer: Mapped[str]
+    known: Mapped[bool]
+    sources: Mapped[list[dict]] = mapped_column(JSONB)
+    version: Mapped[str]
+    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
```

- `searched` это вопрос, который ушёл в поиск. Без него не понять, почему нашлось не то.
- `sources` хранит источники **как показали**. Документ завтра изменят, а ответ останется объяснимым.
- `version` это версия промпта.

```python file migrations/versions/0005_talks.py
"""talks"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSONB

revision = "0005"
down_revision = "0004"


def upgrade() -> None:
    op.create_table(
        "talks",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_talks"),
    )
    op.create_table(
        "turns",
        sa.Column("id", sa.Integer(), sa.Identity(), nullable=False),
        sa.Column("talk_id", sa.Uuid(), nullable=False),
        sa.Column("question", sa.Text(), nullable=False),
        sa.Column("searched", sa.Text(), nullable=False),
        sa.Column("answer", sa.Text(), nullable=False),
        sa.Column("known", sa.Boolean(), nullable=False),
        sa.Column("sources", JSONB(), nullable=False),
        sa.Column("version", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["talk_id"], ["talks.id"], name="fk_turns_talk_id", ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id", name="pk_turns"),
    )
    op.create_index("ix_turns_talk_id", "turns", ["talk_id"])


def downgrade() -> None:
    op.drop_table("turns")
    op.drop_table("talks")
```

```quiz av-q-1501
Почему источники кладём в JSONB, а не ссылаемся на строки `chunks`?
- [x] Куски удалят при следующем чтении документа, а ответ должен помнить, что показывал
- [ ] JSONB занимает меньше места
- [ ] Ссылки не работают с векторами
> Это снимок прошлого, а не связь с настоящим. Так же в чеке хранят цену, а не ссылку на товар.
```

## Сделать вопрос самостоятельным

```python change src/archivist/prompts.py
 REPAIR = """\
 В ответе ошибки: {problems}.
 Перечитай источники и ответь заново по тем же правилам. Не получается исправить, напиши: НЕ ЗНАЮ."""
+
+REWRITE = """\
+Перепиши новый вопрос так, чтобы он был понятен без разговора: замени «он», «это», «а за кошку?» на то, о чём речь.
+Не отвечай на вопрос и ничего не добавляй. Если вопрос и так понятен, повтори его слово в слово."""
```

```python change src/archivist/fakes.py
     def reply(prompt: str) -> str:
         """Repeats the sentence that has the most words in common with the question."""
+        if "<источник" not in prompt:
+            questions = re.findall(r"(?:Человек|Новый вопрос): (.+)", prompt)
+            return " ".join(questions[-2:] if questions[-1].lower().startswith("а ") else questions[-1:])
         question = roots(prompt.rpartition("Вопрос:")[2])
```

```python file src/archivist/talks.py
from dataclasses import asdict
from uuid import UUID, uuid4

from fastapi.encoders import jsonable_encoder
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from archivist import prompts
from archivist.answer import Answer
from archivist.llm import Models
from archivist.tables import Talk, Turn

REMEMBERED = 4


class UnknownTalk(Exception):
    pass


async def open_talk(db: AsyncSession, talk_id: UUID | None) -> tuple[Talk, list[Turn]]:
    """A new talk, or the old one with its last turns."""
    if talk_id is None:
        talk = Talk(id=uuid4())
        db.add(talk)
        return talk, []
    talk = await db.get(Talk, talk_id)
    if talk is None:
        raise UnknownTalk
    turns = await db.scalars(select(Turn).where(Turn.talk_id == talk_id).order_by(Turn.id.desc()).limit(REMEMBERED))
    return talk, list(turns)[::-1]


async def make_clear(models: Models, turns: list[Turn], question: str) -> str:
    """Turns "and for a cat?" into a question that the search understands."""
    if not turns:
        return question
    said = "\n".join(f"Человек: {turn.question}\nАрхивариус: {turn.answer}" for turn in turns)
    content = f"Разговор:\n{said}\n\nНовый вопрос: {question}"
    reply = await models.chat([{"role": "system", "content": prompts.REWRITE}, {"role": "user", "content": content}])
    clear = reply.text.strip()
    return clear if 0 < len(clear) <= 500 else question


def remember(talk: Talk, question: str, searched: str, answer: Answer) -> Turn:
    return Turn(
        talk_id=talk.id,
        question=question,
        searched=searched,
        answer=answer.text,
        known=answer.known,
        sources=jsonable_encoder([asdict(source) for source in answer.sources]),
        version=prompts.ANSWER_VERSION,
    )
```

Вот что увидит модель, когда человек спросит «А за кошку?»:

```python run
turns = [("Сколько стоит провезти собаку?", "Место стоит 15 монет [1]."), ("А проводника?", "Собака-проводник едет бесплатно [1].")]
question = "А за кошку?"

said = "\n".join(f"Человек: {asked}\nАрхивариус: {answered}" for asked, answered in turns)
print(f"Разговор:\n{said}\n\nНовый вопрос: {question}")
```

```text output
Разговор:
Человек: Сколько стоит провезти собаку?
Архивариус: Место стоит 15 монет [1].
Человек: А проводника?
Архивариус: Собака-проводник едет бесплатно [1].

Новый вопрос: А за кошку?
```

Ждём от неё одну строку: «Сколько стоит провезти кошку?»

```pairs av-q-1502
Соедини строку и её заботу.
if not turns = первый вопрос не тратит лишний вызов модели
limit(REMEMBERED) = разговор на сто вопросов не раздует запрос
clear if 0 < len(clear) <= 500 = модель вернула роман вместо вопроса, берём исходный
list(turns)[::-1] = взяли последние, а показать надо по порядку
> Помощь модели не должна уметь всё сломать. Не получилось, живём как раньше.
```

```predict av-q-1503
Разговор из десяти вопросов, помним четыре. Какие увидит модель?
---
turns = list(range(1, 11))
print(turns[-4:])
= [7, 8, 9, 10]
> Для «а за кошку?» хватает одного-двух. Длинную память добавляют, когда набор разговоров покажет, что её не хватает.
```

Маршрут теперь открывает разговор, проясняет вопрос и запоминает ответ.

```python file src/archivist/ask_routes.py
from uuid import UUID

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select

from archivist.answer import Answer, ask
from archivist.db import Db
from archivist.deps import ModelsDep
from archivist.tables import Turn
from archivist.talks import UnknownTalk, make_clear, open_talk, remember

router = APIRouter(prefix="/api", tags=["ask"])


class Question(BaseModel):
    question: str = Field(min_length=1, max_length=500)
    talk_id: UUID | None = None


class AnswerView(BaseModel):
    talk_id: UUID
    answer: Answer


class TurnView(BaseModel):
    question: str
    answer: Answer


@router.post("/ask")
async def ask_archive(body: Question, db: Db, models: ModelsDep) -> AnswerView:
    try:
        talk, turns = await open_talk(db, body.talk_id)
    except UnknownTalk:
        raise HTTPException(404, "Такого разговора нет") from None
    clear = await make_clear(models, turns, body.question)
    answer = await ask(db, models, clear)
    db.add(remember(talk, body.question, clear, answer))
    await db.commit()
    return AnswerView(talk_id=talk.id, answer=answer)


@router.get("/talks/{talk_id}")
async def show_talk(talk_id: UUID, db: Db) -> list[TurnView]:
    turns = await db.scalars(select(Turn).where(Turn.talk_id == talk_id).order_by(Turn.id))
    return [
        TurnView(question=turn.question, answer={"text": turn.answer, "known": turn.known, "sources": turn.sources})
        for turn in turns
    ]
```

```quiz av-q-1504
Прояснённый вопрос идёт и в поиск, и в модель. А в историю человеку показываем…
- [x] То, что он написал сам
- [ ] Прояснённый
- [ ] Оба рядом
> Увидев вместо своего «а за кошку?» гладкую фразу, человек решит, что кто-то правит его слова. Прояснённый хранится для нас.
```

```bug av-q-1505
После пяти вопросов помощник начал отвечать про собак на вопрос о деньгах. Что случилось?
---
search = " ".join(turn.question for turn in turns) + " " + question <-
answer = await ask(db, models, search)
> Старые вопросы приклеены к новому, и поиск ищет всё сразу. Прояснение **заменяет** вопрос, а не удлиняет его. (Подделка именно так и делает, на то она и подделка.)
```

## Проверка

```python change tests/test_answer.py
-    assert answer["known"] is True
-    assert "15 монет" in answer["text"]
+    answer = answer["answer"]
+    assert answer["known"] is True
+    assert "15 монет" in answer["text"]
```

```python file tests/test_talks.py
from uuid import uuid4

import pytest
from fastapi import FastAPI
from httpx2 import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from archivist.tables import Turn
from tests.samples import ScriptedModels

pytestmark = pytest.mark.anyio


async def ask(client: AsyncClient, question: str, talk_id: str | None = None) -> dict:
    answer = await client.post("/api/ask", json={"question": question, "talk_id": talk_id})
    assert answer.status_code == 200, answer.text
    return answer.json()


async def test_a_short_question_is_understood_from_the_talk(archive: AsyncClient, app: FastAPI, db: AsyncSession):
    app.state.models = models = ScriptedModels(
        "Место стоит 15 монет [1].", "Сколько стоит провезти кошку?", "Тоже 15 монет [1]."
    )
    talk_id = (await ask(archive, "Сколько стоит провезти собаку?"))["talk_id"]

    second = await ask(archive, "А за кошку?", talk_id)

    assert second["talk_id"] == talk_id
    assert "Архивариус: Место стоит 15 монет [1]." in models.asked[1][-1]["content"]
    assert models.asked[2][-1]["content"].endswith("Вопрос: Сколько стоит провезти кошку?")
    turn = (await db.scalars(select(Turn).order_by(Turn.id.desc()).limit(1))).one()
    assert (turn.question, turn.searched) == ("А за кошку?", "Сколько стоит провезти кошку?")
    assert turn.version == "answer@1"


async def test_a_talk_can_be_read_again(archive: AsyncClient):
    first = await ask(archive, "Какая справка нужна для животного?")

    talk = (await archive.get(f"/api/talks/{first['talk_id']}")).json()

    assert talk == [{"question": "Какая справка нужна для животного?", "answer": first["answer"]}]


async def test_a_strange_rewrite_is_ignored(archive: AsyncClient, app: FastAPI):
    app.state.models = models = ScriptedModels("Да [1].", "", "Да [1].")
    talk_id = (await ask(archive, "Можно с собакой?"))["talk_id"]

    await ask(archive, "А с кошкой?", talk_id)

    assert models.asked[2][-1]["content"].endswith("Вопрос: А с кошкой?")


async def test_an_unknown_talk_is_refused(client: AsyncClient):
    answer = await client.post("/api/ask", json={"question": "Ау?", "talk_id": str(uuid4())})

    assert answer.status_code == 404
```

```order av-q-1506
Расставь путь вопроса «А за кошку?».
1. взять последние четыре реплики разговора
2. превратить в «Сколько стоит провезти кошку?»
3. искать и собрать источники
4. ответить и проверить
5. записать всё: сказанное, прояснённое, показанное
> Лишний вызов модели случается только на втором шаге и только внутри разговора.
```

```fill av-q-1507
Чтобы прояснение не замедляло ответ, для него берут модель…
---
settings.rewrite_model = "[[маленькую и быструю|самую большую|обученную с нуля]]"
> Задача простая, а ждёт её человек перед пустым экраном. У нас модель пока одна, но место для второй уже понятно.
```

```work
Записывай так, чтобы потом разобраться
Через неделю кто-нибудь скажет: «Вчера он ответил мне ерунду». Если в таблице лежат только вопрос и ответ, ты разведёшь руками. А у тебя есть что искали, что нашли, какой версией промпта отвечали. Две минуты, и причина известна. Про это спрашивают так: «Пользователь жалуется на ответ недельной давности. Ваши действия?» Начни с фразы: «Открываю запись этого ответа».
```

## Что запомнить

- Короткий вопрос проясняют до поиска, человеку показывают его слова.
- Источники в истории это снимок того, что видел человек.
- Неудачное прояснение ничего не ломает: берём исходный вопрос.
