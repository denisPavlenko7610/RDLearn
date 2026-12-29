# Structured Output

Получим от модели данные, с которыми может работать программа, и не поверим им на слово.

## Архив Горизонта

Марк просит модель назвать отсек и срочность. В ответ приходит дружелюбный абзац, из которого программа не может достать ни то ни другое.

## JSON вместо прозы

```python run
import json

reply = '{"bay": "B2", "urgent": true}'
data = json.loads(reply)
print(data["bay"], data["urgent"])
```

```text output
B2 True
```

Structured Output — ответ заранее заданной формы, обычно JSON: пары «ключ: значение», списки, числа, строки и `true`/`false`. `json.loads` превращает такую строку в словарь Python.

Многим сервисам можно передать JSON Schema — описание того, какие поля обязательны и какого они типа. Это повышает шанс получить нужную форму, но проверку в своей программе не заменяет.

```quiz ai-q-188
Сервис поддерживает JSON Schema. Нужна ли проверка в программе?
- [x] Да: ответ может быть обрезан или содержать неверные значения
- [ ] Нет: схема гарантирует правду
- [ ] Только при первом запуске
> Правильная форма не означает правильное содержимое.
```

## Разбор может не получиться

```python run
import json

def parse(text):
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        return None

print(parse('{"bay": "B2"}'))
print(parse('Конечно! Вот ответ'))
```

```text output
{'bay': 'B2'}
None
```

`try` выполняет код, который может вызвать ошибку, а `except` говорит, что делать при конкретной ошибке. `JSONDecodeError` означает, что строка не является JSON.

## Проверь поля и типы

```python run
def problems(data):
    found = []
    if not isinstance(data.get("bay"), str):
        found.append("bay")
    if not isinstance(data.get("urgent"), bool):
        found.append("urgent")
    return found

print(problems({"bay": "B2", "urgent": "да"}))
```

```text output
['urgent']
```

`isinstance` проверяет тип значения. Строка «да» похожа на согласие, но это не `true`: программа не должна догадываться.

```fill ai-q-189
Проверь, что urgent — логическое значение.
---
ok = isinstance(data.get("urgent"), [[bool|str|int]])
> Логические значения JSON становятся в Python типом bool.
```

## Найди ошибку

```python run crash
import json

data = json.loads("{'bay': 'B2'}")
```

В JSON строки пишут в двойных кавычках. Это запись словаря Python, а не JSON: нужно `'{"bay": "B2"}'`.

## Что запомнить

- Структурный ответ разбирают из JSON.
- Ошибку разбора обрабатывают явно.
- Поля, типы и допустимые значения проверяет программа.
