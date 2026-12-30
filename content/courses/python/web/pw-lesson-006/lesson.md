# Ничего лишнего наружу

Модель нужна не только на входе. **Тип результата** функции говорит FastAPI, как должен выглядеть ответ: он проверит его, опишет в документации и **выбросит поля, которых в типе нет**.

## Архив Горизонта

Лифт отвечал на вопрос «какой этаж?» честно и полностью: этаж, вес пассажиров, имя каждого и что у кого в пакете. Рен с тех пор ходит пешком. С пакетом.

## Стрелка в заголовке

```fastapi run
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()


class GuestPublic(BaseModel):
    id: int
    name: str


guests = [{"id": 1, "name": "Рен", "weight": 81, "bag": "торт"}]


@app.get("/raw")
def raw():
    return guests


@app.get("/guests")
def read() -> list[GuestPublic]:
    return guests
---
GET /raw

GET /guests
```

```text output
GET /raw
200 OK
[{"id":1,"name":"Рен","weight":81,"bag":"торт"}]

GET /guests
200 OK
[{"id":1,"name":"Рен"}]
```

Первый маршрут выболтал всё. Второй пообещал `list[GuestPublic]`, и торт остался тайной.

```quiz pw-q-061
Функция обещает `-> GuestPublic`, но вернула словарь без `name`. Что увидит клиент?
- [ ] `200` и `"name": null`
- [x] `500`: сервер нарушил своё обещание
- [ ] `422`
> Клиент не виноват, поэтому это ошибка сервера. Зато кривой ответ не уйдёт дальше.
```

## Три модели на одну вещь

Обычно есть общая основа и варианты: что присылают, что хранят, что показывают.

```fastapi run
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()


class UserBase(BaseModel):
    name: str


class UserCreate(UserBase):
    password: str


class UserPublic(UserBase):
    id: int


class UserRow(UserPublic):
    password_hash: str


@app.post("/users", response_model=UserPublic, status_code=201)
def create(user: UserCreate) -> UserRow:
    row = UserRow(id=7, name=user.name, password_hash=f"#{len(user.password)}")
    print("храним:", row)
    return row
---
POST /users
{"name": "Мира", "password": "луна"}
```

```text output
POST /users
храним: name='Мира' id=7 password_hash='#4'
201 Created
{"name":"Мира","id":7}
```

```diagram
UserCreate <class> | имя и пароль | присылают
UserRow <class> | имя, id, отпечаток | хранят
UserPublic <class> | имя и id | показывают
---
UserCreate -> UserRow: пароль стал отпечатком
UserRow -> UserPublic: отпечаток остался внутри
---
1. UserCreate > UserRow: сохранили без самого пароля
2. UserRow > UserPublic: response_model отрезал лишнее
> Пароль приходит, но никогда не возвращается.
```

Функция честно возвращает `UserRow`, а **`response_model`** говорит, что показать наружу. Его берут, когда внутренний тип и внешний разные.

```pairs pw-q-062
Какая модель для чего
UserCreate = тело запроса на создание
UserPublic = то, что видит клиент
UserRow = то, что лежит в базе
> Одна модель на всё рано или поздно выдаст пароль.
```

## Убрать пустое

```fastapi run
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()


class Room(BaseModel):
    number: int
    guest: str | None = None
    note: str | None = None


@app.get("/rooms", response_model_exclude_none=True)
def rooms() -> list[Room]:
    return [Room(number=1, guest="Кай"), Room(number=2)]
---
GET /rooms
```

```text output
GET /rooms
200 OK
[{"number":1,"guest":"Кай"},{"number":2}]
```

```predict pw-q-063
Что останется после такой фильтрации?
---
from pydantic import BaseModel

class Public(BaseModel):
    name: str

row = {"name": "Рен", "bag": "торт"}
print(Public(**row).model_dump())
= {'name': 'Рен'}
> Pydantic по умолчанию молча пропускает незнакомые поля.
```

```compare fastapi
@app.get("/guests")
def read() -> list[GuestPublic]: ...
=== aspnet
app.MapGet("/guests", () => guests.Select(g => new GuestPublic(g.Id, g.Name)));
> Лишнее не отрежется само: нужную форму собирают руками.
=== express
res.json(guests.map(({ id, name }) => ({ id, name })));
> Никакой защиты: что положил, то и улетело.
=== django
class GuestSerializer(ModelSerializer):
    class Meta: fields = ["id", "name"]
> В Django REST framework поля для показа перечисляют в сериализаторе.
=== spring
List<GuestPublic> read() { return service.findAll().stream().map(GuestPublic::from).toList(); }
> Делают отдельную запись для ответа и превращают в неё сущность.
```

```work
Утечка без взлома
Самая частая утечка это не хакер, а строка `return user`. Кто-то добавил в таблицу колонку, и она сразу появилась в ответе. Тип результата спасает: новое поле молчит, пока его не разрешат. На ревью так и спрашивают: «А где модель ответа?»
```

## Что запомнить

- `-> Модель` проверяет ответ и отрезает лишнее.
- Для входа, хранения и показа нужны разные модели.
- `response_model` берут, когда внутренний тип отличается от внешнего.
