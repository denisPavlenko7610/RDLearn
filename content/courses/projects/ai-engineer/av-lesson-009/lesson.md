# Векторы в базе

Вектор это координаты смысла. Куски про животных стоят в одном углу, про деньги в другом. Вопрос тоже превращается в точку, и остаётся найти соседей. Добавим вектор к каждому куску и индекс, который находит соседей, не обходя всех.

## Архив Горизонта

Мира расставила карточки архива не по алфавиту, а по смыслу. «Поводок» оказался рядом с «намордником», а «билет» рядом с «деньгами». Чтобы найти нужную, она не читает все, а идёт в правильный угол и там осматривается.

## Столбец и индекс

```python change src/archivist/tables.py
-from sqlalchemy import DateTime, ForeignKey, Identity, Index, MetaData, Text, func
+from pgvector.sqlalchemy import Vector
+from sqlalchemy import DateTime, ForeignKey, Identity, Index, MetaData, Text, func
 from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
```

```python change src/archivist/tables.py
     __tablename__ = "chunks"
+    __table_args__ = (
+        Index(
+            None,
+            "embedding",
+            postgresql_using="hnsw",
+            postgresql_ops={"embedding": "vector_cosine_ops"},
+        ),
+    )
 
```

```python change src/archivist/tables.py
     page: Mapped[int]
     heading: Mapped[str]
     text: Mapped[str]
+    embedding: Mapped[list[float]] = mapped_column(Vector(EMBEDDING_SIZE), deferred=True)
```

`deferred=True` значит «не доставай вектор, пока не попросят»: тысяча чисел на строку, а нужны они только базе.

**HNSW** это карта с дорогами. Сверху редкая сеть больших дорог, ниже всё гуще. Поиск едет по большой к нужному району и спускается. Посещает сотню точек вместо миллиона, поэтому иногда **промахивается** мимо самого ближнего. Для ответов это незаметно.

```python run
import random

random.seed(4)
points = sorted(random.random() for _ in range(100_000))
question, visited = 0.4242, 0
left, right = 0, len(points)
while right - left > 1:
    middle = (left + right) // 2
    visited += 1
    left, right = (middle, right) if points[middle] <= question else (left, middle)

print("посетили точек:", visited, "из", len(points))
print("ближайшая отличается меньше чем на 0.0001:", abs(points[left] - question) < 0.0001)
```

```text output
посетили точек: 17 из 100000
ближайшая отличается меньше чем на 0.0001: True
```

На прямой хватает деления пополам. В пространстве из тысячи измерений «пополам» уже нет, и его роль играют дороги HNSW. Идея та же: не смотреть всех.

```quiz av-q-901
Чем платим за индекс HNSW?
- [ ] Ничем
- [x] Памятью, более медленной вставкой и тем, что изредка пропускает самого ближнего
- [ ] Он меняет порядок букв
> На восьми тысячах кусков можно было бы и без него: полный обход занял бы миллисекунды. Но архив растёт.
```

## Миграция, которая думает о старых строках

Столбец обязательный, а у прочитанных кусков вектора нет. Придумать его миграция не может. Зато может честно сказать: «эти документы надо прочитать заново».

```python file migrations/versions/0003_vectors.py
"""vectors"""

import sqlalchemy as sa
from alembic import op
from pgvector.sqlalchemy import Vector

revision = "0003"
down_revision = "0002"


def upgrade() -> None:
    # The old chunks have no vectors, so the worker reads their documents again.
    op.execute("DELETE FROM chunks")
    op.execute("UPDATE documents SET status = 'waiting', tries = 0, next_try_at = now() WHERE status = 'ready'")
    op.add_column("chunks", sa.Column("embedding", Vector(1024), nullable=False))
    op.create_index(
        "ix_chunks_embedding",
        "chunks",
        ["embedding"],
        postgresql_using="hnsw",
        postgresql_ops={"embedding": "vector_cosine_ops"},
    )


def downgrade() -> None:
    op.drop_column("chunks", "embedding")
```

```quiz av-q-902
Во время этой миграции люди остались без поиска на пару минут. Как сделать мягче, если архив большой?
- [x] Добавить необязательный столбец, досчитать векторы в фоне и только потом сделать обязательным
- [ ] Никак
- [ ] Делать миграции ночью и надеяться
> Добавить, заполнить, закрепить. Для твоего первого архива хватит и простого пути, но знать мягкий нужно.
```

## Работник считает векторы

Вектору полезно знать всё о куске: имя документа, дорожку заголовков и текст. Напомним себе про «Стоит 15 монет».

```python change src/archivist/worker.py
 from archivist.files import FileStore
+from archivist.llm import Models, open_models
 from archivist.reading import UnreadableFile, read
```

```python change src/archivist/worker.py
-    def __init__(self, sessions: async_sessionmaker[AsyncSession], files: FileStore):
+    def __init__(self, sessions: async_sessionmaker[AsyncSession], files: FileStore, models: Models):
         self.sessions = sessions
         self.files = files
+        self.models = models
```

```python change src/archivist/worker.py
             pieces = await asyncio.to_thread(self.read, document)
-            await self.save(document.id, pieces)
+            vectors = await self.models.embed([f"{document.name}\n{piece.heading}\n{piece.text}" for piece in pieces])
+            await self.save(document.id, pieces, vectors)
             log.info("%s is ready: %d chunks", document.id, len(pieces))
```

```python change src/archivist/worker.py
-    async def save(self, document_id: UUID, pieces: list[Piece]) -> None:
+    async def save(self, document_id: UUID, pieces: list[Piece], vectors: list[list[float]]) -> None:
         async with self.sessions.begin() as db:
```

```python change src/archivist/worker.py
             db.add_all(
-                Chunk(document_id=document_id, position=position, **asdict(piece))
-                for position, piece in enumerate(pieces)
+                Chunk(document_id=document_id, position=position, embedding=vector, **asdict(piece))
+                for position, (piece, vector) in enumerate(zip(pieces, vectors, strict=True))
             )
```

```python change src/archivist/worker.py
     files = FileStore(settings.files_dir, settings.max_file_mb * 1024**2)
-    worker = Worker(async_sessionmaker(engine, expire_on_commit=False), files)
+    worker = Worker(async_sessionmaker(engine, expire_on_commit=False), files, open_models(settings))
```

```bug av-q-903
Поиск находит куски, но ответы невпопад, будто подписи перепутаны. Какая строка виновата?
---
vectors = await models.embed(texts)
texts.sort(key=len)
for text, vector in zip(texts, vectors): <-
    save(text, vector)
> Порядок сменили после расчёта, и каждый вектор достался чужому тексту. Никакой ошибки не будет, просто поиск станет глупым.
```

`strict=True` в нашем `zip` ловит соседнюю беду: векторов пришло меньше, чем кусков.

## Тесты

Работник понадобится во многих тестах, поэтому переезжает в общий файл.

```python change tests/conftest.py
 from archivist.tables import Base
+from archivist.worker import Worker
 
```

```python change tests/conftest.py
 @pytest.fixture
 async def db(app: FastAPI) -> AsyncIterator[AsyncSession]:
     async with app.state.sessions() as session:
         yield session
+
+
+@pytest.fixture
+def worker(app: FastAPI) -> Worker:
+    return Worker(app.state.sessions, app.state.files, app.state.models)
```

```python change tests/test_worker.py
-@pytest.fixture
-def worker(app: FastAPI) -> Worker:
-    return Worker(app.state.sessions, app.state.files)
-
-
 async def show(client: AsyncClient) -> dict:
```

```python change tests/test_worker.py
 import pytest
-from fastapi import FastAPI
 from httpx2 import AsyncClient
```

```python change tests/test_worker.py
-    await worker.save(taken.id, pieces)
+    await worker.save(taken.id, pieces, await worker.models.embed([piece.text for piece in pieces]))
```

```python file tests/test_vectors.py
from pathlib import Path

import pytest
from httpx2 import AsyncClient
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from archivist.tables import Chunk
from archivist.worker import Worker
from tests.test_documents import upload

pytestmark = pytest.mark.anyio
PETS = Path("examples/pets.md").read_bytes()


async def test_the_nearest_chunk_is_about_the_question(client: AsyncClient, worker: Worker, db: AsyncSession):
    await upload(client, "pets.md", PETS)
    await worker.run_one()
    [question] = await worker.models.embed(["справка от ветеринара"])

    nearest = await db.scalar(select(Chunk).order_by(Chunk.embedding.cosine_distance(question)).limit(1))

    assert nearest.heading.endswith("Документы")


async def test_the_index_is_used_for_the_nearest(db: AsyncSession):
    await db.execute(text("SET LOCAL enable_seqscan = off"))
    question = [0.0] * 1023 + [1.0]
    query = select(Chunk.id).order_by(Chunk.embedding.cosine_distance(question)).limit(5)
    plan = await db.scalars(text(f"EXPLAIN {query.compile(compile_kwargs={'literal_binds': True})}"))

    assert "ix_chunks_embedding" in "\n".join(plan)
```

Второй тест странный, но полезный: он спрашивает у базы **план** и проверяет, что индекс вообще подходит к нашему запросу. Перепутай меру близости, и индекс молча перестанет работать.

```pairs av-q-904
Соедини знак в pgvector и его меру.
<=> = косинус: важен угол, а не длина
<-> = обычное расстояние
<#> = скалярное произведение со знаком минус
vector_cosine_ops = индекс, который понимает только первый знак
> Индекс построен под одну меру. Запрос с другим знаком пойдёт в обход, по всей таблице.
```

```fill av-q-905
Косинусное расстояние 0,2 удобнее показать человеку как похожесть.
---
similarity = [[1 - distance|distance * 100|1 / distance]]
> Ноль расстояния это единица похожести. Но порог «похоже больше чем на 0,7» у каждой модели свой, его подбирают на вопросах.
```

```predict av-q-906
Восемь тысяч векторов по 1024 числа, по 4 байта. Сколько примерно мегабайт прочитать без индекса?
---
print(round(8000 * 1024 * 4 / 1e6))
= 33
> Из памяти это десяток миллисекунд. На миллионе кусков уже четыре гигабайта на каждый вопрос.
```

```work
Один вопрос отличает прочитавшего статью от сделавшего
«Что будет, когда вы смените модель для векторов?» Прочитавший ответит «перенастроим». Сделавший скажет: «Векторы старой и новой несравнимы, поэтому нужен второй столбец или вторая таблица, пересчёт в фоне и переключение разом. Восемь тысяч кусков у меня пересчитались за четыре минуты». Засеки это время и у себя, когда запустишь настоящую модель.
```

## Что запомнить

- Вектор хранится рядом с куском и считается по имени, заголовкам и тексту.
- HNSW ищет по дорогам, не обходя всех, и это почти всегда верно.
- Индекс понимает одну меру близости, проверь план запроса.
