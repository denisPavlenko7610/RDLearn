# Optional и Union

Опишем значение, которого может не быть, и проверим его до использования.

## Архив Горизонта

Поиск предмета вернул «ничего», а следующая строка попросила у этого «ничего» название.

## Либо значение, либо None

```python run
def find(name: str, shelf: dict[str, int]) -> int | None:
    return shelf.get(name)

count = find("болт", {"болт": 3})
missing = find("гайка", {})
print(count, missing)
```

```text output
3 None
```

`int | None` читается как «целое или ничего». Это объединение типов, Union. Старая запись `Optional[int]` означает то же самое. Анализатор напомнит: пока не проверено, что значение не `None`, считать с ним нельзя.

```quiz py-q-215
Что означает Optional[str]?
- [x] Строка или None
- [ ] Параметр можно не передавать
- [ ] Строка, которую можно изменить
> Optional говорит о возможных значениях, а не о необязательном аргументе.
```

## Сужение типа

```python run
def describe(value: int | str | None) -> str:
    if value is None:
        return "пусто"
    if isinstance(value, int):
        return f"число {value + 1}"
    return f"текст {value.upper()}"

for value in (4, "ok", None):
    print(describe(value))
```

```text output
число 5
текст OK
пусто
```

После проверки `is None` или `isinstance` анализатор знает тип точнее. Это называют **сужением типа**. Проверяют именно `is None`: условие `if not value` отбросило бы и ноль, и пустую строку.

```predict py-q-216
Что напечатает код?
---
count = 0
print("нет" if not count else count)
print("нет" if count is None else count)
= нет
= 0
> Ноль ложен в условии, но он не None.
```

## Найди ошибку

```python run crash
def find(name, shelf):
    return shelf.get(name)

print(find("гайка", {}) + 1)
```

`get` вернул `None`, и сложение упало с `TypeError`. Сначала проверь результат на `None`.

```work
None расползается
Одна функция вернула `None`, и проверка нужна во всех десяти местах выше. Поэтому поиск часто делают в двух видах: `find` может вернуть `None`, а `get` бросает ошибку. Имя сразу говорит, чего ждать.
```

## Что запомнить

- `X | None` — значение может отсутствовать.
- Проверка `is None` сужает тип.
- Ноль и пустая строка — не `None`.
