# Структурированный вывод

Цель — описать json schema и проверять ответ на границе.

## Архив Горизонта

Карточка читается, но обязательный номер отсутствует. Иона сверяет ответ с формой, которую ждёт архив.

## Пример

```python run
properties = {"id": {"type": "integer"}, "title": {"type": "string"}}
schema = {"type": "object", "properties": properties, "required": ["id", "title"]}
print(schema["required"])
```

```text output
['id', 'title']
```

JSON Schema описывает форму JSON. type задаёт тип, properties задаёт правила для полей, required перечисляет обязательные поля. additionalProperties: false запрещает поля вне описанного набора в этом объекте. Сначала разбери JSON, потом проверь форму. Здесь реализуем узкий учебный контракт для строк и целых чисел, а не полный валидатор JSON Schema.

```quiz ai-q-207
Какое поле требует присутствия ключа?
- [x] required
- [ ] properties
- [ ] type
> Одного описания в properties недостаточно.
```

```fill ai-q-208
Отметь наличие поля title как обязательное.
---
schema = {"type": "object", "[[required|properties]]": ["title"]}
> required содержит имена обязательных полей.
```

## Найди ошибку

```python run
record = {"id": 3, "title": 7}
print("id" in record and "title" in record)
```

```text output
True
```

Проверь тип каждого поля по контракту.

## Что запомнить

- Одного описания в properties недостаточно.
