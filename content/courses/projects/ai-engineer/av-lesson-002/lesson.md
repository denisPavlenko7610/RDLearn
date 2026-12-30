# Каркас, который запускается

Первый код проекта почти ничего не делает, зато **запускается, проверяется и настраивается**. Дальше каждая часть добавляется к работающему. Так никогда не наступит день, когда всё написано и ничего не заводится.

## Архив Горизонта

Рен строит башню для Архивариуса. Сначала поставил дверь, лампочку и звонок. «А башня?» — удивилась Иона. «Башня будет вокруг», — сказал Рен и позвонил. Лампочка зажглась.

## Папка и зависимости

Проектом управляет `uv`: он ставит нужный Python, библиотеки и записывает точные версии в `uv.lock`. Проект на том же компьютере и через год соберётся одинаково.

```bash
uv init --bare --package archivist
cd archivist
uv add fastapi "uvicorn[standard]" pydantic-settings
uv add --dev pytest httpx2 anyio ruff
```

Файлы из прошлого урока (`examples`, `evals`, `README.md`) положи сюда же. Получившийся `pyproject.toml` дополним настройками проверок.

```ini file pyproject.toml
[project]
name = "archivist"
version = "0.1.0"
description = "Answers questions about documents and shows where the answer comes from."
readme = "README.md"
requires-python = ">=3.13"
dependencies = [
    "fastapi>=0.170",
    "pydantic-settings>=2.16",
    "uvicorn[standard]>=0.58",
]

[dependency-groups]
dev = [
    "anyio>=4.17",
    "httpx2>=2.18",
    "pytest>=9.2",
    "ruff>=0.17",
]

[build-system]
requires = ["uv_build>=0.11"]
build-backend = "uv_build"

[tool.pytest.ini_options]
testpaths = ["tests"]

[tool.ruff]
line-length = 120

[tool.ruff.lint]
select = ["E", "F", "I", "B", "UP", "ASYNC"]
```

```quiz av-q-201
В папке два файла: `pyproject.toml` и `uv.lock`. Какой класть в Git?
- [ ] Только первый
- [x] Оба: первый говорит «хочу», второй «вот точно это»
- [ ] Никакой
> Без второго файла у коллеги завтра соберётся чуть другой проект, и вы оба потратите вечер.
```

## Настройки в одном месте

Всё, чем твой ноутбук отличается от сервера, живёт в одном классе. Значения приходят из переменных окружения или файла `.env`.

```python file src/archivist/settings.py
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Everything that differs between a laptop, the tests and a server."""

    model_config = SettingsConfigDict(env_prefix="ARCHIVIST_", env_file=".env", extra="ignore")

    files_dir: Path = Path("data/files")
    max_file_mb: int = 20
```

Библиотека заодно проверит типы: `max_file_mb=двадцать` остановит запуск с понятным текстом. Внутри происходит примерно это:

```python run
def load(defaults, env):
    values = {}
    for name, default in defaults.items():
        raw = env.get(f"ARCHIVIST_{name.upper()}")
        values[name] = type(default)(raw) if raw else default
    return values

defaults = {"files_dir": "data/files", "max_file_mb": 20}
print(load(defaults, {}))
print(load(defaults, {"ARCHIVIST_MAX_FILE_MB": "5"}))
```

```text output
{'files_dir': 'data/files', 'max_file_mb': 20}
{'files_dir': 'data/files', 'max_file_mb': 5}
```

```predict av-q-202
Переменная окружения задана, и в `.env` она тоже есть. Кто победит?
---
values = {"max_file_mb": "20"} | {"max_file_mb": "50 из .env"} | {"max_file_mb": "5 из окружения"}
print(values["max_file_mb"])
= 5 из окружения
> Порядок такой: значение в коде, поверх него файл, поверх всего окружение. На сервере файла нет, там только окружение.
```

## Приложение делает функция

Не создавай приложение на верхнем уровне файла. Пусть его **собирает функция** и получает настройки снаружи. Тогда тест создаст своё, со своей базой, и ничего не нужно подменять хитростями.

```python file src/archivist/main.py
from fastapi import FastAPI

from archivist.settings import Settings


def create_app(settings: Settings | None = None) -> FastAPI:
    app = FastAPI(title="Archivist")
    app.state.settings = settings or Settings()

    @app.get("/healthz")
    async def alive() -> dict[str, bool]:
        """The process answers. Nothing else is promised here."""
        return {"alive": True}

    return app
```

```python file src/archivist/__init__.py
"""Answers questions about documents and shows where the answer comes from."""
```

```bash
uv run uvicorn --factory archivist.main:create_app --reload
```

Ключ `--factory` говорит серверу: «это функция, вызови её». Открой `http://localhost:8000/healthz`, и увидишь первый ответ.

```bug av-q-203
Тест меняет настройку, а приложение её не видит. Почему?
---
settings = Settings()
app = FastAPI() <-

def create_app():
    return app
> Приложение создано один раз при импорте, ещё до теста. Всё, что зависит от настроек, должно рождаться внутри функции.
```

## Первый тест

Тест зовёт приложение напрямую, без сети и открытых портов.

```python file tests/conftest.py
from collections.abc import AsyncIterator
from pathlib import Path

import pytest
from fastapi import FastAPI
from httpx2 import ASGITransport, AsyncClient

from archivist.main import create_app
from archivist.settings import Settings


@pytest.fixture(scope="session")
def anyio_backend() -> str:
    return "asyncio"


@pytest.fixture
def settings(tmp_path: Path) -> Settings:
    return Settings(files_dir=tmp_path / "files", _env_file=None)


@pytest.fixture
async def app(settings: Settings) -> AsyncIterator[FastAPI]:
    app = create_app(settings)
    async with app.router.lifespan_context(app):
        yield app


@pytest.fixture
async def client(app: FastAPI) -> AsyncIterator[AsyncClient]:
    async with AsyncClient(transport=ASGITransport(app), base_url="http://test") as client:
        yield client
```

- `tmp_path` даёт каждому тесту свою пустую папку.
- `_env_file=None` защищает: твой личный `.env` не должен менять тесты.
- `lifespan_context` запускает всё, что приложение делает при старте. Пока ничего, скоро база.

```python file tests/test_health.py
import pytest
from httpx2 import AsyncClient

pytestmark = pytest.mark.anyio


async def test_the_process_is_alive(client: AsyncClient):
    answer = await client.get("/healthz")

    assert answer.status_code == 200
    assert answer.json() == {"alive": True}
```

```bash
uv run pytest
uv run ruff check --fix && uv run ruff format
```

```pairs av-q-204
Соедини команду и вопрос, на который она отвечает.
uv run pytest = работает ли то, что работало вчера?
uv run ruff check = нет ли забытых импортов и ловушек?
uv run ruff format = выглядит ли код одинаково у всех?
uv sync = стоят ли у меня те же версии, что в проекте?
> Последнюю запускает каждый, кто скачал проект. Она и ставит всё нужное.
```

```quiz av-q-205
Почему тест ходит через `ASGITransport`, а не через `localhost:8000`?
- [x] Не нужен запущенный сервер и свободный порт, а ошибка видна сразу с местом
- [ ] Так красивее
- [ ] Сеть запрещена в тестах
> Сотня таких тестов проходит за секунду. Поэтому их запускают после каждой правки.
```

## Что не должно попасть в Git

```ini file .gitignore
.env
.venv/
data/
__pycache__/
.pytest_cache/
.ruff_cache/
```

```ini file .env.example
# Copy this file to .env and change what differs on your computer.
ARCHIVIST_FILES_DIR=data/files
```

```fill av-q-206
Новый человек скачал проект. Откуда он узнает, какие настройки бывают?
---
cp .env[[.example|.secret|.lock]] .env
> Образец лежит в Git и не содержит секретов. Настоящий `.env` в Git не попадает никогда.
```

```order av-q-207
Расставь первый вечер с чужим проектом, если всё сделано как надо.
1. git clone
2. uv sync
3. cp .env.example .env
4. uv run pytest
5. запустить сервер и открыть страницу
> Пять строк. Их запишем и в README: по ним видно, ценит ли автор чужое время.
```

```work
Каркас это тоже часть портфолио
Проверяющий открывает твой репозиторий на две минуты. Он не читает алгоритмы, он смотрит: есть ли тесты, запускаются ли они, лежит ли секрет в истории, понятно ли, как начать. Всё это ты сделал в первый вечер. Сделай сейчас первый коммит с понятным названием и продолжай так: один урок, один или два коммита. История, где видно, как рос проект, убедительнее одного огромного «initial commit».
```

## Что запомнить

- Приложение собирает функция, настройки приходят снаружи.
- Тест создаёт своё приложение и свою папку.
- `uv.lock` и `.env.example` в Git, `.env` нет.
