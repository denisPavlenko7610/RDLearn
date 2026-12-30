# Полный набор: создать, прочитать, исправить, удалить

Почти любой сервер начинается с четырёх дел: создать, прочитать, изменить, удалить. По первым буквам английских слов это зовут **CRUD**.

## Архив Горизонта

Рен вёл расписание дежурств карандашом. Каждую ночь кто-то стирал его имя и писал «Кай». Расследование зашло в тупик: почерк был Рена.

## Все пять маршрутов

```fastapi run
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

app = FastAPI()


class Duty(BaseModel):
    who: str
    hour: int
    note: str | None = None


duties: dict[int, Duty] = {}


def find(duty_id: int) -> Duty:
    if duty_id not in duties:
        raise HTTPException(404, "Такого дежурства нет")
    return duties[duty_id]


@app.get("/duties")
def read_all() -> dict[int, Duty]:
    return duties


@app.post("/duties", status_code=201)
def create(duty: Duty) -> dict[str, int]:
    duty_id = max(duties, default=0) + 1
    duties[duty_id] = duty
    return {"id": duty_id}


@app.get("/duties/{duty_id}")
def read_one(duty_id: int) -> Duty:
    return find(duty_id)


@app.put("/duties/{duty_id}")
def replace(duty_id: int, duty: Duty) -> Duty:
    find(duty_id)
    duties[duty_id] = duty
    return duty


@app.delete("/duties/{duty_id}", status_code=204)
def delete(duty_id: int) -> None:
    find(duty_id)
    del duties[duty_id]
---
POST /duties
{"who": "Рен", "hour": 3, "note": "взять чай"}

PUT /duties/1
{"who": "Кай", "hour": 3}

GET /duties/1

DELETE /duties/1

GET /duties/1
```

```text output
POST /duties
201 Created
{"id":1}

PUT /duties/1
200 OK
{"who":"Кай","hour":3,"note":null}

GET /duties/1
200 OK
{"who":"Кай","hour":3,"note":null}

DELETE /duties/1
204 No Content

GET /duties/1
404 Not Found
{"detail":"Такого дежурства нет"}
```

Проверка «есть ли запись» нужна трём маршрутам, поэтому она живёт в одной функции `find`.

```order pw-q-071
Как строки `CRUD` ложатся на методы HTTP, по порядку букв?
1. POST
2. GET
3. PUT или PATCH
4. DELETE
> Create, Read, Update, Delete.
```

## Заменить или подправить

После `PUT` записка «взять чай» пропала: **`PUT` меняет запись целиком**. Чтобы тронуть одно поле, берут **`PATCH`**, а в модели для него все поля необязательные.

```fastapi run
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()


class Duty(BaseModel):
    who: str
    hour: int
    note: str | None = None


class DutyPatch(BaseModel):
    who: str | None = None
    hour: int | None = None
    note: str | None = None


duties = {1: Duty(who="Рен", hour=3, note="взять чай")}


@app.patch("/duties/{duty_id}")
def change(duty_id: int, patch: DutyPatch) -> Duty:
    changes = patch.model_dump(exclude_unset=True)
    print("прислали:", changes)
    duties[duty_id] = duties[duty_id].model_copy(update=changes)
    return duties[duty_id]
---
PATCH /duties/1
{"who": "Кай"}

PATCH /duties/1
{"note": null}
```

```text output
PATCH /duties/1
прислали: {'who': 'Кай'}
200 OK
{"who":"Кай","hour":3,"note":"взять чай"}

PATCH /duties/1
прислали: {'note': None}
200 OK
{"who":"Кай","hour":3,"note":null}
```

Главное здесь **`exclude_unset=True`**: в словарь попадает только то, что клиент действительно прислал. Поэтому «не трогать записку» и «стереть записку» это разные запросы.

```quiz pw-q-072
Убрали `exclude_unset=True`. Что сделает `PATCH {"who": "Кай"}`?
- [x] Запишет `None` в часы и записку
- [ ] Ничего не изменит
- [ ] Ответит 422
> В словаре окажутся все поля, и пустые затрут настоящие данные.
```

```pairs pw-q-073
Что произойдёт, если повторить запрос дважды
POST /duties = появятся две записи
PUT /duties/1 = результат тот же, что от одного
DELETE /duties/1 = во второй раз удалять нечего
> Запрос, который можно спокойно повторить, зовут идемпотентным. При плохой связи это спасает.
```

```compare fastapi
changes = patch.model_dump(exclude_unset=True)
=== aspnet
if (patch.Who is not null) duty.Who = patch.Who;
> Отличить «не прислали» от «прислали null» сложно: для этого берут JSON Patch.
=== express
const duty = { ...duties.get(id), ...req.body };
> Непосланных полей просто нет в объекте. Удобно, но сначала проверь тело.
=== django
serializer = DutySerializer(duty, data=request.data, partial=True)
> В Django REST framework частичное исправление включает `partial=True`.
=== spring
mapper.updateFromPatch(patch, duty);
> Обычно берут MapStruct или разбирают `JsonNode` руками.
```

```work
Удаление, которое не удаляет
В рабочих системах запись часто не стирают, а помечают: `deleted_at = сейчас`. Так можно вернуть случайно удалённое и понять, кто это сделал. Персональные данные по просьбе человека стирают по-настоящему: этого требует закон.
```

## Что запомнить

- Пять маршрутов закрывают почти любой список.
- `PUT` заменяет целиком, `PATCH` правит присланное.
- `exclude_unset=True` отличает «не прислали» от «пусто».
