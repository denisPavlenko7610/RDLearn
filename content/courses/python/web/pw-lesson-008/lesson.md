# Документация пишет себя сама

FastAPI знает про сервер всё: адреса, поля, типы, правила. Из этого он собирает описание в формате **OpenAPI** и рисует страницу **`/docs`**, где каждый запрос можно отправить кнопкой.

## Архив Горизонта

К старому шлюзу шла инструкция на ста страницах. На девяностой было написано: «Всё, что выше, уже не так». Иона дочитала. Шлюз к тому времени открылся сам, от скуки.

## Что внутри описания

```fastapi run
import json

from fastapi import FastAPI

app = FastAPI(title="Шлюз", version="2.0")


@app.get("/gates/{number}", tags=["ворота"], summary="Состояние ворот")
def gate(number: int) -> dict[str, bool]:
    """Отвечает, открыты ли ворота. **Не** открывает их."""
    return {"open": False}


about = app.openapi()
print(about["info"])
operation = about["paths"]["/gates/{number}"]["get"]
print(operation["tags"], operation["summary"])
print(operation["description"])
print(json.dumps(operation["parameters"], ensure_ascii=False))
```

```text output
{'title': 'Шлюз', 'version': '2.0'}
['ворота'] Состояние ворот
Отвечает, открыты ли ворота. **Не** открывает их.
[{"name": "number", "in": "path", "required": true, "schema": {"type": "integer", "title": "Number"}}]
```

- **`summary`** это заголовок, строка документации функции станет описанием, `tags` соберут маршруты в группы.
- Само описание лежит по адресу `/openapi.json`. Страницу по нему рисует Swagger UI на `/docs` и ReDoc на `/redoc`.

```quiz pw-q-081
Поменяли тип поля с `int` на `str`. Что надо сделать с документацией?
- [x] Ничего, она построится из кода заново
- [ ] Поправить `openapi.json` руками
- [ ] Пересобрать `/docs` командой
> Документация и проверка берутся из одного места, поэтому не расходятся.
```

## Пример вместо «string»

Без подсказок страница покажет `"name": "string"`. Живой пример полезнее десяти строк текста.

```fastapi run
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI()


class Ship(BaseModel):
    name: str = Field(description="Имя на борту", examples=["Ласточка"])
    crew: int = Field(ge=1, description="Сколько людей на борту", examples=[4])


@app.post(
    "/ships",
    status_code=201,
    responses={409: {"description": "Корабль с таким именем уже в порту"}},
)
def dock(ship: Ship) -> Ship:
    raise HTTPException(409, "Уже стоит")


about = app.openapi()
print(about["components"]["schemas"]["Ship"]["properties"]["name"])
print(list(about["paths"]["/ships"]["post"]["responses"]))
```

```text output
{'type': 'string', 'title': 'Name', 'description': 'Имя на борту', 'examples': ['Ласточка']}
['201', '409', '422']
```

Коды `201` и `422` FastAPI добавил сам. Про **`409`** он догадаться не может: ошибка брошена внутри функции, поэтому её дописывают в `responses`.

```bug pw-q-082
Маршрут для своих всё равно виден всем на `/docs`. Какая строка не та?
---
@app.get("/health")
def health(): ...

@app.get("/internal/reset", include_in_schema=True) <-
def reset(): ...
> Чтобы убрать маршрут из описания, пишут `include_in_schema=False`. Но это не замок: адрес всё ещё работает.
```

## Описание читают и программы

По `/openapi.json` инструменты создают готовый клиент: для TypeScript, Kotlin, C#. Имена функций в нём берутся из **`operationId`**, поэтому им дают короткие имена.

```fastapi run
from fastapi import FastAPI

app = FastAPI()


@app.get("/ships")
def list_ships() -> list[str]:
    return []


@app.get("/crews", operation_id="listCrews")
def crews() -> list[str]:
    return []


for path, methods in app.openapi()["paths"].items():
    print(path, methods["get"]["operationId"])
```

```text output
/ships list_ships_ships_get
/crews listCrews
```

```fill pw-q-083
Клиент должен получить функцию `openGate`.
---
@app.post("/gates/{number}/open", [[operation_id|function_name|summary]]="openGate")
> Без него FastAPI склеит имя из функции, адреса и метода. Работает, но выглядит грустно.
```

```compare fastapi
app = FastAPI(title="Шлюз", version="2.0")  # страница на /docs
=== aspnet
builder.Services.AddOpenApi(); app.MapOpenApi();
> Описание строится из кода, а страницу подключают отдельно, например Scalar.
=== express
app.use('/docs', swaggerUi.serve, swaggerUi.setup(document));
> Express ничего не знает о данных. Описание пишут руками или достают из схем Zod.
=== django
path("schema/", SpectacularAPIView.as_view())
> Для Django REST framework ставят drf-spectacular.
=== spring
@Operation(summary = "Состояние ворот")
> Подключают springdoc-openapi, и страница появляется на `/swagger-ui.html`.
```

```work
Документация наружу и внутрь
В закрытых системах `/docs` в рабочей среде выключают: `FastAPI(docs_url=None, redoc_url=None)`, а описание хранят в репозитории. Ещё в CI сравнивают старый `openapi.json` с новым: пропало поле, сборка красная. Так никто не ломает чужое приложение в пятницу вечером.
```

## Что запомнить

- `/docs` и `/openapi.json` строятся из кода.
- Полезны `summary`, `tags`, `examples` и описания полей.
- Свои ошибки дописывают в `responses`.
