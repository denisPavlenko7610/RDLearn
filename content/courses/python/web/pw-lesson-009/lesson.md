# Depends: пусть принесут готовое

Трём маршрутам нужен один и тот же гость, проверенный и найденный. Можно трижды скопировать пять строк. А можно попросить: **`Depends`**. FastAPI сам вызовет функцию и передаст результат.

## Архив Горизонта

Тимур перед каждой поездкой сам качал колёса, сам заправлял и сам себя благословлял. Потом поставил колокольчик. Позвонил, и машина готова. Кто её готовит, Тимур не знает до сих пор.

## Просьба вместо вызова

```fastapi run
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException

app = FastAPI()
guests = {1: "Мира", 2: "Рен"}


def find_guest(guest_id: int) -> str:
    if guest_id not in guests:
        raise HTTPException(404, "Гость не найден")
    return guests[guest_id]


GuestDep = Annotated[str, Depends(find_guest)]


@app.get("/guests/{guest_id}")
def read(guest: GuestDep):
    return {"гость": guest}


@app.post("/guests/{guest_id}/tea")
def tea(guest: GuestDep):
    return {"чай для": guest}
---
GET /guests/1

POST /guests/2/tea

POST /guests/9/tea
```

```text output
GET /guests/1
200 OK
{"гость":"Мира"}

POST /guests/2/tea
200 OK
{"чай для":"Рен"}

POST /guests/9/tea
404 Not Found
{"detail":"Гость не найден"}
```

- **`Depends(find_guest)`** пишут без скобок вызова: вызывать будет FastAPI.
- Зависимость умеет всё, что умеет маршрут: брать путь, хвост, тело, бросать ошибки.
- `GuestDep` это короткое имя, чтобы не повторять длинный тип.

```diagram
Запрос <data> | /guests/9/tea | путь
find_guest <step> | ищет гостя | зависимость
tea() <step> | получает имя | маршрут
---
Запрос -> find_guest
find_guest -> tea()
---
1. Запрос > find_guest: guest_id = 9
2. find_guest > Запрос: 404, гостя нет
> До маршрута дело не дошло: зависимость остановила запрос раньше.
```

```quiz pw-q-091
Зависимость бросила `HTTPException`. Что будет с маршрутом?
- [x] Он не вызовется
- [ ] Он получит `None`
- [ ] Он вызовется после ошибки
> Поэтому проверки прав и поиск записей так удобно держать в зависимостях.
```

## Зависимость с уборкой

Соединение надо открыть, а потом обязательно закрыть. Для этого есть **`yield`**: до него подготовка, после него уборка.

```fastapi run
from typing import Annotated

from fastapi import Depends, FastAPI

app = FastAPI()


def get_box():
    print("открыли коробку")
    try:
        yield ["лампа", "чай"]
    finally:
        print("закрыли коробку")


@app.get("/box")
def read(box: Annotated[list[str], Depends(get_box)]):
    print("смотрим внутрь")
    return box
---
GET /box
```

```text output
GET /box
открыли коробку
смотрим внутрь
200 OK
["лампа","чай"]
закрыли коробку
```

`finally` сработает, даже если маршрут упал. Через неделю так же ты будешь открывать и закрывать базу данных.

```order pw-q-092
В каком порядке всё случится?
1. Подготовка до `yield`
2. Функция маршрута
3. Ответ уходит клиенту
4. Уборка после `yield`
> Уборка идёт последней, чтобы ответ успел дочитать данные из ресурса.
```

## Цепочка

Зависимость может просить другую зависимость. FastAPI разберёт порядок и **одну и ту же вызовет один раз за запрос**.

```fastapi run
from typing import Annotated

from fastapi import Depends, FastAPI, Header, HTTPException

app = FastAPI()


def who(x_name: Annotated[str, Header()] = "никто") -> str:
    print("спросили имя")
    return x_name


def captain(name: Annotated[str, Depends(who)]) -> str:
    if name != "mira":
        raise HTTPException(403, "Рулит только капитан")
    return name


@app.post("/steer")
def steer(name: Annotated[str, Depends(who)], boss: Annotated[str, Depends(captain)]):
    return {"у руля": boss}
---
POST /steer
X-Name: mira

POST /steer
```

```text output
POST /steer
спросили имя
200 OK
{"у руля":"mira"}

POST /steer
спросили имя
403 Forbidden
{"detail":"Рулит только капитан"}
```

`Header()` читает заголовок запроса: `x_name` в Python это `X-Name` в HTTP.

```bug pw-q-093
Сервер отвечает 500, а в `guest` лежит что-то странное. Где ошибка?
---
def find_guest(guest_id: int) -> str:
    return guests[guest_id]

@app.get("/guests/{guest_id}")
def read(guest: Annotated[str, Depends(find_guest(1))]): <-
    return guest
> Скобки вызвали функцию сразу, при запуске. `Depends` ждёт саму функцию: `Depends(find_guest)`.
```

```compare fastapi
def read(guest: Annotated[str, Depends(find_guest)]): ...
=== aspnet
app.MapGet("/guests/{id}", (int id, GuestService service) => service.Find(id));
> Контейнер выдаёт готовые объекты по типу, их заранее регистрируют в `Services`.
=== express
app.get('/guests/:id', findGuest, (req, res) => res.json(req.guest));
> Общий код это промежуточная функция. Она кладёт результат прямо в `req`.
=== django
guest = get_object_or_404(Guest, pk=guest_id)
> Встроенных зависимостей нет: зовут функцию или вешают декоратор.
=== spring
GuestController(GuestService service) { this.service = service; }
> Зависимости приходят в конструктор класса, жизнью объектов управляет контейнер.
```

```work
Подменить настоящее на игрушечное
Главный подарок `Depends` виден в тестах: `app.dependency_overrides[get_db] = get_test_db`, и весь сервер работает с тестовой базой. Менять код маршрутов не нужно. Поэтому базу, почту и текущего пользователя в проектах почти всегда получают через зависимости.
```

## Что запомнить

- `Depends(функция)` без вызова: FastAPI вызовет сам.
- Зависимость с `yield` умеет убирать за собой.
- Ошибка в зависимости останавливает запрос до маршрута.
