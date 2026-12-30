# Чтобы счёт не удивил

Обычный запрос стоит серверу миллисекунду. Вопрос Архивариусу занимает видеокарту на десять секунд или стоит настоящих денег. Один скрипт с ошибкой в цикле съест месячный бюджет за ночь. Нужны три предела: на человека в день, на сервер одновременно и на один ответ.

## Архив Горизонта

Кай поспорил, что переспросит архив быстрее, чем тот ответит. К обеду у стойки стояла очередь, а Кай всё спрашивал. Мира положила перед ним стопку из двухсот талонов: «Кончатся, приходи завтра». Очередь разошлась за пять минут.

## Три предела

```diagram
Вопрос <data> | от человека

Талон на день <step> | 200 вопросов, 300 000 токенов

Место у модели <step> | не больше 4 сразу

Время ответа <step> | не дольше 2 минут

Ответ <data> | и запись о расходе
---
Вопрос -> Талон на день
Талон на день -> Место у модели: есть
Место у модели -> Время ответа
Время ответа -> Ответ
---
1. Вопрос > Талон на день: Кончились, отвечаем 429 сразу, модель не трогаем.
2. Талон на день > Место у модели: Пятый ждёт и видит, что ждёт.
3. Место у модели > Время ответа: Зависшая модель не держит место вечно.
4. Время ответа > Ответ: Сколько потрачено, пишем всегда, даже если человек ушёл.
> Каждый предел спасает от своей беды: от человека, от толпы и от поломки.
```

```pairs av-q-2301
Соедини предел и беду.
Вопросы в день = скрипт, который спрашивает в цикле
Токены в день = двадцать вопросов, но каждый на огромных источниках
Четыре ответа сразу = после объявления пришли все и одновременно
Две минуты на ответ = модель зависла и молчит
> Один предел вместо четырёх всегда либо мешает честным, либо пропускает беду.
```

## Кто сколько потратил

```python change src/archivist/tables.py
     teams: Mapped[list[str]] = mapped_column(ARRAY(Text), default=list, server_default="{}")
     created_at: Mapped[datetime] = mapped_column(server_default=func.now())
 
 
+class Spending(Base):
+    """What a person has used in one day."""
+
+    __tablename__ = "spending"
+
+    person_id: Mapped[UUID] = mapped_column(ForeignKey("people.id", ondelete="CASCADE"), primary_key=True)
+    day: Mapped[date] = mapped_column(primary_key=True)
+    questions: Mapped[int] = mapped_column(default=0, server_default="0")
+    tokens: Mapped[int] = mapped_column(default=0, server_default="0")
+
+
 class Talk(Base):
```

```python change src/archivist/tables.py
-from datetime import datetime
+from datetime import date, datetime
 from uuid import UUID, uuid4
```

```python file migrations/versions/0008_spending.py
"""spending"""

import sqlalchemy as sa
from alembic import op

revision = "0008"
down_revision = "0007"


def upgrade() -> None:
    op.create_table(
        "spending",
        sa.Column("person_id", sa.Uuid(), nullable=False),
        sa.Column("day", sa.Date(), nullable=False),
        sa.Column("questions", sa.Integer(), server_default="0", nullable=False),
        sa.Column("tokens", sa.Integer(), server_default="0", nullable=False),
        sa.ForeignKeyConstraint(["person_id"], ["people.id"], name="fk_spending_person_id", ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("person_id", "day", name="pk_spending"),
    )


def downgrade() -> None:
    op.drop_table("spending")
```

```bug av-q-2302
Предел 200, а человек задал 214 вопросов: послал пачку сразу. Где щель?
---
spent = await db.get(Spending, (person.id, today))
if spent.questions >= limit: <-
    raise HTTPException(429)
spent.questions += 1
await db.commit()
> Пачка запросов прочитала одно и то же число 199, и все решили, что можно. Проверка и прибавка должны быть **одним** действием базы.
```

```python file src/archivist/limits.py
from collections.abc import AsyncIterator
from datetime import UTC, datetime, time, timedelta
from typing import Annotated

from fastapi import Depends, HTTPException, Request
from sqlalchemy import update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from archivist.db import Db
from archivist.llm import Message, Models, Reply
from archivist.people import PersonDep
from archivist.settings import Settings
from archivist.tables import Person, Spending


def now() -> datetime:
    return datetime.now(UTC)


async def take_ticket(db: AsyncSession, settings: Settings, person: Person) -> bool:
    """One statement checks the limit and counts the question, so a hundred requests at once cannot slip through."""
    first = insert(Spending).values(person_id=person.id, day=now().date(), questions=1)
    ticket = first.on_conflict_do_update(
        index_elements=[Spending.person_id, Spending.day],
        set_={"questions": Spending.questions + 1},
        where=(Spending.questions < settings.daily_questions) & (Spending.tokens < settings.daily_tokens),
    )
    taken = await db.scalar(ticket.returning(Spending.questions))
    await db.commit()
    return taken is not None


async def write_down(db: AsyncSession, person: Person, tokens: int) -> None:
    mine = (Spending.person_id == person.id) & (Spending.day == now().date())
    await db.execute(update(Spending).where(mine).values(tokens=Spending.tokens + tokens))
    await db.commit()


async def need_ticket(request: Request, db: Db, person: PersonDep) -> None:
    if await take_ticket(db, request.app.state.settings, person):
        return
    tomorrow = datetime.combine(now().date() + timedelta(days=1), time(), UTC)
    wait = str(int((tomorrow - now()).total_seconds()) + 1)
    raise HTTPException(429, "На сегодня вопросы закончились. Приходи завтра.", headers={"Retry-After": wait})


Ticket = Depends(need_ticket)


class CountingModels:
    """The same door to the models with a meter on it."""

    def __init__(self, models: Models):
        self.models = models
        self.tokens = 0

    async def embed(self, texts: list[str]) -> list[list[float]]:
        return await self.models.embed(texts)

    async def chat(self, messages: list[Message], tools: list[dict] | None = None) -> Reply:
        return self.count(await self.models.chat(messages, tools))

    async def stream(self, messages: list[Message]) -> AsyncIterator[str | Reply]:
        text, counted = "", False
        try:
            async for piece in self.models.stream(messages):
                if isinstance(piece, str):
                    text += piece
                else:
                    self.count(piece)
                    counted = True
                yield piece
        finally:
            if not counted:  # Nobody has listened to the end, so this is only a guess.
                self.tokens += (sum(len(message["content"]) for message in messages) + len(text)) // 3

    def count(self, reply: Reply) -> Reply:
        self.tokens += reply.input_tokens + reply.output_tokens
        return reply


def get_counting(request: Request) -> CountingModels:
    return CountingModels(request.app.state.models)


CountingDep = Annotated[CountingModels, Depends(get_counting)]
```

```quiz av-q-2303
`CountingModels` умеет всё то же, что и `Models`, только считает. Как называется такой приём?
- [ ] Одиночка
- [x] Декоратор: обёртка с тем же лицом и одной новой заботой
- [ ] Фабрика
> Поток обещает точный расход в самом конце. Человек ушёл раньше, и мы оцениваем на глаз: три буквы на токен. Поиск, агент и ответ не заметили счётчика. Завтра такой же обёрткой добавим записи о скорости.
```

## Очередь и время

```python change src/archivist/settings.py
     embedding_model: str = "bge-m3"
     chat_model: str = "qwen3:8b"
+
+    # What one person may use in a day, and what the server can stand.
+    daily_questions: int = 200
+    daily_tokens: int = 300_000
+    answers_at_once: int = 4
+    answer_seconds: int = 120
+    answer_tokens: int = 2000
```

```python change src/archivist/ask_routes.py
-@router.post("/ask", response_class=EventSourceResponse)
+@router.post("/ask", response_class=EventSourceResponse, dependencies=[Ticket])
 async def ask_archive(
     body: Question,
+    request: Request,
     db: Db,
-    models: ModelsDep,
+    models: CountingDep,
     person: PersonDep,
     known: Annotated[tuple[Talk, list[Turn]], Depends(find_talk)],
 ) -> AsyncIterator[ServerSentEvent]:
     talk, turns = known
+    settings, places = request.app.state.settings, request.app.state.places
     try:
-        clear = await make_clear(models, turns, body.question)
-        async for event in investigate(db, models, person, clear):
-            if isinstance(event, Step):
-                yield ServerSentEvent(event="step", data=Text(text=event.text))
-            elif isinstance(event, str):
-                yield ServerSentEvent(event="word", data=Text(text=event))
-            else:
-                db.add(remember(talk, body.question, clear, event))
-                await db.commit()
-                yield ServerSentEvent(event="done", data=AnswerView(talk_id=talk.id, answer=event))
+        if places.locked():
+            yield ServerSentEvent(event="step", data=Text(text="Жду очереди"))
+        async with places, asyncio.timeout(settings.answer_seconds):
+            clear = await make_clear(models, turns, body.question)
+            async for event in investigate(db, models, person, clear):
+                if isinstance(event, Step):
+                    yield ServerSentEvent(event="step", data=Text(text=event.text))
+                elif isinstance(event, str):
+                    yield ServerSentEvent(event="word", data=Text(text=event))
+                else:
+                    db.add(remember(talk, body.question, clear, event))
+                    await db.commit()
+                    yield ServerSentEvent(event="done", data=AnswerView(talk_id=talk.id, answer=event))
     except Exception:
         # The status 200 has already gone, so the trouble travels as an event too.
         log.exception("The answer in the talk %s is broken", talk.id)
         yield ServerSentEvent(event="error", data=Text(text="Не получилось ответить. Попробуй ещё раз."))
+    finally:
+        # The person may have closed the page, but the tokens are already spent.
+        with CancelScope(shield=True):
+            async with request.app.state.sessions() as fresh:
+                await write_down(fresh, person, models.tokens)
```

```python change src/archivist/ask_routes.py
+import asyncio
 import logging
 from collections.abc import AsyncIterator
```

```python change src/archivist/ask_routes.py
-from fastapi import APIRouter, Depends, HTTPException
+from anyio import CancelScope
+from fastapi import APIRouter, Depends, HTTPException, Request
 from fastapi.sse import EventSourceResponse, ServerSentEvent
```

```python change src/archivist/ask_routes.py
-from archivist.deps import ModelsDep
+from archivist.limits import CountingDep, Ticket, write_down
 from archivist.people import PersonDep
```

```python change src/archivist/main.py
     app.state.files = FileStore(settings.files_dir, settings.max_file_mb * 1024**2)
+    app.state.places = asyncio.Semaphore(settings.answers_at_once)
     async with app.state.mcp.session_manager.run():
```

```python change src/archivist/main.py
+import asyncio
 from collections.abc import AsyncIterator
 from contextlib import asynccontextmanager
```

```quiz av-q-2304
Человек закрыл вкладку посреди ответа. Зачем в `finally` стоит `CancelScope(shield=True)`?
- [x] Запрос уже отменён, и без щита запись в базу оборвётся на первом же `await`
- [ ] Чтобы человек дочитал ответ
- [ ] Чтобы модель договорила
> Отмена касается всего, что ждёт. Щит говорит: «вот это короткое дело доведи до конца». Прятать под ним долгую работу нельзя.
```

Последний предел дверь ставит самой модели: сколько слов можно сказать. Иначе однажды она начнёт повторять одну фразу до утра.

```python change src/archivist/llm.py
             api_key=settings.model_key.get_secret_value(),
             timeout=60,
             max_retries=2,
         )
+        self.rules = {"model": settings.chat_model, "temperature": 0, "max_tokens": settings.answer_tokens}
 
```

```python change src/archivist/llm.py
         extra = {"tools": tools} if tools else {}
-        answer = await self.client.chat.completions.create(
-            model=self.settings.chat_model, messages=messages, temperature=0, **extra
-        )
+        answer = await self.client.chat.completions.create(messages=messages, **self.rules, **extra)
         usage, message = answer.usage, answer.choices[0].message
```

```python change src/archivist/llm.py
         chunks = await self.client.chat.completions.create(
-            model=self.settings.chat_model,
-            messages=messages,
-            temperature=0,
-            stream=True,
-            stream_options={"include_usage": True},
+            messages=messages, stream=True, stream_options={"include_usage": True}, **self.rules
         )
```

```quiz av-q-2305
Сервер запущен в двух копиях. Сколько ответов пойдёт одновременно при `answers_at_once = 4`?
- [ ] Четыре
- [x] Восемь: семафор живёт в памяти одной программы
- [ ] Два
> Дневной предел лежит в базе и один на всех, а место у модели считает каждая копия сама. Помни об этом, когда добавишь вторую.
```

## Проверка

```python file tests/test_limits.py
import asyncio
from collections.abc import AsyncIterator

import pytest
from fastapi import FastAPI
from httpx2 import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from archivist.limits import CountingModels
from archivist.llm import Message, Reply
from archivist.tables import Spending
from tests.conftest import Enter
from tests.samples import ScriptedModels, read_events

pytestmark = pytest.mark.anyio
BODY = {"question": "Сколько стоит провезти собаку?"}


async def test_a_hundred_at_once_do_not_slip_through(archive: AsyncClient, app: FastAPI, enter: Enter):
    app.state.settings.daily_questions = 3

    answers = await asyncio.gather(*[archive.post("/api/ask", json=BODY) for _ in range(10)])

    assert sorted(answer.status_code for answer in answers) == [200] * 3 + [429] * 7
    [refused, *_] = [answer for answer in answers if answer.status_code == 429]
    assert 0 < int(refused.headers["retry-after"]) <= 86400
    assert (await (await enter("Рен")).post("/api/ask", json=BODY)).status_code == 200


async def test_the_tokens_of_every_call_are_counted(archive: AsyncClient, app: FastAPI, db: AsyncSession):
    app.state.models = ScriptedModels("Место стоит 50 монет [1].", "Место стоит 15 монет [1].")
    app.state.settings.daily_tokens = 200

    await archive.post("/api/ask", json=BODY)

    spent = (await db.scalars(select(Spending))).one()
    assert (spent.questions, spent.tokens) == (1, 220)
    assert (await archive.post("/api/ask", json=BODY)).status_code == 429


class SlowModels(ScriptedModels):
    async def stream(self, messages: list[Message]) -> AsyncIterator[str | Reply]:
        await asyncio.sleep(5)
        yield Reply("НЕ ЗНАЮ")


async def test_a_person_who_has_left_still_pays():
    models = CountingModels(ScriptedModels("раз два три"))
    messages = [{"role": "user", "content": "Вопрос: " + "а" * 300}]

    words = models.stream(messages)
    await anext(words)
    await words.aclose()

    assert 100 < models.tokens < 110


async def test_a_frozen_model_gives_its_place_back(archive: AsyncClient, app: FastAPI):
    app.state.places = asyncio.Semaphore(1)
    app.state.settings.answer_seconds = 0.2
    app.state.models = SlowModels()

    answers = await asyncio.gather(*[archive.post("/api/ask", json=BODY) for _ in range(2)])

    first, second = (read_events(answer.text) for answer in answers)
    assert first[-1][0] == second[-1][0] == "error"
    assert "Жду очереди" in str(first) + str(second)
    assert not app.state.places.locked()
```

```predict av-q-2306
Ответ в среднем занимает 9 секунд, мест четыре. Сколько вопросов в час выдержит сервер?
---
print(4 * 3600 // 9)
= 1600
> Это потолок. Половину часа люди спят, а в 9 утра приходят все, поэтому планируют по самому шумному часу, а не по среднему.
```

```python run
DAILY, PRICE_PER_MILLION = 300_000, 0.40
people = 25
worst = people * DAILY / 1_000_000 * PRICE_PER_MILLION
print(f"худший день: ${worst:.2f}")
print(f"худший месяц: ${worst * 30:.2f}")
```

```text output
худший день: $3.00
худший месяц: $90.00
```

Цена в примере условная, подставь свою. Важно, что **худший** счёт теперь считается заранее, до того как включили сервер.

```order av-q-2307
Расставь, что делать, когда предел мешает честному человеку.
1. посмотреть, на что ушли его токены
2. уменьшить лишнее: источники, повторы, шаги агента
3. поднять предел ему или всем
> Большой расход часто означает не жадность, а плохой поиск: агент ходит кругами, потому что не находит.
```

```work
Сколько стоит один ответ?
Этот вопрос задаст любой, кто платит. Заготовь три числа: токенов на простой вопрос, токенов на вопрос с агентом и худший счёт за месяц. Их не надо вспоминать, они лежат в таблице `spending`. Фраза «средний вопрос обходится в 2 100 токенов, а потолок счёта я знаю заранее» отличает проект, который можно показывать людям, от игрушки с ключом разработчика внутри.
```

## Что запомнить

- Пределов три: на человека, на сервер, на один ответ.
- Проверка и счёт это одно действие базы, иначе пачка запросов проскочит.
- Расход пишется в `finally` под щитом: ушедший человек всё равно потратил токены.
