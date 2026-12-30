# Специальные методы

Научим свои объекты печататься, сравниваться, складываться и работать в множествах.

## Архив Горизонта

Вера сложила две одинаковые координаты в множество и получила две. Карта решила, что на перекрёстке два маяка.

## Как объект выглядит

```python run
class Point:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    def __repr__(self):
        return f"Point({self.x}, {self.y})"

    def __str__(self):
        return f"({self.x}; {self.y})"

point = Point(2, 5)
print(point)
print([point])
```

```text output
(2; 5)
[Point(2, 5)]
```

Методы с двумя подчёркиваниями по краям называют специальными: Python вызывает их сам. `__str__` — вид для человека, его берёт `print`. `__repr__` — вид для разработчика, он нужен внутри списков и при отладке. Если `__str__` нет, используется `__repr__`.

## Равенство и hash

```python run
class Point:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    def __eq__(self, other):
        if not isinstance(other, Point):
            return NotImplemented
        return (self.x, self.y) == (other.x, other.y)

    def __hash__(self):
        return hash((self.x, self.y))

a = Point(1, 1)
b = Point(1, 1)
print(a == b, a is b)
print(len({a, b}))
```

```text output
True False
1
```

Без `__eq__` два разных объекта не равны, даже если данные совпадают. `NotImplemented` говорит: «с таким типом сравнивать не умею», и Python пробует другой способ.

Hash — число, по которому множество и словарь быстро ищут объект. Правило одно: равные объекты должны иметь равный hash. Если определить `__eq__` без `__hash__`, объект вообще нельзя положить в множество. Поля, входящие в hash, после этого не меняют.

```quiz py-q-190
У класса есть __eq__, но нет __hash__. Что будет при добавлении объекта в set?
- [x] Ошибка TypeError: объект нельзя хешировать
- [ ] Объект добавится по адресу в памяти
- [ ] Сравнение перестанет работать
> Python убирает стандартный hash, чтобы равные объекты не расходились.
```

## Длина и сложение

```python run
class Bag:
    def __init__(self, items):
        self.items = items

    def __len__(self):
        return len(self.items)

    def __add__(self, other):
        return Bag(self.items + other.items)

total = Bag(["ключ"]) + Bag(["лампа", "кабель"])
print(len(total))
```

```text output
3
```

Встроенные функции и знаки превращаются в вызовы методов: `len(x)` зовёт `__len__`, `a + b` зовёт `__add__`. Сложение лучше делать так, чтобы оно возвращало новый объект и не меняло старые.

```pairs py-q-191
Соедини запись и метод, который она вызывает.
print(point) = __str__
len(bag) = __len__
a + b = __add__
a == b = __eq__
> Свой класс поддерживает знакомые записи через специальные методы.
```

```compare python
def __eq__(self, other):
    return self.x == other.x
=== javascript typescript
equals(other) { return this.x === other.x; }
> Оператор === переопределить нельзя, пишут обычный метод.
=== java
@Override public boolean equals(Object other) {
    return other instanceof Point p && x == p.x;
}
> Вместе с equals переопределяют hashCode.
=== csharp
public override bool Equals(object? other) =>
    other is Point p && x == p.x;
> Переопределяют и GetHashCode, оператор == — отдельно.
=== c cpp
bool operator==(const Point& other) const {
    return x == other.x;
}
> Операторы перегружают; в C сравнивают функцией.
=== php
public function equals(Point $other): bool {
    return $this->x === $other->x;
}
> Перегрузки операторов нет.
=== go
func (p Point) Equal(other Point) bool {
    return p.x == other.x
}
> Структуры из сравнимых полей сравниваются через ==.
=== kotlin
override fun equals(other: Any?) =
    other is Point && x == other.x
> Оператор == вызывает equals.
=== swift
static func == (lhs: Point, rhs: Point) -> Bool {
    lhs.x == rhs.x
}
> Тип объявляют Equatable.
=== rust
impl PartialEq for Point {
    fn eq(&self, other: &Self) -> bool { self.x == other.x }
}
> Равенство задают трейтом PartialEq.
```

## Найди ошибку

```python run
class Point:
    def __init__(self, x):
        self.x = x

print(Point(3) == Point(3))
```

```text output
False
```

Без `__eq__` сравниваются сами объекты, а их два. Добавь `__eq__`, который сравнивает `x`.

```work
__repr__ пишут первым
В журнале `<Order object at 0x7f…>` не помогает никому. А `Order(id=7, total=120)` помогает сразу. Остальные методы с подчёркиваниями пишут реже, и часть из них dataclass создаёт сам. А ловкие `+` для заказов лучше не заводить.
```

## Что запомнить

- `__str__` для человека, `__repr__` для разработчика.
- Равные объекты должны давать равный hash.
- Знаки и встроенные функции вызывают специальные методы.
