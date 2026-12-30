# Django, Flask и FastAPI: кого позвать

В вакансиях Python встретятся три имени. Все три отвечают на запросы, но характер у них разный. Выбор это не вера, а список нужд проекта.

## Архив Горизонта

Городу понадобилась дверь. Пришли трое. Первый принёс дверь с домом. Второй ручку и сказал «остальное сам». Третий спросил, какого типа гости. Дверь до сих пор обсуждают, входят через окно.

## Один маршрут на троих

**FastAPI** ты уже знаешь: типы, проверка данных, документация, `async`.

```fastapi run
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()


class Visit(BaseModel):
    name: str
    count: int = 1


@app.post("/visits", status_code=201)
def visit(visit: Visit) -> dict[str, str]:
    return {"message": f"{visit.name} x{visit.count}"}
---
POST /visits
{"name": "Сэм"}

POST /visits
{"count": "много"}
```

```text output
POST /visits
201 Created
{"message":"Сэм x1"}

POST /visits
422 Unprocessable Entity
{"detail":[{"type":"missing","loc":["body","name"],"msg":"Field required","input":{"count":"много"}},{"type":"int_parsing","loc":["body","count"],"msg":"Input should be a valid integer, unable to parse string as an integer","input":"много"}]}
```

**Flask** маленький: маршруты и шаблоны, остальное выбираешь сам. Проверку тоже.

```python
from flask import Flask, request

app = Flask(__name__)


@app.post("/visits")
def visit():
    data = request.get_json()
    if not isinstance(data.get("name"), str):
        return {"error": "нужно имя"}, 422
    return {"message": f"{data['name']} x{data.get('count', 1)}"}, 201
```

**Django** большой: база с миграциями, вход, формы и готовая админка идут в комплекте. Для JSON к нему добавляют Django REST framework или Django Ninja.

```python
class Visit(models.Model):
    name = models.CharField(max_length=50)
    count = models.PositiveIntegerField(default=1)


class VisitSerializer(serializers.ModelSerializer):
    class Meta:
        model = Visit
        fields = ["id", "name", "count"]


class VisitViewSet(viewsets.ModelViewSet):
    queryset = Visit.objects.all()
    serializer_class = VisitSerializer
```

Последние шесть строк это уже весь CRUD с базой. Зато внутри много соглашений, которые надо выучить.

```pairs pw-q-241
Кого позвать
сайт с админкой, входом и статьями = Django
API для приложения и моделей AI = FastAPI
крошечная служба на два адреса = Flask
> Это не законы: на каждом из трёх сделали и большое, и маленькое.
```

```quiz pw-q-242
На собеседовании спросили: «Почему FastAPI быстрый?» Какой ответ точнее?
- [ ] Потому что Python стал быстрым
- [x] Он асинхронный, а разбор данных в Pydantic написан на Rust
- [ ] Потому что он новый
> И добавь честно: чаще всего время уходит на базу, а не на фреймворк.
```

## Что общего под капотом

Между сервером и приложением есть договор. Старый **WSGI** умеет один запрос на поток. Новый **ASGI** понимает `async` и вебсокеты. Приложение ASGI можно написать вообще без фреймворка.

```fastapi run
async def app(scope, receive, send):
    if scope["type"] != "http":
        return
    body = f"ты просил {scope['path']}".encode()
    await send({
        "type": "http.response.start",
        "status": 200,
        "headers": [(b"content-type", b"text/plain; charset=utf-8")],
    })
    await send({"type": "http.response.body", "body": body})
---
GET /window
```

```text output
GET /window
200 OK
ты просил /window
```

Всё, что делал FastAPI, стоит на этих двух `send`.

```fill pw-q-243
Flask и классический Django говорят с сервером по договору…
---
gunicorn city.[[wsgi|asgi|json]]
> Для `async` и вебсокетов Django запускают по ASGI: `city.asgi`.
```

```compare fastapi
def visit(visit: Visit) -> VisitPublic: ...
=== aspnet
app.MapPost("/visits", (Visit visit) => …);
> Минимальные API близки к FastAPI, а MVC с Entity Framework и Identity ближе к Django.
=== express
app.post('/visits', (req, res) => …);
> Express это Flask мира JavaScript. На место Django там метит NestJS.
=== django
class VisitViewSet(viewsets.ModelViewSet): ...
> Классы делают больше сами, но скрывают, как именно.
=== spring
@PostMapping("/visits") VisitPublic visit(@Valid @RequestBody Visit visit) { … }
> Spring Boot большой, как Django, и держится на зависимостях, как FastAPI.
```

```work
Как выбирают на самом деле
Сначала смотрят, что уже знает команда и что уже работает в компании. Потом, что нужно из коробки: админка и вход склоняют к Django. Нагрузку сравнивают последней: почти любой фреймворк упрётся в базу раньше, чем в себя. Переписать рабочий сервер ради моды это самый дорогой способ получить тот же сервер.
```

## Что запомнить

- Django это комплект, Flask основа, FastAPI типы и `async`.
- WSGI один запрос на поток, ASGI умеет ждать и вебсокеты.
- На вопрос «что лучше?» отвечают вопросом «для чего?».
