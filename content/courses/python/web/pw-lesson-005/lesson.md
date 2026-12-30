# Правила прямо в модели

Тип отсекает чепуху, но `-3` это тоже число. Границы полей пишут в **`Field`**, а хитрые правила в **валидаторах**.

## Архив Горизонта

Арсен продал билет на минус трёх человек. Касса вернула ему деньги, выдала сдачу и сказала спасибо. В театре в тот вечер стало на троих просторнее.

## Границы в Field

```fastapi run
from typing import Literal

from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI()


class Ticket(BaseModel):
    guest: str = Field(min_length=2, max_length=20)
    people: int = Field(ge=1, le=6)
    row: Literal["партер", "балкон"] = "партер"


@app.post("/tickets")
def buy(ticket: Ticket):
    return ticket
---
POST /tickets
{"guest": "Кай", "people": 2}

POST /tickets
{"guest": "Кай", "people": -3, "row": "люстра"}
```

```text output
POST /tickets
200 OK
{"guest":"Кай","people":2,"row":"партер"}

POST /tickets
422 Unprocessable Entity
{"detail":[{"type":"greater_than_equal","loc":["body","people"],"msg":"Input should be greater than or equal to 1","input":-3,"ctx":{"ge":1}},{"type":"literal_error","loc":["body","row"],"msg":"Input should be 'партер' or 'балкон'","input":"люстра","ctx":{"expected":"'партер' or 'балкон'"}}]}
```

- `Field` ограничивает числа, строки и списки: `ge`, `le`, `min_length`, `max_length`, `pattern`.
- **`Literal`** разрешает только перечисленные слова.
- Ошибки приходят все сразу. Человек поправит анкету за один раз.

```fill pw-q-051
Код места: одна буква и две цифры, например `A07`.
---
code: str = Field([[pattern=r"^[A-Z]\d{2}$"|min_length=3|ge="A00"]])
> `pattern` это регулярное выражение. `^` и `$` заставляют совпасть всю строку.
```

## Своё правило для одного поля

```fastapi run
from pydantic import BaseModel, ValidationError, field_validator


class Guest(BaseModel):
    name: str

    @field_validator("name")
    @classmethod
    def clean(cls, value: str) -> str:
        value = value.strip().title()
        if not value.isalpha():
            raise ValueError("в имени должны быть только буквы")
        return value


print(Guest(name="  кай "))
try:
    Guest(name="к4й")
except ValidationError as error:
    print(error.errors()[0]["msg"])
```

```text output
name='Кай'
Value error, в имени должны быть только буквы
```

Валидатор делает две работы: **чинит** то, что можно починить (пробелы, регистр), и **отказывает**, когда починить нельзя. Что он вернул, то и ляжет в поле.

```bug pw-q-052
После валидатора имя всегда `None`. Где ошибка?
---
@field_validator("name")
@classmethod
def clean(cls, value: str) -> str:
    value = value.strip()
    if not value:
        raise ValueError("пусто")
    print("имя в порядке") <-
> Нет `return value`. Функция без `return` отдаёт `None`, и он тихо попадает в модель.
```

## Правило для двух полей

Когда поля спорят друг с другом, нужен **`model_validator`**. Он видит готовый объект.

```fastapi run
from datetime import date
from typing import Self

from fastapi import FastAPI
from pydantic import BaseModel, model_validator

app = FastAPI()


class Trip(BaseModel):
    start: date
    end: date

    @model_validator(mode="after")
    def check(self) -> Self:
        if self.end < self.start:
            raise ValueError("вернулись раньше, чем уехали")
        return self


@app.post("/trips")
def plan(trip: Trip):
    return {"дней": (trip.end - trip.start).days + 1}
---
POST /trips
{"start": "2027-05-01", "end": "2027-05-03"}

POST /trips
{"start": "2027-05-03", "end": "2027-05-01"}
```

```text output
POST /trips
200 OK
{"дней":3}

POST /trips
422 Unprocessable Entity
{"detail":[{"type":"value_error","loc":["body"],"msg":"Value error, вернулись раньше, чем уехали","input":{"start":"2027-05-03","end":"2027-05-01"},"ctx":{"error":{}}}]}
```

Дата пришла строкой, а в модели уже настоящий `date`: дни можно вычитать.

```quiz pw-q-053
Где проверять, что гостя нет в чёрном списке в базе данных?
- [ ] В `field_validator`
- [x] В функции маршрута или в зависимости
- [ ] В `Field`
> Модель проверяет форму данных. Всё, что требует базы или сети, живёт снаружи: иначе модель не создать даже в тесте.
```

```compare fastapi
people: int = Field(ge=1, le=6)
=== aspnet
record Ticket([Range(1, 6)] int People);
> Правила это атрибуты. Для правил между полями есть `IValidatableObject`.
=== express
const ticket = z.object({ people: z.number().int().min(1).max(6) });
> Zod строит схему цепочкой, а правило для двух полей пишут в `refine`.
=== django
people = forms.IntegerField(min_value=1, max_value=6)
> Для одного поля есть метод `clean_people`, для всей формы `clean`.
=== spring
record Ticket(@Min(1) @Max(6) int people) {}
> Для правил между полями пишут свою аннотацию к классу.
```

```work
Три вида проверок
Форма данных: в модели. Правила бизнеса, например «два билета в одни руки»: в отдельной функции, её легко проверить тестом. Последний рубеж: ограничения в самой базе, `UNIQUE` и `CHECK`. Они сработают, даже если два запроса пришли в одну миллисекунду.
```

## Что запомнить

- Простые границы пишут в `Field` и `Literal`.
- Валидатор возвращает значение или бросает `ValueError`.
- Спор двух полей решает `model_validator`.
