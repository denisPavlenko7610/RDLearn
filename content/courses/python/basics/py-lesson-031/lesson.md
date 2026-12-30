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

## Что запомнить

- `for` берёт итератор через `iter` и зовёт `next` до `StopIteration`.
- Итератор проходится один раз.
- Свой класс поддерживает цикл через `__iter__` и `__next__`.
