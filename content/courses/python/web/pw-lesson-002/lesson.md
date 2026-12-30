# Данные прямо в адресе

Клиент может вписать данные прямо в адрес. Часть вида `/rooms/7` называют **параметром пути**, а хвост `?floor=2` это **параметры запроса**.

## Архив Горизонта

Мира попросила: «Покажи комнату семь». Сервер открыл комнату «семь», словом. Там жил Рен и спал. Теперь на двери Рена висит табличка «я не число».

## Подсказка типа делает работу

```fastapi run
from fastapi import FastAPI

app = FastAPI()


@app.get("/rooms/{number}")
def room(number: int, light: bool = False):
    return {"комната": number, "свет": light, "следующая": number + 1}
---
GET /rooms/7

GET /rooms/7?light=true

GET /rooms/семь
```

```text output
GET /rooms/7
200 OK
{"комната":7,"свет":false,"следующая":8}

GET /rooms/7?light=true
200 OK
{"комната":7,"свет":true,"следующая":8}

GET /rooms/семь
422 Unprocessable Entity
{"detail":[{"type":"int_parsing","loc":["path","number"],"msg":"Input should be a valid integer, unable to parse string as an integer","input":"семь"}]}
```

- Имя в фигурных скобках совпало с аргументом, значит он берётся **из пути**.
- `light` в пути нет, значит он придёт **из хвоста запроса**.
- `int` не украшение: FastAPI сам превратил `"7"` в число, а на слове «семь» ответил **`422`** и объяснил, где ошибка. До твоей функции дело не дошло.

```pairs pw-q-021
Откуда возьмётся аргумент
number в "/rooms/{number}" = из пути
light: bool = False = из хвоста, можно не писать
floor: int = из хвоста, обязательно
> Есть значение по умолчанию, значит параметр необязательный.
```

## Порядок адресов

Маршруты проверяются сверху вниз, побеждает первый подходящий.

```bug pw-q-022
Запрос `GET /rooms/free` получает 422. Какая строка виновата?
---
@app.get("/rooms/{number}") <-
def room(number: int): ...

@app.get("/rooms/free")
def free(): ...
> Адрес с параметром съедает и слово `free`. Точный адрес ставят выше.
```

## Границы для чисел и строк

Правила пишут рядом с типом, через **`Annotated`**.

```fastapi run
from typing import Annotated

from fastapi import FastAPI, Path, Query

app = FastAPI()
names = ["мост", "маяк", "музей", "мельница", "рынок"]


@app.get("/places")
def places(
    q: Annotated[str, Query(min_length=2)],
    limit: Annotated[int, Query(ge=1, le=3)] = 2,
):
    return [name for name in names if q in name][:limit]


@app.get("/floors/{floor}")
def floor(floor: Annotated[int, Path(ge=1, le=99)]):
    return {"этаж": floor}
---
GET /places?q=м

GET /places?q=ма

GET /floors/100
```

```text output
GET /places?q=м
422 Unprocessable Entity
{"detail":[{"type":"string_too_short","loc":["query","q"],"msg":"String should have at least 2 characters","input":"м","ctx":{"min_length":2}}]}

GET /places?q=ма
200 OK
["маяк"]

GET /floors/100
422 Unprocessable Entity
{"detail":[{"type":"less_than_equal","loc":["path","floor"],"msg":"Input should be less than or equal to 99","input":"100","ctx":{"le":99}}]}
```

`ge` это «не меньше», `le` «не больше». Читать условия помогает английский: greater or equal, less or equal.

```quiz pw-q-023
Клиент прислал `?limit=50`, а в правиле `le=3`. Что произойдёт?
- [ ] Лимит тихо станет 3
- [x] Придёт 422, функция не вызовется
- [ ] Функция получит 50
> FastAPI ничего не поправляет молча. Клиент узнает, какое правило нарушил.
```

```compare fastapi
@app.get("/rooms/{number}")
def room(number: int, light: bool = False): ...
=== aspnet
app.MapGet("/rooms/{number:int}", (int number, bool light = false) => …);
> Работает так же: имя из адреса берётся из пути, остальное из запроса. Буквы вместо числа дают `404`, маршрут просто не подошёл.
=== express
const number = Number(req.params.number);
const light = req.query.light === 'true';
> Всё приходит строками. Превращать и проверять надо самому.
=== django
path("rooms/<int:number>", room)
light = request.GET.get("light") == "true"
> Тип пути пишут в адресе, а хвост разбирают руками.
=== spring
Room room(@PathVariable int number, @RequestParam(defaultValue = "false") boolean light)
> Источник каждого параметра называют аннотацией.
```

```work
Что класть в путь, а что в хвост
В путь кладут то, без чего вещи не существует: номер заказа, имя пользователя. В хвост то, что уточняет: фильтр, сортировка, страница. `/orders/15` это заказ, `/orders?status=new` это список с условием. Команды договариваются об этом один раз и пишут в правилах API.
```

## Что запомнить

- Имя в скобках берётся из пути, остальные аргументы из хвоста.
- Тип и правило проверяет FastAPI, ответ при ошибке `422`.
- Точные адреса стоят выше адресов с параметром.
