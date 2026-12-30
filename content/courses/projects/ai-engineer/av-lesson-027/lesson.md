# Одна коробка на все компьютеры

«Поставь Python 3.13, потом uv, потом PostgreSQL с векторами, потом две программы в двух окнах…» На третьем шаге человек закроет вкладку. Сложим всё в образ. Тогда и работодатель, и твой сервер запустят Архивариуса одинаково: **одной командой**.

## Архив Горизонта

Тимур переезжал с причала на причал и каждый раз собирал архив заново: то полка не та, то лампа не горит. Иона подарила ему контейнер, где всё уже стоит на местах. Тимур открыл его в новом порту и включил свет. Больше делать было нечего.

## Кто в коробке

```diagram
compose <actor> | одна команда

db <data> | PostgreSQL с pgvector
migrate <step> | один раз обновляет таблицы

web <class> | страница, API, MCP
worker <class> | читает документы

Модель <interface> | Ollama на компьютере или облако
---
compose -> db
compose -> migrate: когда база здорова
migrate -> web: закончил
migrate -> worker: закончил
web -> Модель
worker -> Модель
---
1. compose > db: Ждём не «запущена», а «здорова».
2. compose > migrate: Отдельный запуск, который заканчивается.
3. migrate > web: Сервер не стартует на старых таблицах.
4. migrate > worker: Тот же образ, другая команда.
> Образ один на трёх, поэтому версии у них всегда совпадают.
```

```dockerfile file Dockerfile
FROM python:3.13-slim AS build
COPY --from=astral/uv:0.11.32 /uv /bin/uv
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy UV_PYTHON_DOWNLOADS=never
WORKDIR /app
# The libraries change rarely and the code changes all the time, so they live in different layers.
COPY pyproject.toml uv.lock README.md ./
RUN uv sync --locked --no-dev --no-install-project
COPY src ./src
RUN uv sync --locked --no-dev --no-editable

FROM python:3.13-slim
RUN useradd --uid 10001 --create-home archivist && install --directory --owner archivist /data/files
WORKDIR /app
COPY --from=build /app/.venv ./.venv
COPY alembic.ini ./
COPY migrations ./migrations
ENV PATH=/app/.venv/bin:$PATH PYTHONUNBUFFERED=1 ARCHIVIST_FILES_DIR=/data/files
USER archivist
EXPOSE 8000
CMD ["uvicorn", "--factory", "archivist.main:create_app", "--host", "0.0.0.0", "--timeout-graceful-shutdown", "30"]
```

```bash file .dockerignore
*
!pyproject.toml
!uv.lock
!README.md
!alembic.ini
!migrations
!src
**/__pycache__
```

```pairs av-q-2701
Соедини строку и её смысл.
FROM … AS build = инструменты сборки не попадут в готовый образ
COPY pyproject.toml uv.lock раньше src = поменял букву в коде, а библиотеки не качаются заново
USER archivist = взломанная программа не станет хозяином коробки
.dockerignore со звёздочкой = `.env` с ключами не уедет внутрь случайно
> Список «что можно» безопаснее списка «чего нельзя»: новый файл по умолчанию остаётся снаружи.
```

```bug av-q-2702
Образ собирается 6 минут после каждой правки в одной строчке. Почему?
---
FROM python:3.13-slim AS build
WORKDIR /app
COPY . . <-
RUN uv sync --locked --no-dev
> Слой с библиотеками стоит после кода. Поменялся любой файл, и всё, что ниже, строится заново. Сначала список библиотек, потом код.
```

```quiz av-q-2703
Почему `--timeout-graceful-shutdown 30`?
- [x] При выпуске новой версии людям дают дочитать ответ, который уже пишется
- [ ] Столько запускается Python
- [ ] Иначе Docker не соберёт образ
> Без этого обновление обрывало бы поток на полуслове. Но и ждать вечно нельзя: полминуты, и выходим.
```

## Одна команда

База для разработки остаётся как была. Остальное прячем за профилем `app`: без него `docker compose up` поднимет только базу.

```yaml change compose.yaml
+x-app: &app
+  profiles: ["app"]
+  build: .
+  image: archivist
+  restart: unless-stopped
+  environment:
+    ARCHIVIST_DATABASE_URL: postgresql+asyncpg://archivist:archivist@db:5432/archivist
+    ARCHIVIST_MODEL_URL: ${ARCHIVIST_MODEL_URL:-fake}
+    ARCHIVIST_MODEL_KEY: ${ARCHIVIST_MODEL_KEY:-ollama}
+  volumes: ["files:/data/files"]
+  extra_hosts: ["host.docker.internal:host-gateway"]
+  depends_on:
+    db: { condition: service_healthy }
+    migrate: { condition: service_completed_successfully }
+
 services:
   db:
```

Всё общее лежит в `x-app`: такие ключи Compose не трогает, а мы подставляем их каждой службе и меняем только отличия.

```yaml change compose.yaml
       interval: 5s
       retries: 10
 
+  migrate:
+    <<: *app
+    command: alembic upgrade head
+    restart: "no"
+    depends_on:
+      db: { condition: service_healthy }
+
+  web:
+    <<: *app
+    ports: ["127.0.0.1:8000:8000"]
+    stop_grace_period: 40s
+    healthcheck:
+      test: ["CMD", "python", "-c", "import urllib.request as r; r.urlopen('http://localhost:8000/readyz')"]
+      interval: 10s
+      start_period: 20s
+
+  worker:
+    <<: *app
+    command: python -m archivist.worker
+
 volumes:
   data:
+  files:
```

```bash
docker compose --profile app up --build --wait
docker compose exec web python -m archivist.people "Иона" --keeper
```

Первая команда поднимет всё и дождётся, пока сервер станет здоров. Вторая напечатает ключ для входа. По умолчанию модель ненастоящая: посмотреть проект можно **без видеокарты и без ключей**. Захочешь настоящую, впиши адрес в `.env`:

```ini change .env.example
 # Ollama on your computer. Write "fake" to look around without any model.
+# From a container this computer has another name: http://host.docker.internal:11434/v1
 ARCHIVIST_MODEL_URL=http://localhost:11434/v1
```

```quiz av-q-2704
Внутри контейнера адрес `localhost:11434` не отвечает, хотя Ollama запущена. Почему?
- [ ] Ollama не работает с Docker
- [x] `localhost` внутри контейнера это сам контейнер
- [ ] Порт занят
> Свой компьютер из коробки зовут `host.docker.internal`, а соседние службы их именами: `db`, `web`.
```

```predict av-q-2705
Образ на Python без деления на части занял 1185 МБ, готовый 385 МБ. Сколько секунд сэкономит сервер на скачивании при 20 МБ в секунду?
---
print((1185 - 385) / 20)
= 40.0
> Маленький образ это не только место. Быстрее выпуск, быстрее откат и меньше чужого кода, в котором бывают дыры.
```

```order av-q-2706
Что происходит после `up`? Расставь.
1. база запускается и отвечает «я здорова»
2. `migrate` обновляет таблицы и завершается
3. стартуют `web` и `worker`
4. `/readyz` отвечает, и команда заканчивается
> `--wait` ждёт именно четвёртого шага. В скриптах это лучше, чем `sleep 30`.
```

```python run
services = {
    "db": [],
    "migrate": ["db"],
    "web": ["db", "migrate"],
    "worker": ["db", "migrate"],
}
ready = []
while len(ready) < len(services):
    now = [name for name, needs in services.items() if name not in ready and set(needs) <= set(ready)]
    print("стартуют:", ", ".join(now))
    ready += now
```

```text output
стартуют: db
стартуют: migrate
стартуют: web, worker
```

```work
Одна команда из README
Проверь проект глазами чужого человека: склонируй его в новую папку, где нет твоего `.env`, и выполни только то, что написано в README. Всё, что ты знаешь «и так», вылезет сразу. На собеседовании полезно сказать: «Проект запускается одной командой и без ключей, потому что за дверью к моделям есть ненастоящая». Проверяющий ценит это больше, чем список технологий.
```

## Что запомнить

- Два этапа: в готовом образе нет инструментов сборки, а программа работает не от хозяина системы.
- Библиотеки раньше кода, и лишнее не попадает внутрь.
- Порядок запуска держится на здоровье служб, а не на паузах.
