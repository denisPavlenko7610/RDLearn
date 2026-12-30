# Генераторы

Напишем итератор обычной функцией и будем получать значения только тогда, когда они нужны.

## Архив Горизонта

Журнал тепловых датчиков растёт всю ночь. Вера пробовала загрузить его в список целиком, и старый компьютер задумался надолго.

## yield отдаёт и ждёт

```python run
def bays(count):
    for number in range(1, count + 1):
        print("готовлю", number)
        yield number

reader = bays(2)
print("создан")
print(next(reader))
print(next(reader))
```

```text output
создан
готовлю 1
1
готовлю 2
2
```

Функция с `yield` называется **генератором**. Вызов `bays(2)` не выполняет тело, а создаёт итератор. Каждый `next` выполняет код до следующего `yield`, отдаёт значение и замирает на этом месте вместе со всеми переменными.

`return` завершает функцию насовсем, `yield` только приостанавливает.

```quiz py-q-184
Что происходит при вызове функции-генератора?
- [x] Создаётся генератор, тело пока не выполняется
- [ ] Функция сразу выполняется до конца
- [ ] Возвращается готовый список всех значений
> Код идёт только по запросу следующего значения.
```

```compare python
def numbers():
    yield 1
    yield 2
=== javascript typescript
function* numbers() {
  yield 1;
  yield 2;
}
> Генератор помечают звёздочкой после function.
=== java
var numbers = java.util.stream.IntStream.rangeClosed(1, 2);
> Слова yield для генераторов нет, ленивую обработку дают Stream.
=== csharp
IEnumerable<int> Numbers() {
    yield return 1;
    yield return 2;
}
> Пишут yield return, выполнение тоже ленивое.
=== c cpp
auto numbers = std::views::iota(1, 3);
> В C++20 есть ленивые диапазоны и корутины с co_yield; в C это пишут структурой с состоянием.
=== php
function numbers() {
    yield 1;
    yield 2;
}
> yield работает почти как в Python.
=== go
func numbers(yield func(int) bool) {
    _ = yield(1) && yield(2)
}
> Вместо yield как слова передают функцию; такие итераторы есть с Go 1.23.
=== kotlin
val numbers = sequence {
    yield(1)
    yield(2)
}
> sequence строит ленивую последовательность.
=== swift
let numbers = AnySequence([1, 2].lazy)
> Ключевого слова для генераторов нет: используют lazy и свои итераторы.
=== rust
let numbers = (1..=2).into_iter();
> Ленивость дают итераторы, отдельного yield в стабильном Rust нет.
```

```walk
def bays(count):
    for number in range(1, count + 1):
        yield number
reader = bays(2)
next(reader)
next(reader)
next(reader)
---
Вызов создал генератор, тело не выполнялось
> 4
Дошли до `yield`, отдали 1 и замерли
> 5, 2, 3
Продолжили цикл с того же места, отдали 2
> 6, 2, 3
Цикл кончился, функция завершилась: `StopIteration`
> 7
```

```predict py-q-608
Что выведет программа?
---
def steps():
    yield "раз"
    yield "два"
    print("конец")

for s in steps():
    print(s)
= раз
= два
= конец
> После второго `yield` цикл попросил следующее значение. Функция дошла до конца и напечатала «конец».
```

```predict py-q-609
Что выведет программа?
---
def numbers():
    yield 1
    yield 2

print(sum(numbers()), list(numbers()))
= 3 [1, 2]
> Каждый вызов `numbers()` создаёт **новый** генератор, поэтому оба полные.
```

```python run crash
def bays():
    yield 1

print(bays()[0])
```

У генератора нет номеров и длины. Нужен первый — `next(...)`, нужны все — `list(...)`.

```pairs
Соедини запись с тем, что она означает.
return x = закончить и отдать ответ
yield x = отдать и подождать
yield from items = отдать всё из другого прохода
return без значения = закончить генератор раньше
> Одного `yield` в теле достаточно, чтобы функция стала генератором.
```

```python run
def day():
    yield "подъём"
    yield from ["обход", "обед"]
    yield "отбой"

print(list(day()))
```

```text output
['подъём', 'обход', 'обед', 'отбой']
```

```quiz py-q-610
Функция с `yield` вызвана, но ничего не напечатала. Почему?
- [ ] В ней ошибка
- [ ] `yield` запрещает печать
- [x] Тело начнёт работать, только когда у неё попросят значение
> Самая частая растерянность новичка: «я вызвал, а оно молчит».
```

## Поток без списка

```python run
def parse(lines):
    for line in lines:
        yield int(line)

def only_hot(values):
    for value in values:
        if value > 30:
            yield value

readings = ["21", "35", "29", "41"]
print(sum(only_hot(parse(readings))))
```

```text output
76
```

Генераторы соединяют в цепочку: каждое значение проходит все шаги, и только потом берётся следующее. В памяти одновременно лежит одно значение, а не весь промежуточный список.

Короткая форма — генераторное выражение: как включение списка, но в круглых скобках.

```python run
squares = (n * n for n in range(4))
print(sum(squares))
print(sum(squares))
```

```text output
14
0
```

Второй `sum` получил ноль: генератор — итератор и проходится один раз.

```fill py-q-185
Нужна ленивая последовательность удвоенных чисел.
---
doubled = [[(n * 2 for n in values)|[n * 2 for n in values]]]
> Круглые скобки создают генератор, квадратные сразу строят список.
```

## Найди ошибку

```python run
def names():
    return "A7"
    yield "B2"

print(list(names()))
```

```text output
[]
```

`return` стоит раньше `yield`: генератор заканчивается, не отдав ничего. Замени `return` на `yield`.

```work
Файл на двадцать гигабайт
Цепочка из генераторов читает строку, чистит, отбирает и считает, а в памяти живёт одна строка. Так обрабатывают журналы серверов. Ошибка при этом выскочит не там, где создали генератор, а там, где его читают.
```

## Когда остановиться

Генератор может быть бесконечным. Он считает ровно столько, сколько попросили.

```python run
def fibonacci():
    a, b = 0, 1
    while True:
        yield a
        a, b = b, a + b

for n in fibonacci():
    if n > 50:
        break
    print(n, end=" ")
print()
```

```text output
0 1 1 2 3 5 8 13 21 34 
```

`while True` не завис: после каждого числа функция засыпала, а `break` больше её не будил.

```quiz py-q-611
Сколько чисел посчитал генератор?
- [x] Одиннадцать: десять напечатанных и ещё одно, 55, на котором вышли
- [ ] Бесконечно много
- [ ] Пятьдесят
> Лишнего он не считает.
```

```predict py-q-612
Что выведет программа?
---
from itertools import takewhile

def powers():
    n = 1
    while True:
        yield n
        n *= 2

print(list(takewhile(lambda n: n < 20, powers())))
= [1, 2, 4, 8, 16]
> `takewhile` берёт, пока условие верно, и останавливается на первом неподходящем.
```

## Сколько это в памяти

```python run
import sys

numbers = [n for n in range(100_000)]
lazy = (n for n in range(100_000))
print(sys.getsizeof(numbers) > 100_000, sys.getsizeof(lazy) < 1000)
print(sum(n for n in range(100_000)))
```

```text output
True True
4999950000
```

Список хранит сто тысяч элементов сразу, генератор — только своё место в проходе.

```quiz py-q-613
Когда список всё-таки лучше?
- [x] Когда нужно пройти несколько раз, взять по номеру или узнать длину
- [ ] Никогда
- [ ] Когда элементов много
> Маленькие данные спокойно держи в списке: он проще.
```

```bug
Ответ всегда «нет горячих». Где ошибка?
---
readings = (int(x) for x in ["21", "35"])
print("всего:", len(list(readings)))
hot = [r for r in readings if r > 30]  <-
print(hot or "нет горячих")
> Генератор уже потратили на подсчёт. Либо список с самого начала, либо один проход.
```

## Генератор и файл

Открытый файл сам отдаёт строки по одной, поэтому цепочка генераторов читает журнал любого размера.

```python run
from pathlib import Path

path = Path("heat.log")
path.write_text("09:00 21\n09:05 сбой\n09:10 35\n09:15 41\n", encoding="utf-8")

def read_lines(path):
    with path.open(encoding="utf-8") as file:
        for line in file:
            yield line.strip()

def parse(lines):
    for line in lines:
        time, value = line.split()
        if value.isdigit():
            yield time, int(value)

def only_hot(readings, limit):
    return ((time, value) for time, value in readings if value > limit)

for time, value in only_hot(parse(read_lines(path)), 30):
    print(time, value)
```

```text output
09:10 35
09:15 41
```

```order
Собери цепочку в порядке движения данных.
1. lines = read_lines(path)
2. readings = parse(lines)
3. hot = only_hot(readings, 30)
4. print(max(hot))
> Пока не вызвали `max`, ни одна строка файла не прочитана.
```

```quiz py-q-614
Файл в миллион строк. Сколько строк одновременно в памяти?
- [ ] Половина
- [x] Одна
- [ ] Миллион
> Каждая строка проходит все шаги и уходит.
```

## Сводка по часам

Соберём для Веры сводку: пачка замеров — одно среднее. Генератор сам копит и отдаёт.

```python run
def averages(values, size):
    """Среднее по каждой полной пачке из size значений."""
    batch = []
    for value in values:
        batch.append(value)
        if len(batch) == size:
            yield sum(batch) / size
            batch.clear()
    if batch:
        yield sum(batch) / len(batch)

heat = [20, 22, 24, 30, 32, 34, 40]
for number, value in enumerate(averages(heat, 3), start=1):
    print(f"час {number}: {value:.1f}")
```

```text output
час 1: 22.0
час 2: 32.0
час 3: 40.0
```

```quiz py-q-615
Зачем последний `if batch`?
- [ ] Это лишнее
- [x] Чтобы не потерять неполную пачку в конце
- [ ] Чтобы очистить память
> Семь замеров — две полные пачки и ещё один. Граница, которую забывают.
```

## Что запомнить

- Вызов генератора ничего не выполняет: работа идёт, когда просят значение.
- `yield from` отдаёт всё из другого прохода.
- Генератор может быть бесконечным: останавливает его тот, кто читает.
- У генератора нет длины и номеров, пройти его можно один раз.
- Цепочка генераторов читает файл любого размера.
