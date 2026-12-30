# Работник в стороне

Большой PDF читается полминуты, а скоро к чтению добавятся векторы. Держать человека у окошка всё это время нельзя. Загрузка отвечает сразу: «принял», а читает **работник**: вторая программа с той же базой. Очередью послужит сама таблица документов.

## Архив Горизонта

Сэм сидит в подвале архива. Наверху принимают бумаги и ставят на полку «ждёт». Сэм берёт по одной. Однажды он уснул с папкой в руках. С тех пор на папке часы: не вернул за пять минут, берёт другой.

## Что добавить в таблицы

У документа появляются счётчик попыток и время, раньше которого его не брать. И нужна таблица кусков.

```python change src/archivist/tables.py
-from sqlalchemy import DateTime, MetaData, Text, func
+from sqlalchemy import DateTime, ForeignKey, Identity, Index, MetaData, Text, func
 from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
```

```python change src/archivist/tables.py
     __tablename__ = "documents"
+    __table_args__ = (Index(None, "next_try_at", postgresql_where="status = 'waiting'"),)
 
```

```python change src/archivist/tables.py
     problem: Mapped[str | None]
     created_at: Mapped[datetime] = mapped_column(server_default=func.now())
+    tries: Mapped[int] = mapped_column(default=0, server_default="0")
+    next_try_at: Mapped[datetime] = mapped_column(server_default=func.now())
+
+
+class Chunk(Base):
+    """A part of a document that makes sense by itself."""
+
+    __tablename__ = "chunks"
+
+    id: Mapped[int] = mapped_column(Identity(), primary_key=True)
+    document_id: Mapped[UUID] = mapped_column(ForeignKey("documents.id", ondelete="CASCADE"), index=True)
+    position: Mapped[int]
+    page: Mapped[int]
+    heading: Mapped[str]
+    text: Mapped[str]
```

```python file migrations/versions/0002_chunks.py
"""chunks"""

import sqlalchemy as sa
from alembic import op

revision = "0002"
down_revision = "0001"


def upgrade() -> None:
    op.add_column("documents", sa.Column("tries", sa.Integer(), server_default="0", nullable=False))
    op.add_column(
        "documents",
        sa.Column("next_try_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_documents_next_try_at", "documents", ["next_try_at"], postgresql_where="status = 'waiting'")
    op.create_table(
        "chunks",
        sa.Column("id", sa.Integer(), sa.Identity(), nullable=False),
        sa.Column("document_id", sa.Uuid(), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.Column("page", sa.Integer(), nullable=False),
        sa.Column("heading", sa.Text(), nullable=False),
        sa.Column("text", sa.Text(), nullable=False),
        sa.ForeignKeyConstraint(["document_id"], ["documents.id"], name="fk_chunks_document_id", ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id", name="pk_chunks"),
    )
    op.create_index("ix_chunks_document_id", "chunks", ["document_id"])


def downgrade() -> None:
    op.drop_table("chunks")
    op.drop_index("ix_documents_next_try_at", "documents")
    op.drop_column("documents", "next_try_at")
    op.drop_column("documents", "tries")
```

```quiz av-q-701
Зачем у индекса условие `status = 'waiting'`?
- [x] В нём лежат только ждущие документы: пара строк вместо всего архива
- [ ] Без условия индекс не создать
- [ ] Чтобы готовые документы не показывались людям
> Работник спрашивает «есть ли что-нибудь?» каждую секунду. Частичный индекс делает ответ мгновенным навсегда.
```

## Взять и не подраться

Работников может быть двое. `FOR UPDATE SKIP LOCKED` говорит базе: дай мне строку, а те, что уже кто-то держит, **пропусти**. Взяв документ, мы не держим его закрытым полминуты, а записываем аренду: «вернусь через пять минут».

```python run
class Shelf:
    def __init__(self, names):
        self.free_at = dict.fromkeys(names, 0)

    def take(self, now, lease=300):
        name = next((name for name, at in self.free_at.items() if at <= now), None)
        if name:
            self.free_at[name] = now + lease
        return name

shelf = Shelf(["правила", "приказы"])
print("Сэм берёт", shelf.take(now=0))
print("Рен берёт", shelf.take(now=1))
print("Больше ничего:", shelf.take(now=2))
print("Сэм уснул, через пять минут берут снова:", shelf.take(now=301))
```

```text output
Сэм берёт правила
Рен берёт приказы
Больше ничего: None
Сэм уснул, через пять минут берут снова: правила
```

```python file src/archivist/worker.py
import asyncio
import logging
import signal
from dataclasses import asdict
from datetime import timedelta
from uuid import UUID

from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from archivist.chunks import Piece, cut
from archivist.files import FileStore
from archivist.reading import UnreadableFile, read
from archivist.settings import Settings
from archivist.tables import Chunk, Document

LEASE = timedelta(minutes=5)
MAX_TRIES = 3

log = logging.getLogger("archivist.worker")


class Worker:
    """Reads the waiting documents one by one. Several workers never take the same document."""

    def __init__(self, sessions: async_sessionmaker[AsyncSession], files: FileStore):
        self.sessions = sessions
        self.files = files

    async def run_one(self) -> bool:
        """Returns False when nothing is waiting."""
        document = await self.take()
        if document is None:
            return False
        try:
            pieces = await asyncio.to_thread(self.read, document)
            await self.save(document.id, pieces)
            log.info("%s is ready: %d chunks", document.id, len(pieces))
        except UnreadableFile as error:
            await self.give_up(document, str(error))
        except Exception:
            log.exception("%s failed, try %d", document.id, document.tries)
            if document.tries >= MAX_TRIES:
                await self.give_up(document, "Не получилось прочитать файл. Попробуй загрузить его ещё раз.")
            else:
                await self.try_later(document)
        return True

    async def take(self) -> Document | None:
        async with self.sessions.begin() as db:
            document = await db.scalar(
                select(Document)
                .where(Document.status == "waiting", Document.next_try_at <= func.now())
                .order_by(Document.next_try_at)
                .limit(1)
                .with_for_update(skip_locked=True)
            )
            if document is not None:
                # If this program dies, the document becomes free again after the lease.
                document.tries += 1
                document.next_try_at = func.now() + LEASE
            return document

    def read(self, document: Document) -> list[Piece]:
        return cut(read(self.files.path(document.sha256), document.kind))

    async def save(self, document_id: UUID, pieces: list[Piece]) -> None:
        async with self.sessions.begin() as db:
            document = await db.get(Document, document_id, with_for_update=True)
            if document is None:
                return  # Somebody has removed it while we were reading.
            await db.execute(delete(Chunk).where(Chunk.document_id == document_id))
            db.add_all(
                Chunk(document_id=document_id, position=position, **asdict(piece))
                for position, piece in enumerate(pieces)
            )
            document.status, document.problem = "ready", None

    async def give_up(self, document: Document, problem: str) -> None:
        await self.change(document.id, status="failed", problem=problem)

    async def try_later(self, document: Document) -> None:
        await self.change(document.id, next_try_at=func.now() + timedelta(seconds=30 * 2**document.tries))

    async def change(self, document_id: UUID, **values: object) -> None:
        async with self.sessions.begin() as db:
            if document := await db.get(Document, document_id):
                for name, value in values.items():
                    setattr(document, name, value)


async def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(message)s")
    settings = Settings()
    engine = create_async_engine(settings.database_url, pool_pre_ping=True)
    files = FileStore(settings.files_dir, settings.max_file_mb * 1024**2)
    worker = Worker(async_sessionmaker(engine, expire_on_commit=False), files)

    stopping = asyncio.Event()
    signal.signal(signal.SIGTERM, lambda *_: stopping.set())
    while not stopping.is_set():
        if not await worker.run_one():
            await asyncio.sleep(1)
    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
```

```bash
uv run python -m archivist.worker
```

```pairs av-q-702
Соедини случай и то, что сделает работник.
Файл оказался сканом = сразу «не прочитан» с понятной причиной
База моргнула = попробует через минуту, потом через две
Программу убили посреди чтения = через пять минут документ возьмут снова
Документ удалили во время чтения = тихо забудет о нём
> Последний случай находят обычно в работе. Спроси себя заранее: «а если строка исчезла, пока я считал?»
```

```quiz av-q-703
Почему `save` сначала удаляет старые куски?
- [ ] Чтобы освободить место
- [x] Повторное чтение после сбоя не должно удвоить документ
- [ ] Так требует база
> Удаление, вставка и смена состояния в одной транзакции. Читатель видит либо старые куски, либо новые, и никогда смесь.
```

```diagram
Загрузка <step> | ответ за миллисекунды

waiting <data> | ждёт, есть время следующей попытки

Чтение <step> | страницы и куски

ready <data> | можно спрашивать
failed <data> | причина для человека
---
Загрузка -> waiting
waiting -> Чтение: взял в аренду
Чтение -> ready
Чтение -> waiting: временная беда
Чтение -> failed: скан или третья неудача
---
1. Загрузка > waiting: Запись в базе и есть место в очереди.
2. waiting > Чтение: Аренда на пять минут.
3. Чтение > ready: Куски и состояние меняются разом.
4. Чтение > failed: Человек увидит причину, а не вечное «ждёт».
> Из любого состояния есть выход. Документ не может застрять.
```

## Проверить сбои

```python file tests/test_worker.py
from pathlib import Path

import pytest
from fastapi import FastAPI
from httpx2 import AsyncClient
from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from archivist.tables import Chunk, Document
from archivist.worker import Worker
from tests.test_documents import upload

pytestmark = pytest.mark.anyio
PETS = Path("examples/pets.md").read_bytes()


@pytest.fixture
def worker(app: FastAPI) -> Worker:
    return Worker(app.state.sessions, app.state.files)


async def show(client: AsyncClient) -> dict:
    return (await client.get("/api/documents")).json()[0]


async def test_a_waiting_document_becomes_chunks(client: AsyncClient, worker: Worker, db: AsyncSession):
    await upload(client, "pets.md", PETS)

    assert await worker.run_one() is True
    assert await worker.run_one() is False
    assert (await show(client))["status"] == "ready"
    chunks = (await db.scalars(select(Chunk).order_by(Chunk.position))).all()
    assert [chunk.position for chunk in chunks] == [0, 1, 2, 3]
    assert chunks[1].heading == "Животные на борту / Собаки и кошки"


async def test_the_owner_learns_why_a_file_is_bad(client: AsyncClient, worker: Worker):
    await upload(client, "scan.pdf", b"not a pdf")

    await worker.run_one()

    assert (await show(client))["status"] == "failed"
    assert "не PDF" in (await show(client))["problem"]


async def test_a_dead_worker_does_not_keep_the_document(client: AsyncClient, worker: Worker, db: AsyncSession):
    await upload(client)
    await worker.take()
    assert await worker.take() is None

    await db.execute(update(Document).values(next_try_at=func.now()))
    await db.commit()

    assert (await worker.take()).tries == 2


async def test_the_owner_is_told_after_three_failures(
    client: AsyncClient, worker: Worker, db: AsyncSession, monkeypatch: pytest.MonkeyPatch
):
    def explode(document: Document):
        raise OSError("the disk is on fire")

    monkeypatch.setattr(worker, "read", explode)
    await upload(client)
    for status in ("waiting", "waiting", "failed"):
        await db.execute(update(Document).values(next_try_at=func.now()))
        await db.commit()
        await worker.run_one()
        assert (await show(client))["status"] == status
    assert "disk" not in (await show(client))["problem"]


async def test_a_document_removed_while_reading_leaves_no_chunks(client: AsyncClient, worker: Worker, db: AsyncSession):
    document = (await upload(client)).json()
    taken = await worker.take()
    pieces = worker.read(taken)
    await client.delete(f"/api/documents/{document['id']}")

    await worker.save(taken.id, pieces)

    assert (await db.scalars(select(Chunk))).all() == []
```

```bug av-q-704
Два работника прочитали один документ. Чего не хватает в запросе?
---
document = await db.scalar(
    select(Document).where(Document.status == "waiting").limit(1) <-
)
document.tries += 1
> Оба увидели одну и ту же строку до того, как кто-то её изменил. `with_for_update(skip_locked=True)` закрывает её для второго.
```

```predict av-q-705
Попытки номер один и два не удались. Через сколько секунд третья после второй?
---
print(30 * 2 ** 2)
= 120
> Минута, потом две. Чужому сервису дают время прийти в себя, а не стучат каждую секунду.
```

```fill av-q-706
Работник просыпается раз в секунду и спрашивает базу. Когда этого станет мало?
---
better = "[[LISTEN/NOTIFY|sleep(0)|второй монитор]]"
> База сама разбудит работника сигналом. Пока одна секунда ожидания никому не мешает, лишний механизм не нужен.
```

```work
Очередь в базе: стыдно или умно?
«А почему не Celery и Redis?» спросят почти наверняка. Ответ: «Документы и так лежат в базе, задача это просто состояние строки. Загрузка и постановка в очередь одна запись, рассинхронизации быть не может. Нагрузка десятки документов в день. Отдельную очередь возьму, когда появятся тысячи задач в минуту или разные виды работ». И добавь деталь, которая выдаёт практика: «Аренда на пять минут, потому что самый большой документ читался сорок секунд».
```

## Что запомнить

- Загрузка записывает, читает другая программа, состояние видно человеку.
- Аренда вместо долгой блокировки: погибший работник не уносит работу.
- Повтор ничего не удваивает, последняя неудача заканчивается понятной причиной.
