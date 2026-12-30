# Клиент AI и ответ по схеме

Спрячем модель за простым интерфейсом и проверим всё, что она вернула.

## Архив Горизонта

Помощник каталога должен был вернуть число полок. Вернул «около пяти», и программа записала это в базу.

## Интерфейс и подставная модель

```python run
class FakeModel:
    def __init__(self, reply):
        self.reply = reply

    def complete(self, prompt):
        return self.reply

def ask(model, question):
    return model.complete(f"Ответь JSON: {question}")

print(ask(FakeModel('{"shelves": 5}'), "сколько полок"))
```

```text output
{"shelves": 5}
```

Коду нужен один метод `complete`. Настоящий клиент и подставной выглядят одинаково, поэтому тесты идут без платных запросов.

## Проверка ответа

```python run
import json

def parse(reply):
    try:
        data = json.loads(reply)
    except json.JSONDecodeError:
        return "не JSON"
    if not isinstance(data, dict):
        return "не объект"
    shelves = data.get("shelves")
    if type(shelves) is not int or shelves < 0:
        return "неверное поле shelves"
    return shelves

for reply in ['{"shelves": 5}', '{"shelves": "около пяти"}', "Пять"]:
    print(parse(reply))
```

```text output
5
неверное поле shelves
не JSON
```

Ответ модели — чужой ввод. Проверяют формат, тип и диапазон. `type(value) is int` отсекает `true`, который в Python тоже считается целым.

```quiz py-q-259
Почему проверка isinstance(value, int) недостаточна для числа из JSON?
- [x] True тоже пройдёт: bool является подклассом int
- [ ] JSON не умеет хранить числа
- [ ] Числа всегда приходят строками
> Поэтому сравнивают точный тип.
```

```pairs py-q-260
Соедини ответ и причину отказа.
«Пять» = не JSON
[1, 2] = не объект
{"shelves": -1} = диапазон
{"shelves": "5"} = тип
> У каждого отказа своя причина.
```

## Найди ошибку

```python run
import json

data = json.loads('{"shelves": true}')
print(isinstance(data["shelves"], int))
```

```text output
True
```

`true` прошёл как число. Проверяй точный тип.

```work
Две границы вокруг модели
До неё: что ей показали. После: что из ответа приняли. Между ними может быть любая модель, её меняют раз в полгода. Поэтому проверку схемы пишут у себя и считают, сколько ответов не прошло.
```

## Что запомнить

- Модель прячут за маленьким интерфейсом.
- Тесты используют подставную модель.
- Ответ проверяют по формату, типу и диапазону.
