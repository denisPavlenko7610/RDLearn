# Аннотации типов

Подпишем, что функция принимает и возвращает, и найдём несовместимый аргумент до запуска.

## Архив Горизонта

Функция награды получила строку вместо числа и радостно выдала `"101010"` монет.

## Подсказки, а не проверки

```python run
def reward(base: int) -> int:
    return base * 3

print(reward(10))
print(reward("10"))
```

```text output
30
101010
```

Запись `base: int` называется **аннотацией типа**, а `-> int` говорит о результате. Python во время запуска их не проверяет: строка прошла и умножилась как строка.

Проверяют аннотации отдельные программы — статические анализаторы, например mypy или pyright. Они читают код, не запуская его, и сообщают о несовместимых типах. Редактор использует те же подсказки для автодополнения.

```quiz py-q-213
Что сделает Python, если передать строку в параметр с аннотацией int?
- [x] Выполнит функцию, не проверяя тип
- [ ] Остановит программу до вызова
- [ ] Превратит строку в число
> Аннотации читают инструменты и люди, а не интерпретатор.
```

```walk
def reward(base: int, name: str = "Рен") -> str:
    total: int = base * 3
    return f"{name}: {total}"
---
`base` ждёт целое число
> 1
`name` — строка, и у неё есть значение по умолчанию
> 1
После стрелки — что функция вернёт
> 1
Переменную тоже можно подписать, но нужно это редко: тип и так ясен
> 2
```

```pairs
Соедини функцию с её подписью.
длина слова = (word: str) -> int
есть ли заряд = (charge: int) -> bool
напечатать отчёт = (text: str) -> None
среднее = (values: list[float]) -> float
> `None` после стрелки означает «ничего не возвращает».
```

```text
$ mypy station.py
station.py:4: error: Argument 1 to "reward" has incompatible type "str"; expected "int"
Found 1 error in 1 file (checked 1 source file)
```

Программу ещё не запускали, а ошибка уже найдена. Редактор подчеркнёт это место прямо при наборе.

```quiz py-q-728
Кто поймал строку вместо числа?
- [x] Анализатор, который прочитал подписи
- [ ] Python при запуске
- [ ] Никто
> Для Python это просто заметки на полях.
```

```predict py-q-729
Что выведет программа?
---
def double(x: int) -> int:
    return x * 2

print(double("аб"))
print(double([1]))
= абаб
= [1, 1]
> Подписи не мешают работать. Поэтому важные данные снаружи всё равно проверяют кодом.
```

```quiz py-q-730
Где подписи нужнее всего?
- [ ] Нигде
- [x] У функций, которые вызывают из других мест
- [ ] У каждой переменной
> Граница функции — это договор. Внутри неё типы обычно видны и так.
```

## Коллекции

```python run
def total(prices: list[int], tax: dict[str, float]) -> float:
    return sum(prices) * tax["rate"]

print(total([10, 20], {"rate": 1.5}))
print(total.__annotations__["prices"])
```

```text output
45.0
list[int]
```

`list[int]` — список целых, `dict[str, float]` — словарь со строковыми ключами и дробными значениями. Аннотации хранятся у функции в `__annotations__`.

```fill py-q-214
Подпиши функцию, которая возвращает список имён.
---
def names() -> [[list[str]|str|dict[str]]]:
    return ["A7", "B2"]
> Результат — список, и каждый элемент в нём строка.
```

```compare python
def reward(base: int) -> int:
    return base * 2
=== javascript typescript
function reward(base: number): number {
  return base * 2;
}
> В JavaScript типов в сигнатуре нет, в TypeScript компилятор их проверяет.
=== java
int reward(int base) { return base * 2; }
> Типы обязательны и проверяются при сборке.
=== csharp
int Reward(int value) => value * 2;
> Несовместимый аргумент не скомпилируется.
=== c cpp
int reward(int base) { return base * 2; }
> Типы проверяет компилятор, в C тоже.
=== php
function reward(int $base): int { return $base * 2; }
> PHP проверяет типы параметров во время выполнения.
=== go
func reward(base int) int { return base * 2 }
> Тип пишут после имени, проверка при сборке.
=== kotlin
fun reward(base: Int): Int = base * 2
> Запись похожа, но компилятор строг.
=== swift
func reward(_ base: Int) -> Int { base * 2 }
> Типы проверяются при сборке.
=== rust
fn reward(base: i32) -> i32 { base * 2 }
> Типы в сигнатуре обязательны.
```

## Найди ошибку

```python run
def double(value: int) -> int:
    return value * 2

print(double("21"))
```

```text output
2121
```

Аннотация не превратила строку в число. Сделай это явно: `double(int("21"))`.

```work
Подсказки проверяет кто-то другой
Сам Python на них не смотрит. Смотрят редактор и проверяющий: mypy, Pyright или новый ty. Его ставят в проверку проекта, и ошибка видна до запуска. В старом коде начинают с новых функций, а не со всего сразу.
```

## Точнее, чем просто список

```pairs
Соедини данные с их типом.
[1, 2, 3] = list[int]
{"болт": 0.5} = dict[str, float]
("A7", 80) = tuple[str, int]
{"срочно", "склад"} = set[str]
(4, 9, 2), любой длины = tuple[int, ...]
> У кортежа подписывают каждое место, у списка — один тип на всех.
```

Длинному типу дают имя. Тогда подпись читается как фраза.

```python run
type Shift = dict[str, list[int]]

def busiest(shift: Shift) -> str:
    return max(shift, key=lambda name: sum(shift[name]))

print(busiest({"Рен": [4, 4], "Мира": [6, 5]}))
```

```text output
Мира
```

```quiz py-q-731
Функция только читает список и не меняет. Что лучше написать в подписи?
- [ ] `list[int]`
- [ ] `object`
- [x] `Sequence[int]` или `Iterable[int]`: подойдёт и кортеж
> Проси самое малое, что тебе нужно. А возвращай точный тип.
```

```python run
from collections.abc import Iterable

def total(values: Iterable[int]) -> int:
    return sum(values)

print(total([1, 2]), total((3, 4)), total(n for n in range(4)))
```

```text output
3 7 6
```

```quiz py-q-732
Чем плох `Any`?
- [ ] Он медленный
- [x] Он выключает проверку: анализатор поверит всему
- [ ] Его нет в Python
> `Any` честен там, где тип и правда неизвестен, например сразу после `json.loads`.
```

## Подписать функцию и выбор из слов

Функция как параметр — это `Callable`: что принимает и что вернёт. А если годятся только несколько слов, их перечисляет `Literal`.

```python run
from collections.abc import Callable
from typing import Literal

type Mode = Literal["day", "night"]

def apply(values: list[int], rule: Callable[[int], int]) -> list[int]:
    return [rule(v) for v in values]

def limit(mode: Mode) -> int:
    return 40 if mode == "day" else 25

print(apply([1, 2], lambda n: n * 10))
print(limit("night"))
```

```text output
[10, 20]
25
```

```quiz py-q-733
Что скажет анализатор на `limit("nihgt")`?
- [ ] Исправит само
- [x] Такого слова нет среди разрешённых
- [ ] Ничего
> Опечатка в строке найдена до запуска. Обычный `str` её пропустил бы.
```

```fill py-q-734
Функция принимает функцию без аргументов, которая возвращает строку. Что вставить?
---
from collections.abc import Callable
def show(make: [[Callable[[], str]|str|Callable]]) -> None:
    print(make())
show(lambda: "готово")
> В квадратных скобках сначала список аргументов, потом результат.
```

## Типы для своих данных

Имя класса — тоже тип. А словарь с известными полями описывают через `TypedDict`.

```python run
from dataclasses import dataclass
from typing import TypedDict

@dataclass
class Robot:
    name: str
    charge: int

class Row(TypedDict):
    name: str
    charge: int

def load(row: Row) -> Robot:
    return Robot(row["name"], row["charge"])

def weakest(robots: list[Robot]) -> Robot:
    return min(robots, key=lambda r: r.charge)

print(weakest([load({"name": "A7", "charge": 80}), load({"name": "B2", "charge": 15})]))
```

```text output
Robot(name='B2', charge=15)
```

```quiz py-q-735
Что теперь подскажет редактор после `weakest(...).`?
- [x] Поля `name` и `charge`
- [ ] Ничего
- [ ] Методы списка
> Ради этих подсказок типы и пишут чаще всего.
```

```bug
Анализатор ругается на вызов ниже. Какую подпись поправить?
---
def average(values: list[int]) -> int:  <-
    return sum(values) / len(values)
result: float = average([1, 2])
> Деление даёт `float`. Подпись обещала `int`, а это неправда.
```

## Награда без сюрпризов

Подпишем начисление наград. И добавим проверку там, где данные приходят снаружи.

```python run
from typing import Literal

type Rank = Literal["новичок", "мастер"]
BONUS: dict[Rank, float] = {"новичок": 1.0, "мастер": 1.5}

def reward(base: int, rank: Rank) -> int:
    """Монеты за задание."""
    return round(base * BONUS[rank])

def read_base(raw: object) -> int:
    """Число из чужих данных или понятная ошибка."""
    if isinstance(raw, bool) or not isinstance(raw, (int, str)):
        raise TypeError(f"награда: {raw!r}")
    return int(raw)

print(reward(read_base("10"), "мастер"))
print(reward(read_base(10), "новичок"))
try:
    read_base(None)
except TypeError as error:
    print(error)
```

```text output
15
10
награда: None
```

```quiz py-q-736
Почему одних подписей здесь мало?
- [ ] Они устарели
- [ ] Их хватило бы
- [x] Анализатор не видит, что придёт из файла или сети во время работы
> Внутри программы верим типам, на входе проверяем кодом.
```

## Что запомнить

- Подпись: `def f(x: int) -> str:`. Python её не проверяет, анализатор и редактор — да.
- Подписывай границы функций. `None` — ничего не возвращает.
- `Iterable` и `Sequence` на входе мягче, чем `list`.
- `Literal` перечисляет разрешённые слова, `Callable[[int], str]` описывает функцию, `type Имя = …` даёт типу имя.
- Данные снаружи проверяй кодом.
