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

```python run crash
def find(name: str, shelf: dict[str, int]) -> int | None:
    return shelf.get(name)

print(find("гайка", {}) + 1)
```

Самая знаменитая ошибка Python: `NoneType`. Анализатор показал бы её ещё до запуска: слева может стоять `None`.

```pairs
Соедини подпись с тем, что она обещает.
-> int = всегда число
-> int | None = число или ничего
-> int | str = число или строка
-> None = никогда ничего
> Честная подпись заставляет вызвавшего подумать о пустом случае.
```

```quiz py-q-737
Функция `find` иногда возвращает `None`, а подпись говорит `-> int`. Чем это плохо?
- [ ] Ничем
- [ ] Программа не запустится
- [x] Вызвавший поверит и не проверит
> Подпись, которая врёт, хуже, чем её отсутствие.
```

```predict py-q-738
Что выведет программа?
---
values = {"болт": 0}
count = values.get("болт")
print("есть" if count else "нет")
print("есть" if count is not None else "нет")
= нет
= есть
> Ноль — тоже «нет» для `if`. Сколько болтов — вопрос другой: запись есть, и там ноль.
```

```fill py-q-739
Нужно отличить «нет записи» от «ноль». Что вставить?
---
count = {"болт": 0}.get("болт")
if count [[is None|== 0|== ""]]:
    print("нет записи")
else:
    print("на складе", count)
> С `None` сравнивают через `is`: он в программе один.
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

## Выйти пораньше

Проверь пустой случай первым и закончи. Дальше тип уже точный, и вложенность не растёт.

```python run
def label(robot: dict | None) -> str:
    if robot is None:
        return "место свободно"
    charge = robot.get("charge")
    if charge is None:
        return f"{robot['name']}: заряд неизвестен"
    return f"{robot['name']}: {charge}%"

print(label(None))
print(label({"name": "A7"}))
print(label({"name": "B2", "charge": 0}))
```

```text output
место свободно
A7: заряд неизвестен
B2: 0%
```

```walk
def label(robot):
    if robot is None:
        return "место свободно"
    return robot["name"]
---
Здесь `robot` — словарь **или** `None`
> 1
Пустой случай ушёл
> 2-3
Ниже анализатор уверен: это словарь
> 4
```

```quiz py-q-740
Как называется то, что произошло с типом?
- [ ] Наследование
- [x] Сужение: из двух вариантов остался один
- [ ] Преобразование
> Значение не менялось, стало больше известно о нём.
```

```bug
Анализатор всё ещё видит `None` в последней строке. Чего не хватает?
---
def title(book: str | None) -> str:
    if book is None:
        print("нет книги")  <-
    return book.upper()
> После печати программа пойдёт дальше и упадёт. Нужен `return` или `raise`.
```

## Запасное значение

```python run
def volume(settings: dict[str, int]) -> int:
    value = settings.get("volume")
    return 5 if value is None else value

print(volume({}), volume({"volume": 0}))
print({}.get("volume", 5), {"volume": 0}.get("volume") or 5)
```

```text output
5 0
5 5
```

Последняя запись ошиблась: громкость ноль превратилась в пять. `or` заменяет всё «пустое», а не только `None`.

```predict py-q-741
Что выведет программа?
---
name = ""
print(name or "без имени")
print("без имени" if name is None else repr(name))
= без имени
= ''
> Для имени пустая строка — и правда отсутствие, тут `or` уместен. Решай каждый раз.
```

```quiz py-q-742
Когда `value or default` безопасен?
- [ ] Всегда
- [ ] Никогда
- [x] Когда ноль, пустая строка и пустой список тоже значат «нет»
> Для чисел это почти всегда ошибка.
```

## Разные варианты и match

Когда вариантов несколько, `match` разбирает их по виду.

```python run
def describe(value: int | str | list[int] | None) -> str:
    match value:
        case None:
            return "пусто"
        case int():
            return f"число {value + 1}"
        case str():
            return f"текст {value.upper()}"
        case [first, *rest]:
            return f"список с {first} и ещё {len(rest)}"
        case _:
            return "пустой список"

for value in (4, "ok", [7, 8], [], None):
    print(describe(value))
```

```text output
число 5
текст OK
список с 7 и ещё 1
пустой список
пусто
```

```quiz py-q-743
Функция принимает пять разных типов. О чём подумать?
- [ ] Ни о чём
- [x] Не пора ли разделить её на несколько функций
- [ ] О скорости
> Чем шире вход, тем больше случаев нужно помнить и проверять.
```

## Вернуть None или бросить ошибку

```pairs
Соедини функцию с честным ответом на «не нашлось».
find_book(title) = None: это обычный случай
get_config("host") = исключение: без адреса работать нельзя
search(text) = пустой список
is_ready() = False
> По имени тоже понятно: `find` может не найти, `get` обязан вернуть.
```

```order
Собери поиск, который честно возвращает `None`.
1. def find(name: str, robots: list[str]) -> str | None:
2.     for robot in robots:
3.         if robot == name:
4.             return robot
5.     return None
> Без последней строки Python вернул бы `None` сам, но явный ответ понятнее.
```

## Поиск, который не падает

```python run
from dataclasses import dataclass

@dataclass
class Item:
    name: str
    place: str | None = None

shelf = [Item("болт", "A1"), Item("реле")]

def find(name: str) -> Item | None:
    for item in shelf:
        if item.name == name:
            return item
    return None

def where(name: str) -> str:
    item = find(name)
    if item is None:
        return f"«{name}» не числится"
    if item.place is None:
        return f"«{item.name}» есть, но место не записано"
    return f"«{item.name}» лежит в {item.place}"

for name in ["болт", "реле", "насос"]:
    print(where(name))
```

```text output
«болт» лежит в A1
«реле» есть, но место не записано
«насос» не числится
```

```quiz py-q-744
Сколько разных «ничего» здесь различают?
- [ ] Одно
- [ ] Ни одного
- [x] Два: нет предмета и нет места
> Раньше оба случая заканчивались одинаковым падением.
```

## Что запомнить

- `int | None` — честная подпись для «может не найтись».
- Сначала проверь `is None` и выйди, дальше тип точный.
- `if value` отбросит и ноль. Для чисел пиши `is None`.
- `or` заменяет всё пустое, а не только `None`.
- `find` возвращает `None`, `get` вызывает ошибку, поиск списком даёт пустой список.
