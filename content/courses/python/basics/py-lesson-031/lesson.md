# Итераторы

Разберёмся, как `for` достаёт элементы по одному, и научим свой класс работать в цикле.

## Архив Горизонта

Вера запускает обход отсеков во второй раз и получает пустой экран. Первый обход всё уже забрал, а скрипт об этом не сказал.

## Что делает for за кулисами

```python run
doors = ["A1", "B2"]
reader = iter(doors)
print(next(reader))
print(next(reader))
print(next(reader, "конец"))
```

```text output
A1
B2
конец
```

Итерируемый объект — тот, по которому можно пройти: список, строка, словарь. Итератор — «закладка» в этом проходе: он помнит место и по просьбе `next` отдаёт следующий элемент. `iter` создаёт такую закладку.

Когда элементы кончились, `next` вызывает ошибку `StopIteration`. Цикл `for` ловит её сам и спокойно завершается. Второй аргумент `next` задаёт значение вместо ошибки.

```quiz py-q-182
Чем итератор отличается от списка?
- [x] Он помнит место и проходится один раз
- [ ] Он всегда хранит копию всех элементов
- [ ] Из него можно брать элементы по индексу
> Список можно обходить сколько угодно: каждый раз создаётся новый итератор.
```

```compare python
reader = iter(items)
first = next(reader)
=== javascript typescript
const reader = items[Symbol.iterator]();
const first = reader.next().value;
> next возвращает объект с полями value и done, исключения нет.
=== java
var reader = items.iterator();
var first = reader.next();
> Перед next проверяют hasNext.
=== csharp
using var reader = items.GetEnumerator();
reader.MoveNext();
var first = reader.Current;
> MoveNext сообщает, есть ли элемент, а Current отдаёт его.
=== c cpp
auto reader = items.begin();
auto first = *reader;
> Итератор похож на указатель, конец сравнивают с items.end(). В C идут по индексу.
=== php
$reader = new ArrayIterator($items);
$first = $reader->current();
> Позицию двигают отдельным вызовом next().
=== go
for _, item := range items {
    use(item)
}
> Отдельный объект-закладку обычно не берут: есть range.
=== kotlin
val reader = items.iterator()
val first = reader.next()
> Есть пара hasNext и next, как в Java.
=== swift
var reader = items.makeIterator()
let first = reader.next()
> next возвращает nil, когда элементы кончились.
=== rust
let mut reader = items.iter();
let first = reader.next();
> next возвращает Some или None.
```

```walk
doors = ["A1", "B2"]
reader = iter(doors)
next(reader)
next(reader)
next(reader)
---
Есть список, прохода ещё нет
> 1
Появилась закладка перед первым элементом
> 2
Отдала A1 и сдвинулась
> 3
Отдала B2 и сдвинулась
> 4
Отдавать нечего: `StopIteration`
> 5
```

```python run crash
reader = iter(["A1"])
print(next(reader))
print(next(reader))
```

## Один список, много закладок

Каждый вызов `iter` даёт новую закладку. Они не мешают друг другу.

```python run
doors = ["A1", "B2", "C3"]
first = iter(doors)
second = iter(doors)
print(next(first), next(first), next(second))
```

```text output
A1 B2 A1
```

```predict py-q-600
Что выведет программа?
---
doors = ["A1", "B2", "C3"]
reader = iter(doors)
next(reader)
for door in reader:
    print(door)
= B2
= C3
> Цикл продолжил с того места, где стояла закладка. Так пропускают первую строку файла — заголовок.
```

```pairs
Соедини объект с тем, можно ли пройти его дважды.
список = сколько угодно раз
range(5) = тоже много раз
iter([1, 2]) = только один
открытый файл = один, пока не вернёшься в начало
> Повторно проходят **итерируемые** объекты. Итератор одноразовый.
```

```predict py-q-601
Что выведет программа?
---
pairs = zip([1, 2], ["a", "b"])
print(list(pairs))
print(list(pairs))
= [(1, 'a'), (2, 'b')]
= []
> `zip`, `map`, `filter`, `enumerate` и `reversed` отдают итераторы. Второй раз внутри уже пусто.
```

```bug
Отчёт всегда показывает среднее с ошибкой деления на ноль. Где причина?
---
values = map(int, ["4", "6"])
total = sum(values)
count = len(list(values))  <-
print(total / count)
> `sum` уже забрал все значения, и список получился пустым. Сохрани их: `values = list(map(...))`.
```

```quiz py-q-602
Функция получила параметр `items` и проходит его дважды. Чем это опасно?
- [ ] Ничем
- [ ] Второй проход медленнее
- [x] Ей могут передать итератор, и второй проход будет пустым
> Если нужно два прохода, начни с `items = list(items)`.
```

## Свой итератор

```python run
class Countdown:
    def __init__(self, start):
        self.current = start

    def __iter__(self):
        return self

    def __next__(self):
        if self.current == 0:
            raise StopIteration
        self.current -= 1
        return self.current + 1

timer = Countdown(3)
print(list(timer))
print(list(timer))
```

```text output
[3, 2, 1]
[]
```

Цикл требует двух методов. `__iter__` отдаёт итератор, `__next__` — очередной элемент или `raise StopIteration`. Здесь объект сам себе итератор, поэтому после первого прохода он исчерпан.

Если обходить нужно много раз, пусть `__iter__` каждый раз возвращает новый итератор: тогда позиция не хранится в самом объекте.

```predict py-q-183
Что напечатает код?
---
reader = iter([1, 2, 3])
print(next(reader))
print(sum(reader))
= 1
= 5
> Первый элемент уже забран, sum получает только остаток.
```

## Найди ошибку

```python run crash
names = ["A7", "B2"]
print(next(names))
```

Список — итерируемый объект, но не итератор: у него нет закладки. Сначала получи её: `next(iter(names))`.

```work
Пустой второй проход
`zip`, `map`, открытый файл: всё это одноразовое. Прошёл один раз, второй пуст, и без единой ошибки. Если данные нужны дважды, сначала `list(...)`. Свой итератор руками почти не пишут, для этого есть `yield`.
```

## Объект, который обходят много раз

Вера хочет обходить отсеки снова и снова. Пусть `__iter__` каждый раз создаёт новую закладку.

```python run
class Bays:
    def __init__(self, names):
        self.names = names

    def __iter__(self):
        return iter(self.names)

bays = Bays(["A1", "B2"])
print(list(bays))
print(list(bays))
print("B2" in bays)
first, second = bays
print(first)
```

```text output
['A1', 'B2']
['A1', 'B2']
True
A1
```

Работу сделала закладка обычного списка. А вместе с циклом заработали `in`, `list`, распаковка и `join`: всем им нужен только `__iter__`.

```quiz py-q-603
Чем `Bays` отличается от `Countdown`?
- [ ] В `Bays` нет элементов
- [x] `Bays` не хранит место прохода, поэтому его можно обойти снова
- [ ] `Bays` быстрее
> Место прохода живёт в закладке, а не в самом объекте.
```

```order
Собери класс, по которому можно пройти циклом сколько угодно раз.
1. class Shelf:
2.     def __init__(self, books):
3.         self.books = books
4.     def __iter__(self):
5.         return iter(self.books)
> Отдаём новый итератор на каждый проход.
```

```fill py-q-604
Класс должен работать в цикле `for`. Какой метод обязателен?
---
class Deck:
    def [[__iter__|__next__|iter]](self):
        return iter(["туз", "король"])
print(list(Deck()))
> `__next__` нужен самой закладке, а у нас она готовая.
```

## Бесконечный проход

Итератор не обязан заканчиваться. Модуль `itertools` хранит готовые.

```python run
from itertools import count, cycle, islice

print(list(islice(count(10, 5), 4)))
print(list(islice(cycle(["день", "ночь"]), 5)))

numbers = count(1)
print(next(numbers), next(numbers))
```

```text output
[10, 15, 20, 25]
['день', 'ночь', 'день', 'ночь', 'день']
1 2
```

`islice` берёт из прохода нужное количество. Без него бесконечный проход не остановится.

```quiz py-q-605
Что сделает `list(count(1))`?
- [ ] Вернёт пустой список
- [ ] Вернёт ошибку сразу
- [x] Не закончится, пока не кончится память
> Бесконечное не превращают в список. Берут кусок через `islice` или выходят из цикла через `break`.
```

```python run
from itertools import batched, chain, pairwise

print(list(chain(["A1"], ["B2", "C3"])))
print(list(pairwise([20, 23, 21])))
print(list(batched(["a", "b", "c"], 2)))
```

```text output
['A1', 'B2', 'C3']
[(20, 23), (23, 21)]
[('a', 'b'), ('c',)]
```

```pairs
Соедини функцию с задачей.
chain = пройти несколько списков подряд
pairwise = сравнить каждого с соседом
batched = разбить на пачки
islice = взять первые несколько
> Все они ленивые: отдают по одному и работают даже с огромным файлом.
```

```predict py-q-606
Что выведет программа?
---
from itertools import pairwise

readings = [20, 23, 21]
print([b - a for a, b in pairwise(readings)])
= [3, -2]
> Изменение от замера к замеру: +3 и −2.
```

## Обход Веры

Теперь отсеки можно обходить когда угодно, начиная с любого места, и обход пройдёт по кругу.

```python run
from itertools import cycle, islice

class Bays:
    def __init__(self, names):
        self.names = names

    def __iter__(self):
        return iter(self.names)

    def round_from(self, start):
        """Один полный круг, начиная с отсека start."""
        place = self.names.index(start)
        return islice(cycle(self.names), place, place + len(self.names))

bays = Bays(["A1", "B2", "C3", "D4"])
print(", ".join(bays.round_from("C3")))
print(", ".join(bays.round_from("B2")))
print(", ".join(bays))
```

```text output
C3, D4, A1, B2
B2, C3, D4, A1
A1, B2, C3, D4
```

```quiz py-q-607
Почему второй обход больше не пустой?
- [x] Каждый вызов создаёт новый проход
- [ ] Список стал длиннее
- [ ] `cycle` запоминает место
> Бесконечный круг обрезан до одного полного оборота.
```

## Что запомнить

- `iter(x)` даёт закладку, `next` сдвигает её. `StopIteration` — конец.
- Список можно обойти много раз, итератор — один. `zip`, `map` и файл — итераторы.
- Нужны два прохода — сохрани в список.
- Чтобы класс работал в цикле, хватит `__iter__`, который возвращает новый итератор.
- `itertools`: `chain`, `pairwise`, `batched`, `islice`, `count`, `cycle`.
