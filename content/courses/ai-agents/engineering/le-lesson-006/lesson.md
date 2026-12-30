# Ответ по схеме

Человеку нужен текст, а программе нужны **поля**: город, дата, число мест. Просьба «ответь в JSON» срабатывает почти всегда. «Почти» в программе это падение раз в сто запросов. Поэтому форму описывают **схемой** и передают модели вместе с запросом.

## Архив Горизонта

Вера ввела бланки. До этого заявки приходили так: «на завтра, нас трое, ну вы поняли». Поняли все по-разному. Приехало девять человек, автобус и осёл.

## Схема из класса

В Python схему описывают классом **Pydantic**. Из него получается и JSON Schema для модели, и проверка ответа.

```fastapi run
from typing import Literal

from pydantic import BaseModel, Field

class Request(BaseModel):
    """Заявка жителя."""
    kind: Literal["вопрос", "жалоба", "покупка"] = Field(description="Чего хочет человек")
    people: int = Field(ge=1, le=20, description="Сколько человек")
    place: str | None = Field(description="Место из письма или null, если его нет")

schema = Request.model_json_schema()
print(schema["required"])
print(schema["properties"]["kind"])
print(schema["properties"]["people"])
```

```text output
['kind', 'people', 'place']
{'description': 'Чего хочет человек', 'enum': ['вопрос', 'жалоба', 'покупка'], 'title': 'Kind', 'type': 'string'}
{'description': 'Сколько человек', 'maximum': 20, 'minimum': 1, 'title': 'People', 'type': 'integer'}
```

Описания полей это не украшение. Модель читает их как инструкцию: «или null, если его нет» отучает её выдумывать место.

```quiz le-q-601
Зачем полю `place` разрешён `null`?
- [x] Чтобы модель могла честно сказать «в письме этого нет»
- [ ] Чтобы сэкономить токены
- [ ] JSON не умеет хранить строки
> Обязательное поле без «нет» заставляет выдумывать. Дай модели законный способ не знать.
```

## Как схему передают

У провайдеров это называется **structured output**. Сервер не просто просит модель, а запрещает ей токены, которые нарушают схему. Настоящий код, нужны ключи:

```python
response = OpenAI().responses.parse(model=MODEL, input=letter, text_format=Request)
request = response.output_parsed

message = Anthropic().messages.parse(
    model=MODEL, max_tokens=2000, output_format=Request,
    messages=[{"role": "user", "content": letter}],
)
request = message.parsed_output
```

В обоих случаях возвращается готовый объект `Request`. Но две дыры остаются: ответ могли **оборвать** по длине, и модель могла **отказаться** отвечать. Тогда объекта нет.

```fill le-q-602
Проверь, что объект вообще пришёл.
---
if response.output_parsed is [[None|False|""]]:
    return ask_human(letter)
> Отказ и обрыв дают пустоту вместо объекта. Без проверки программа упадёт на первом же поле.
```

## Проверка на своей стороне

Не все модели умеют схему строго, а открытые модели и прокси тем более. Ответ всё равно проверяют у себя: это одна строка.

```fastapi run
from typing import Literal

from pydantic import BaseModel, Field, ValidationError

class Request(BaseModel):
    kind: Literal["вопрос", "жалоба", "покупка"]
    people: int = Field(ge=1, le=20)
    place: str | None

answers = [
    '{"kind": "покупка", "people": 3, "place": "театр"}',
    '{"kind": "покупка", "people": 300, "place": "театр"}',
    '{"kind": "крик души", "people": "много"}',
]
for text in answers:
    try:
        print(Request.model_validate_json(text))
    except ValidationError as error:
        for problem in error.errors():
            print("  ошибка:", problem["loc"][0], problem["type"])
```

```text output
kind='покупка' people=3 place='театр'
  ошибка: people less_than_equal
  ошибка: kind literal_error
  ошибка: people int_parsing
  ошибка: place missing
```

Pydantic перечисляет **все** ошибки сразу. Такой список пригодится в следующем уроке: его можно показать модели и попросить исправиться.

```predict le-q-603
Что получится, если число пришло строкой?
---
from pydantic import BaseModel

class Order(BaseModel):
    people: int

order = Order.model_validate_json('{"people": "3"}')
print(order.people + 1)
= 4
> Pydantic превращает понятную строку в число. Если это нежелательно, включают строгий режим: `strict=True`.
```

## Списки и вложенные объекты

В одном письме может быть три просьбы. Схема умеет списки и объекты внутри объектов.

```fastapi run
from pydantic import BaseModel, Field

class Item(BaseModel):
    name: str
    count: int = Field(ge=1)

class Order(BaseModel):
    reason: str = Field(description="Почему понял именно так, одно предложение")
    items: list[Item] = Field(max_length=10)

answer = """{"reason": "Просят билеты и карту", "items": [
  {"name": "билет", "count": 2}, {"name": "карта", "count": 1}]}"""
order = Order.model_validate_json(answer)
print(sum(item.count for item in order.items))
print(order.items[0])
```

```text output
3
name='билет' count=2
```

Поле `reason` стоит **первым** не случайно. Модель пишет поля по порядку. Если сначала попросить объяснение, решение опирается на него. Если объяснение последнее, оно станет оправданием уже сделанного выбора.

```quiz le-q-604
Где поставить поле с объяснением?
- [x] Перед ответом
- [ ] После ответа
- [ ] Порядок не важен
> Модель пишет слева направо и не возвращается. Всё, что поможет решить, должно быть раньше решения.
```

## Маленькая схема лучше большой

Схема на сорок полей с тремя уровнями вложенности кажется удобной: один запрос, всё сразу. На деле модель путается, ответ длинный и дорогой, а одна ошибка портит всё. Полезные правила:

- Не больше десятка полей. Остальное вторым запросом.
- Слова для выбора короткие и разные: `Literal`, а не свободная строка.
- То, что можно вычислить, не спрашивай: сумму посчитает код.
- Числовые номера не проси: модель легко выдумает `id`. Дай ей список и проси выбрать из него.

```fastapi run
from typing import Literal

from pydantic import BaseModel, ValidationError, create_model

flights = {"Г-7": "Север, 10:00", "Г-9": "Юг, 12:30"}
Choice = create_model("Choice", flight=(Literal[*flights], ...))

print(Choice.model_validate({"flight": "Г-9"}).flight)
try:
    Choice.model_validate({"flight": "Г-8"})
except ValidationError:
    print("такого рейса нет в списке")
```

```text output
Г-9
такого рейса нет в списке
```

Модель `Choice` собрана на ходу: в ней разрешены только рейсы, которые есть **сейчас**. Выдумать новый нельзя.

```bug le-q-605
Итог заказа иногда не сходится. Какая строка просит модель о лишнем?
---
class Order(BaseModel):
    items: list[Item]
    delivery: Literal["почта", "сам"]
    total: float <-
    comment: str | None
> Сумму считает программа по своим ценам. Модель складывает неуверенно, и цен она не знает.
```

## Верная форма ещё не верный смысл

Схема гарантирует, что `people` это число от 1 до 20. Она не гарантирует, что в письме было три человека, а не четыре.

```fastapi run
from pydantic import BaseModel

class Booking(BaseModel):
    people: int
    quote: str

def check(booking, letter):
    problems = []
    if booking.quote not in letter:
        problems.append("цитаты нет в письме")
    if str(booking.people) not in booking.quote:
        problems.append("числа нет в цитате")
    return problems or "похоже на правду"

letter = "Здравствуйте! Нас будет 4 человека, приедем в пятницу."
print(check(Booking(people=4, quote="Нас будет 4 человека"), letter))
print(check(Booking(people=3, quote="Нас трое"), letter))
```

```text output
похоже на правду
['цитаты нет в письме', 'числа нет в цитате']
```

Приём простой: попроси **цитату**, на которой основан ответ, и проверь кодом, что она есть в исходном тексте.

```quiz le-q-606
Ответ прошёл проверку схемы. Что известно точно?
- [ ] Ответ верный
- [x] Нужные поля есть и типы правильные
- [ ] Модель ничего не выдумала
> Схема проверяет форму. Смысл проверяют цитатой, данными или человеком.
```

```work
Схема это договор
Схему ответа хранят рядом с промптом и меняют вместе с ним. Удалил поле: сломался отчёт у соседней команды. Поэтому новые поля сначала добавляют необязательными, ждут, пока все привыкнут, и только потом старые убирают. Точно так же, как в обычном API.
```

## Что запомнить

- Схему описывают классом Pydantic и отдают модели.
- Ответ проверяют и у себя: обрыв и отказ никуда не делись.
- Схема проверяет форму, а смысл проверяет код.
