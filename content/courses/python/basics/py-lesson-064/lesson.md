# Инструменты для игр

Напишем проверки, которые ловят ошибки в данных раньше игроков.

## Архив Горизонта

В таблице предметов два меча получили один идентификатор. Игроки покупали один, а получали другой.

## Дубли идентификаторов

```python run
from collections import Counter

items = [{"id": "sword"}, {"id": "shield"}, {"id": "sword"}]
counts = Counter(item["id"] for item in items)
print(sorted(key for key, n in counts.items() if n > 1))
```

```text output
['sword']
```

`Counter` считает, сколько раз встретилось каждое значение. Повторяющийся идентификатор — ошибка: по нему игра находит предмет.

## Правила баланса

```python run
items = [
    {"id": "sword", "price": 100, "damage": 10},
    {"id": "stick", "price": 0, "damage": 50},
]

def problems(item):
    found = []
    if item["price"] <= 0:
        found.append("цена")
    if not 1 <= item["damage"] <= 30:
        found.append("урон")
    return found

for item in items:
    if problems(item):
        print(item["id"], problems(item))
```

```text output
stick ['цена', 'урон']
```

Проверяющий скрипт перечисляет все проблемы сразу, а не останавливается на первой. Его запускают при сборке: ошибка с ненулевым кодом не даёт выпустить сломанные данные.

```quiz py-q-249
Зачем перечислять все проблемы, а не только первую?
- [x] Их можно исправить за один проход
- [ ] Так быстрее считается цена
- [ ] Иначе Python не даст вывести текст
> Каждый повторный запуск — потраченное время.
```

```predict py-q-250
Что напечатает код?
---
from collections import Counter
print(Counter("aab")["a"])
= 2
> Counter хранит число повторов.
```

## Найди ошибку

```python run
seen = []
ids = ["a", "b", "a"]
for value in ids:
    if value not in seen:
        seen.append(value)
print(len(seen) == len(seen))
```

```text output
True
```

Список сравнивают сам с собой, проверка всегда проходит. Сравнивай длину `seen` с длиной `ids`.

```work
Так Python и живёт в играх
Сама игра на C# или C++, а вокруг неё скрипты на Python: проверить таблицы, сжать картинки, собрать отчёт о балансе. Запускаются они при каждой заливке. Blender, Maya и Unreal тоже понимают Python внутри.
```

## Что запомнить

- Идентификаторы должны быть уникальны.
- Проверки перечисляют все нарушения.
- Данные проверяют до выпуска.
