# Слова и смысл вместе

Поиск по смыслу понимает, что «пёс» это собака, но теряется на «приказ № 118-К». Поиск по словам наоборот. Поэтому хорошие системы держат **оба** и складывают их списки. У нас это один запрос к одной базе.

## Архив Горизонта

Дельта ищет по смыслу и приносит «что-то похожее на приказ». Иона ищет по номеру и приносит приказ. Вопрос «что там решили про собак в сто восемнадцатом» они нашли только вдвоём.

## Слова в базе

PostgreSQL умеет искать по словам сам: приводит их к основе («собаке», «собаки» → «собак»), выбрасывает «и», «на», «ли» и держит для этого индекс. Столбец со словами пусть считает **сама база**.

```python change src/archivist/tables.py
-from sqlalchemy import DateTime, ForeignKey, Identity, Index, MetaData, Text, func
+from sqlalchemy import Computed, DateTime, ForeignKey, Identity, Index, MetaData, Text, func
+from sqlalchemy.dialects.postgresql import TSVECTOR
 from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
```

```python change src/archivist/tables.py
             postgresql_ops={"embedding": "vector_cosine_ops"},
         ),
+        Index(None, "words", postgresql_using="gin"),
     )
```

```python change src/archivist/tables.py
     embedding: Mapped[list[float]] = mapped_column(Vector(EMBEDDING_SIZE), deferred=True)
+    words: Mapped[str] = mapped_column(
+        TSVECTOR, Computed("to_tsvector('russian', heading || ' ' || text)", persisted=True), deferred=True
+    )
```

```python file migrations/versions/0004_words.py
"""words"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import TSVECTOR

revision = "0004"
down_revision = "0003"


def upgrade() -> None:
    words = sa.Computed("to_tsvector('russian', heading || ' ' || text)", persisted=True)
    op.add_column("chunks", sa.Column("words", TSVECTOR(), words, nullable=False))
    op.create_index("ix_chunks_words", "chunks", ["words"], postgresql_using="gin")


def downgrade() -> None:
    op.drop_column("chunks", "words")
```

```quiz av-q-1001
Почему столбец `words` считает база, а не Python?
- [x] Он не может разойтись с текстом: поменялся текст, поменялись и слова
- [ ] Python не умеет русский
- [ ] Так красивее
> Чем меньше мест, где можно забыть обновить, тем меньше странных ночей.
```

Готовый способ `plainto_tsquery` требует **всех** слов вопроса сразу. Человек спрашивает «можно ли взять в каюту кошку весом 5 кг», и куска со всеми словами нет. Поэтому заменим «и» на «или», а порядок решит, сколько слов совпало и как близко.

```python run
question = "'кают' & 'кошк' & 'вес' & 'кг'"
chunks = {
    "собаки и кошки": {"собак", "кошк", "вес", "кг", "кают"},
    "документы": {"справк", "ветеринар"},
    "птицы": {"клетк", "кг"},
}
words = {word.strip("' ") for word in question.split("&")}
print("все слова:", [name for name, has in chunks.items() if words <= has])
print("хоть одно:", sorted(((len(words & has), name) for name, has in chunks.items() if words & has), reverse=True))
```

```text output
все слова: ['собаки и кошки']
хоть одно: [(4, 'собаки и кошки'), (1, 'птицы')]
```

## Сложить два списка

Оценки двух поисков несравнимы: у одного расстояние, у другого вес слов. Зато сравнимы **места**. Каждый кусок получает `1 / (60 + место)` из каждого списка, где он есть, и сумма решает. Это RRF, слияние по местам.

```python run
def merge(*lists):
    score = {}
    for names in lists:
        for place, name in enumerate(names, 1):
            score[name] = score.get(name, 0) + 1 / (60 + place)
    return [(name, round(value, 4)) for name, value in sorted(score.items(), key=lambda item: -item[1])]

by_words = ["приказ 118", "собаки", "билеты"]
by_meaning = ["собаки", "птицы", "приказ 118"]
print(merge(by_words, by_meaning))
```

```text output
[('собаки', 0.0325), ('приказ 118', 0.0323), ('птицы', 0.0161), ('билеты', 0.0159)]
```

```predict av-q-1002
Кусок на втором месте в обоих списках против куска на первом месте только в одном. Кто выше?
---
both, one = 1 / 62 + 1 / 62, 1 / 61
print("оба" if both > one else "один")
= оба
> Согласие двух разных способов ценнее победы в одном. В этом и смысл слияния.
```

## Один запрос

```python file src/archivist/search.py
from dataclasses import dataclass
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from archivist.llm import Models

BY_WORDS = """
    SELECT id, row_number() OVER (ORDER BY ts_rank_cd(words, question) DESC, id) AS place
    FROM chunks, CAST(replace(CAST(plainto_tsquery('russian', :question) AS text), '&', '|') AS tsquery) AS question
    WHERE words @@ question
    ORDER BY place
    LIMIT 30
"""
BY_MEANING = """
    SELECT id, row_number() OVER (ORDER BY distance) AS place
    FROM (
        SELECT id, embedding <=> CAST(:vector AS vector) AS distance
        FROM chunks
        ORDER BY embedding <=> CAST(:vector AS vector)
        LIMIT 30
    ) AS nearest
"""
# Scores of the two ways cannot be compared, places can: the best chunk is high in both lists.
QUERY = """
WITH found AS (({ways}))
SELECT chunks.id AS chunk_id, document_id, documents.name AS document, position, page, heading, text,
    1 - (embedding <=> CAST(:vector AS vector)) AS similarity
FROM found
JOIN chunks USING (id)
JOIN documents ON documents.id = document_id
GROUP BY chunks.id, documents.id
ORDER BY sum(1.0 / (60 + place)) DESC, chunks.id
LIMIT :count
"""
WAYS = {"words": BY_WORDS, "meaning": BY_MEANING}


@dataclass(frozen=True)
class Found:
    chunk_id: int
    document_id: UUID
    document: str
    position: int
    page: int
    heading: str
    text: str
    similarity: float


async def find(
    db: AsyncSession, models: Models, question: str, count: int = 5, ways: tuple[str, ...] = tuple(WAYS)
) -> list[Found]:
    [vector] = await models.embed([question])
    query = text(QUERY.format(ways=") UNION ALL (".join(WAYS[way] for way in ways)))
    rows = await db.execute(query, {"question": question, "vector": str(vector), "count": count})
    return [Found(**row) for row in rows.mappings()]
```

```walk
found = [("words", 7, 1), ("words", 9, 2), ("meaning", 9, 1)]
score = {}
for way, chunk, place in found:
    score[chunk] = score.get(chunk, 0) + 1 / (60 + place)
print(max(score, key=score.get))
---
Два списка сложены в один: `UNION ALL`.
> 1
Пока ни у кого нет очков.
> 2
Каждая строка приносит очки своему куску: `GROUP BY` и `sum`.
> 3-4
Девятый был в обоих списках и победил седьмого.
> 5
```

```bug av-q-1003
Кто-то спросил: «покажи '; DROP TABLE chunks». Какой вариант запроса опасен?
---
params = {"question": question, "count": count}
rows = await db.execute(text(QUERY), params)
rows = await db.execute(text(f"SELECT ... WHERE text LIKE '%{question}%'")) <-
> Текст человека вклеен в запрос. У нас он всегда параметр, а вклеиваются только свои постоянные куски из `WAYS`.
```

Маршрут для поиска пригодится и странице, и тебе самому при отладке.

```python file src/archivist/deps.py
from typing import Annotated

from fastapi import Depends, Request

from archivist.llm import Models


def get_models(request: Request) -> Models:
    return request.app.state.models


ModelsDep = Annotated[Models, Depends(get_models)]
```

```python file src/archivist/search_routes.py
from fastapi import APIRouter, Query

from archivist.db import Db
from archivist.deps import ModelsDep
from archivist.search import Found, find

router = APIRouter(prefix="/api/search", tags=["search"])


@router.get("")
async def search(db: Db, models: ModelsDep, question: str = Query(min_length=1, max_length=500)) -> list[Found]:
    """Shows what the answer would be made of. The first thing to look at when an answer is strange."""
    return await find(db, models, question)
```

```python change src/archivist/main.py
 from archivist.llm import Models, open_models
+from archivist.search_routes import router as search
 from archivist.settings import Settings
```

```python change src/archivist/main.py
     app.include_router(documents)
+    app.include_router(search)
```

Прочитанный архив понадобится ещё не раз, поэтому он тоже живёт в общем файле тестов.

```python change tests/conftest.py
 SERVER = os.environ.get("ARCHIVIST_TEST_SERVER", "postgresql+asyncpg://archivist:archivist@localhost:5433/postgres")
 TEST_DATABASE = make_url(SERVER).set(database="archivist_test").render_as_string(hide_password=False)
+EXAMPLES = {path.name: path.read_bytes() for path in Path("examples").iterdir()}
```

```python change tests/conftest.py
 @pytest.fixture
 def worker(app: FastAPI) -> Worker:
     return Worker(app.state.sessions, app.state.files, app.state.models)
+
+
+@pytest.fixture
+async def archive(client: AsyncClient, worker: Worker) -> AsyncClient:
+    """Both examples are read and can be asked about."""
+    for name, content in EXAMPLES.items():
+        await client.post("/api/documents", files={"file": (name, content)})
+        await worker.run_one()
+    return client
```

```python file tests/test_search.py
import pytest
from httpx2 import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from archivist.search import find
from archivist.worker import Worker

pytestmark = pytest.mark.anyio


async def test_words_are_found_in_any_form(archive: AsyncClient, worker: Worker, db: AsyncSession):
    found = await find(db, worker.models, "намордники для собаки", ways=("words",))

    assert found[0].heading == "Животные на борту / Собаки и кошки"


async def test_a_question_need_not_match_every_word(archive: AsyncClient, worker: Worker, db: AsyncSession):
    question = "Скажите пожалуйста, через сколько дней придут мои деньги?"

    assert (await find(db, worker.models, question, ways=("words",)))[0].document == "refunds.md"


async def test_a_chunk_high_in_both_lists_wins(archive: AsyncClient):
    answer = await archive.get("/api/search", params={"question": "справка от ветеринара"})

    best = answer.json()[0]
    assert (best["document"], best["page"], best["heading"]) == ("pets.md", 1, "Животные на борту / Документы")
    assert best["similarity"] > 0.3


async def test_signs_of_the_query_language_are_just_text(archive: AsyncClient):
    for question in ("' & | ! :* (", "'; DROP TABLE chunks; --", "\\"):
        assert (await archive.get("/api/search", params={"question": question})).status_code == 200
```

```fill av-q-1004
Вопрос состоит из одних служебных слов: «а что если и так?». Поиск по словам вернёт…
---
by_words = [[[]|chunks|None]]
> Все слова выброшены, список пуст. Второй способ всё равно что-нибудь найдёт. Что делать с «чем-нибудь», решим в уроке про «не знаю».
```

```pairs av-q-1005
Соедини вопрос и способ, который его вытащит.
Приказ № 118-К = поиск по словам
Можно ли с псом? = поиск по смыслу
Сколько стоит провезти собаку? = оба, и поэтому первое место
Когда откроется буфет? = никакой: в документах этого нет
> Четвёртая строка важна не меньше: найденное не значит подходящее.
```

```order av-q-1006
Поиск не нашёл нужный кусок. Расставь проверку.
1. есть ли ответ в прочитанном тексте документа
2. находит ли его поиск по словам
3. находит ли поиск по смыслу
4. на каком месте он после слияния
> Маршрут `/api/search` отвечает на это за минуту, без единого вызова модели для ответа.
```

```work
Гибрид это ожидание по умолчанию
Два года назад «добавили поиск по словам к векторам» было историей успеха. Сейчас это то, с чего начинают, и собеседующий копает глубже: «почему складываете места, а не оценки?», «почему 60?», «что с языком?». Ответы: оценки в разных единицах; число сглаживает разницу между первым и третьим местом, и результат мало от него зависит; язык задан словарём, смешанный архив потребовал бы определять его для каждого документа.
```

## Что запомнить

- Слова находят номера и имена, смысл находит синонимы.
- Складываем места, а не оценки, согласие двух способов побеждает.
- Текст человека всегда параметр запроса.
