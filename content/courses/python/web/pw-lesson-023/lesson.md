# Выпуск: от ноутбука до сервера

На ноутбуке сервер запускают командой и забывают. На настоящем сервере он должен подниматься сам, выдерживать толпу, говорить «я жив» и уходить вежливо.

## Архив Горизонта

Даша выпустила сервер в пятницу вечером и закрыла ноутбук. Сервер жил в ноутбуке. Город обнаружил это через секунду. Даша через два дня.

## Чем рабочий запуск отличается

```text
                   ноутбук              сервер
команда            fastapi dev          fastapi run --workers 4
перезапуск         после сохранения     после падения, сам
настройки          файл .env            переменные окружения
/docs              открыт               закрыт или под входом
ошибки             прямо в консоли      журнал и оповещение
HTTPS              не нужен             обязателен, его держит прокси
```

**Воркеры** это копии приложения, каждая в своём процессе. Они не видят память друг друга: счётчик в переменной у каждого свой. Поэтому общее живёт в базе или Redis.

```quiz pw-q-231
Запустили 4 воркера, а корзина хранится в словаре Python. Что увидит покупатель?
- [x] Товар то есть, то нет
- [ ] Всё работает
- [ ] Ошибку 500
> Запросы попадают к разным копиям, а корзину помнит только одна.
```

## Образ Docker

```dockerfile
FROM python:3.14-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY ./app ./app
USER nobody
CMD ["fastapi", "run", "app/main.py", "--port", "80"]
```

Сначала зависимости, потом код: поменял строку в коде, и установка возьмётся из кэша. Если копиями управляет Kubernetes, в одном контейнере держат **один** процесс.

```bug pw-q-232
Контейнер запускается, но не слышит сигнал остановки и умирает через 10 секунд с потерей запросов. Какая строка виновата?
---
FROM python:3.14-slim
COPY ./app ./app
CMD fastapi run app/main.py <-
> Без квадратных скобок команду запускает оболочка, и сигнал достаётся ей. Пиши список: `CMD ["fastapi", "run", …]`.
```

## Я жив и я готов

Система спрашивает сервер о двух разных вещах.

```fastapi run
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException
from sqlalchemy import create_engine, text

app = FastAPI()
engines = {"база": create_engine("sqlite:///city.db")}


def get_engine():
    return engines["база"]


@app.get("/health/live", include_in_schema=False)
def live():
    return "жив"


@app.get("/health/ready", include_in_schema=False)
def ready(engine: Annotated[object, Depends(get_engine)]):
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except Exception as error:
        raise HTTPException(503, f"база: {type(error).__name__}")
    return "готов"


@app.post("/break")
def unplug():
    engines["база"] = create_engine("sqlite:////нет/такой/папки/city.db")
---
GET /health/ready

POST /break

GET /health/ready

GET /health/live
```

```text output
GET /health/ready
200 OK
"готов"

POST /break
200 OK
null

GET /health/ready
503 Service Unavailable
{"detail":"база: OperationalError"}

GET /health/live
200 OK
"жив"
```

- **live**: процесс не завис. Ответа нет, и его перезапускают.
- **ready**: можно слать гостей. Ответ `503`, и новых запросов пока не дают, но не убивают.

```pairs pw-q-233
Что проверять
/health/live = процесс отвечает
/health/ready = база и важные службы доступны
журнал = что именно пошло не так
метрики = сколько запросов, ошибок и секунд
> Базу в `live` не проверяют: упала база, и система начнёт без пользы перезапускать здоровые серверы.
```

## Журнал для машины

На сервере журнал читают программы, поэтому строка это JSON с одинаковыми полями.

```fastapi run
import json
import logging
import sys

from fastapi import FastAPI, Request


class JsonLines(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        fields = {"level": record.levelname, "event": record.getMessage(), **getattr(record, "fields", {})}
        return json.dumps(fields, ensure_ascii=False)


handler = logging.StreamHandler(sys.stdout)
handler.setFormatter(JsonLines())
log = logging.getLogger("city")
log.addHandler(handler)
log.setLevel(logging.INFO)

app = FastAPI()


@app.middleware("http")
async def journal(request: Request, call_next):
    response = await call_next(request)
    fields = {"path": request.url.path, "status": response.status_code}
    log.info("request", extra={"fields": fields})
    return response


@app.get("/news")
def news():
    return ["всё хорошо"]
---
GET /news

GET /old
```

```text output
GET /news
{"level": "INFO", "event": "request", "path": "/news", "status": 200}
200 OK
["всё хорошо"]

GET /old
{"level": "INFO", "event": "request", "path": "/old", "status": 404}
404 Not Found
{"detail":"Not Found"}
```

По такому журналу легко спросить: «покажи все `404` за вчера».

```compare fastapi
fastapi run app/main.py --workers 4
=== aspnet
dotnet publish -c Release
> Процесс один: Kestrel сам использует все ядра.
=== express
node --env-file=.env server.js
> Поток один. Копии поднимают через `cluster`, PM2 или оркестратор.
=== django
gunicorn city.wsgi --workers 4
> Встроенный `runserver` для рабочей системы не годится, об этом он пишет сам.
=== spring
java -jar app.jar
> Внутри файла уже лежит сервер Tomcat.
```

```work
Спокойный выпуск
Новую версию поднимают рядом, ждут `ready`, переводят на неё часть людей и смотрят на ошибки. Плохо, вернули старую за минуту. Старые процессы получают **SIGTERM**, дорабатывают начатые запросы и уходят. Миграции запускают до выпуска и так, чтобы старая версия тоже с ними жила. И не в пятницу вечером.
```

## Что запомнить

- `fastapi run` и воркеры, а общее состояние живёт в базе.
- `live` это «не завис», `ready` это «можно слать запросы».
- Настройки в окружении, журнал в JSON, миграции до выпуска.
