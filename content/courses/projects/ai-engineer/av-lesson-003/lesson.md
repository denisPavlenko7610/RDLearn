# База, которая умеет искать

В одной базе будут жить документы, куски, векторы, разговоры и очередь. Это сильное решение: одна резервная копия, одна транзакция, один сервер. Поднимем её в контейнере, опишем первую таблицу и научим проект **менять схему** без слёз.

## Архив Горизонта

Веру спросили, где хранить указатель к архиву. «Там же, где архив», — сказала она. В соседнем порту указатель держали в другом здании. Когда здание закрылось на ремонт, книги остались, а найти их не мог никто.

## PostgreSQL с векторами

Расширение **pgvector** добавляет в PostgreSQL тип «вектор» и поиск ближайших. Берём готовый образ, где оно уже есть.

```yaml file compose.yaml
services:
  db:
    image: pgvector/pgvector:pg18
    environment:
      POSTGRES_USER: archivist
      POSTGRES_PASSWORD: archivist
    ports: ["127.0.0.1:5433:5432"]
    volumes: ["data:/var/lib/postgresql"]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U archivist"]
      interval: 5s
      retries: 10

volumes:
  data:
```

```bash
docker compose up -d --wait
uv add "sqlalchemy[asyncio]" asyncpg alembic pgvector
```

Что значит «ближайший вектор», можно увидеть без всякой базы. Она делает то же самое, только быстро и на миллионах строк.

```python run
from math import hypot

ROWS = {"собаки": (0.9, 0.1), "кошки": (0.8, 0.3), "возврат денег": (0.1, 0.9)}

def nearest(question, count):
    distance = lambda name: hypot(ROWS[name][0] - question[0], ROWS[name][1] - question[1])
    return sorted(ROWS, key=distance)[:count]

print(nearest((0.85, 0.15), 2))
print(nearest((0.2, 0.8), 1))
```

```text output
['собаки', 'кошки']
['возврат денег']
```

```quiz av-q-301
Зачем порт написан как `127.0.0.1:5433:5432`?
- [ ] Так база работает быстрее
- [x] База видна только с твоего компьютера, а номер 5433 не поссорится с другой базой
- [ ] Иначе контейнер не запустится
> Без `127.0.0.1` база с паролем «archivist» смотрела бы в сеть кафе, где ты сидишь.
```

```ini change pyproject.toml
 dependencies = [
+    "alembic>=1.20",
+    "asyncpg>=0.32",
     "fastapi>=0.170",
+    "pgvector>=0.5",
     "pydantic-settings>=2.16",
+    "sqlalchemy[asyncio]>=2.1",
     "uvicorn[standard]>=0.58",
 ]
```

```python change src/archivist/settings.py
     model_config = SettingsConfigDict(env_prefix="ARCHIVIST_", env_file=".env", extra="ignore")
 
+    database_url: str = "postgresql+asyncpg://archivist:archivist@localhost:5433/archivist"
     files_dir: Path = Path("data/files")
```

## Первая таблица

Документ это запись о файле. Сам файл лежит на диске, а таблица знает имя, размер, отпечаток содержимого и **состояние**: ждёт чтения, прочитан или сломан.

```python file src/archivist/tables.py
from datetime import datetime
from uuid import UUID, uuid4

from sqlalchemy import DateTime, MetaData, Text, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    metadata = MetaData(
        naming_convention={
            "ix": "ix_%(table_name)s_%(column_0_name)s",
            "uq": "uq_%(table_name)s_%(column_0_name)s",
            "fk": "fk_%(table_name)s_%(column_0_name)s",
            "pk": "pk_%(table_name)s",
        }
    )
    type_annotation_map = {datetime: DateTime(timezone=True), str: Text}


class Document(Base):
    """A file that somebody has given us, and how far we are with reading it."""

    __tablename__ = "documents"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    name: Mapped[str]
    kind: Mapped[str]
    size: Mapped[int]
    sha256: Mapped[str] = mapped_column(unique=True)
    status: Mapped[str] = mapped_column(default="waiting", server_default="waiting")
    problem: Mapped[str | None]
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
```

```pairs av-q-302
Соедини строку и её смысл.
naming_convention = у каждого индекса предсказуемое имя, иначе его не удалить
DateTime(timezone=True) = время без догадок «а в каком это поясе?»
sha256 с unique = один и тот же файл дважды не появится
server_default=func.now() = время ставит база, одно на всех
> Все четыре дешёвы сегодня и мучительны, когда в таблице миллион строк.
```

## Подключение

```python file src/archivist/db.py
from collections.abc import AsyncIterator
from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession


async def open_session(request: Request) -> AsyncIterator[AsyncSession]:
    async with request.app.state.sessions() as session:
        yield session


Db = Annotated[AsyncSession, Depends(open_session)]
```

Движок, то есть набор открытых соединений, один на приложение. Его создают при старте и закрывают в конце.

```python file src/archivist/main.py
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from archivist.db import Db
from archivist.settings import Settings


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    engine = create_async_engine(app.state.settings.database_url, pool_pre_ping=True)
    app.state.sessions = async_sessionmaker(engine, expire_on_commit=False)
    yield
    await engine.dispose()


def create_app(settings: Settings | None = None) -> FastAPI:
    app = FastAPI(title="Archivist", lifespan=lifespan)
    app.state.settings = settings or Settings()

    @app.get("/healthz")
    async def alive() -> dict[str, bool]:
        """The process answers. Nothing else is promised here."""
        return {"alive": True}

    @app.get("/readyz")
    async def ready(db: Db) -> dict[str, bool]:
        """The process can serve people: the database answers too."""
        try:
            await db.execute(text("SELECT 1"))
        except (SQLAlchemyError, OSError) as error:
            raise HTTPException(503, "The database does not answer") from error
        return {"ready": True}

    return app
```

```quiz av-q-303
Что даёт `pool_pre_ping=True`?
- [ ] Ускоряет запросы
- [x] Перед работой проверяет соединение: после перезапуска базы первый человек не получит ошибку
- [ ] Проверяет пароль
> Соединения живут часами. База перезапустилась, и старые соединения мертвы, хотя выглядят живыми.
```

## Миграции

Таблицу в базе создаёт не класс, а **миграция**: файл «что поменять» и «как вернуть». Сервер догоняет твою схему одной командой, а история лежит в Git.

```bash
uv run alembic init -t async migrations
```

Команда создала файлы. Нам нужны свои `alembic.ini` и `env.py`: короче и с адресом базы из настроек.

```ini file alembic.ini
[alembic]
script_location = %(here)s/migrations
file_template = %%(rev)s_%%(slug)s
```

```python file migrations/env.py
import asyncio

from alembic import context
from sqlalchemy import Connection
from sqlalchemy.ext.asyncio import create_async_engine

from archivist.settings import Settings
from archivist.tables import Base


def migrate(connection: Connection) -> None:
    context.configure(connection=connection, target_metadata=Base.metadata)
    with context.begin_transaction():
        context.run_migrations()


async def main() -> None:
    url = context.config.get_main_option("sqlalchemy.url") or Settings().database_url
    engine = create_async_engine(url)
    async with engine.connect() as connection:
        await connection.run_sync(migrate)
        await connection.commit()
    await engine.dispose()


asyncio.run(main())
```

```bash file migrations/script.py.mako
"""${message}"""

import sqlalchemy as sa
from alembic import op
${imports if imports else ""}
revision = ${repr(up_revision)}
down_revision = ${repr(down_revision)}


def upgrade() -> None:
    ${upgrades if upgrades else "pass"}


def downgrade() -> None:
    ${downgrades if downgrades else "pass"}
```

Alembic сравнит классы с базой и напишет черновик сам: `uv run alembic revision --autogenerate --rev-id 0001 -m documents`. Черновик всегда **читают и правят**. Расширение для векторов он не добавит, это делаем мы.

```python file migrations/versions/0001_documents.py
"""documents"""

import sqlalchemy as sa
from alembic import op

revision = "0001"
down_revision = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS vector")
    op.create_table(
        "documents",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.Text(), nullable=False),
        sa.Column("kind", sa.Text(), nullable=False),
        sa.Column("size", sa.Integer(), nullable=False),
        sa.Column("sha256", sa.Text(), nullable=False),
        sa.Column("status", sa.Text(), server_default="waiting", nullable=False),
        sa.Column("problem", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_documents"),
        sa.UniqueConstraint("sha256", name="uq_documents_sha256"),
    )


def downgrade() -> None:
    op.drop_table("documents")
```

```bash
uv run alembic upgrade head
```

```order av-q-304
Ты меняешь схему. Расставь привычный порядок.
1. поправить класс таблицы
2. попросить черновик миграции
3. прочитать и дополнить его
4. применить к своей базе и запустить тесты
5. положить в Git вместе с кодом
> Миграция без кода и код без миграции ломают сервер одинаково надёжно.
```

```bug av-q-305
Миграция прошла у тебя и упала у коллеги. Какая строка виновата?
---
def upgrade() -> None:
    op.create_table("documents", ...)
    # поправил уже применённый файл, добавил столбец size <-
> Применённую миграцию не меняют: у коллеги она уже помечена выполненной. Пишут следующую.
```

## Тесты на настоящей базе

Подделывать базу не будем: половина проекта это её возможности. Перед тестами создаём пустую базу, прогоняем миграции, а между тестами очищаем таблицы.

```python file tests/conftest.py
import asyncio
import os
from collections.abc import AsyncIterator
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi import FastAPI
from httpx2 import ASGITransport, AsyncClient
from sqlalchemy import make_url, text
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine

from archivist.main import create_app
from archivist.settings import Settings
from archivist.tables import Base

SERVER = os.environ.get("ARCHIVIST_TEST_SERVER", "postgresql+asyncpg://archivist:archivist@localhost:5433/postgres")
TEST_DATABASE = make_url(SERVER).set(database="archivist_test").render_as_string(hide_password=False)


@pytest.fixture(scope="session")
def anyio_backend() -> str:
    return "asyncio"


async def recreate_database() -> None:
    engine = create_async_engine(SERVER, isolation_level="AUTOCOMMIT")
    async with engine.connect() as connection:
        await connection.execute(text("DROP DATABASE IF EXISTS archivist_test WITH (FORCE)"))
        await connection.execute(text("CREATE DATABASE archivist_test"))
    await engine.dispose()


@pytest.fixture(scope="session")
def database() -> str:
    """An empty database that has gone through every migration."""
    asyncio.run(recreate_database())
    config = Config("alembic.ini")
    config.set_main_option("sqlalchemy.url", TEST_DATABASE)
    command.upgrade(config, "head")
    return TEST_DATABASE


@pytest.fixture
def settings(database: str, tmp_path: Path) -> Settings:
    return Settings(database_url=database, files_dir=tmp_path / "files", _env_file=None)


@pytest.fixture
async def app(settings: Settings) -> AsyncIterator[FastAPI]:
    app = create_app(settings)
    async with app.router.lifespan_context(app):
        yield app
        tables = ", ".join(table.name for table in Base.metadata.sorted_tables)
        async with app.state.sessions() as session:
            await session.execute(text(f"TRUNCATE {tables} CASCADE"))
            await session.commit()


@pytest.fixture
async def client(app: FastAPI) -> AsyncIterator[AsyncClient]:
    async with AsyncClient(transport=ASGITransport(app), base_url="http://test") as client:
        yield client


@pytest.fixture
async def db(app: FastAPI) -> AsyncIterator[AsyncSession]:
    async with app.state.sessions() as session:
        yield session
```

```python file tests/test_health.py
import pytest
from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from httpx2 import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from archivist.tables import Base

pytestmark = pytest.mark.anyio


async def test_the_process_is_alive(client: AsyncClient):
    answer = await client.get("/healthz")

    assert answer.status_code == 200
    assert answer.json() == {"alive": True}


async def test_the_database_answers(client: AsyncClient):
    assert (await client.get("/readyz")).json() == {"ready": True}


async def test_migrations_and_tables_say_the_same(db: AsyncSession):
    connection = await db.connection()

    def difference(sync_connection):
        return compare_metadata(MigrationContext.configure(sync_connection), Base.metadata)

    assert await connection.run_sync(difference) == []
```

Последний тест стоит три строки и ловит самую частую беду: столбец добавили в класс, а миграцию забыли.

```fill av-q-306
Почему тестовая база создаётся заново, а не берётся рабочая?
---
TEST_DATABASE = make_url(SERVER).set(database="[[archivist_test|archivist|postgres]]")
> Тесты стирают таблицы. Однажды перепутать базы достаточно, чтобы запомнить это правило навсегда.
```

```work
«Почему PostgreSQL, а не векторная база?»
Этот вопрос зададут обязательно. Ответ у тебя уже есть, и он с числами: «Восемь тысяч кусков, тридцать мегабайт векторов. Рядом лежат документы, права и история, поиск по словам и по смыслу делается одним запросом, а удаление документа одной транзакцией. Отдельную векторную базу возьму, когда кусков станут десятки миллионов или понадобится то, чего pgvector не умеет». Три опоры: размер, выгода и условие, при котором передумаешь.
```

## Что запомнить

- Одна база для всего, пока числа это позволяют.
- Схему меняют миграциями, применённую миграцию не трогают.
- Тесты идут на настоящей базе, а отдельный тест сверяет классы с миграциями.
