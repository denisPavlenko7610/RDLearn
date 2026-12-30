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

```predict py-q-632
Что выведет программа?
---
class Bay:
    def __init__(self, number):
        self.number = number

    def __repr__(self):
        return f"Bay({self.number})"

print(Bay(4))
print(f"{Bay(4)} и {[Bay(7)]}")
= Bay(4)
= Bay(4) и [Bay(7)]
> `__str__` не написан, поэтому везде сработал `__repr__`.
```

```quiz py-q-633
Если писать только один из двух, какой выбрать?
- [ ] `__str__`
- [ ] Никакой
- [x] `__repr__`: он выручит и в печати, и в списках, и при отладке
> Хороший `__repr__` похож на код, которым объект можно создать заново.
```

```pairs
Соедини действие с методом, который вызовет Python.
print(point) = __str__
[point] в отладчике = __repr__
f"{point!r}" = тоже __repr__
str(point) = __str__ снова
> Сам ты эти методы не вызываешь: пишешь обычный код, а Python находит нужный.
```

## Что Python вызывает за тебя

```walk
len(bag)
a + b
bag[0]
"ключ" in bag
if bag:
---
`bag.__len__()`
> 1
`a.__add__(b)`
> 2
`bag.__getitem__(0)`
> 3
`bag.__contains__("ключ")`
> 4
`bag.__bool__()`, а если его нет, `bag.__len__()` не ноль
> 5
```

```python run
class Bag:
    def __init__(self, *items):
        self.items = list(items)

    def __len__(self):
        return len(self.items)

    def __getitem__(self, place):
        return self.items[place]

    def __contains__(self, item):
        return item in self.items

bag = Bag("ключ", "лампа")
print(len(bag), bag[0], bag[-1])
print("лампа" in bag, "нож" in bag)
print("есть вещи" if bag else "пусто")
for item in bag:
    print(item)
```

```text output
2 ключ лампа
True False
есть вещи
ключ
лампа
```

Цикл заработал даже без `__iter__`: Python перебирает номера через `__getitem__`, пока не получит `IndexError`.

```predict py-q-634
Что выведет программа?
---
class Bag:
    def __init__(self, items):
        self.items = items

    def __len__(self):
        return len(self.items)

print(bool(Bag([])), bool(Bag([0])))
= False True
> Длина ноль — «нет», иначе «да». Во второй сумке один предмет, пусть и ноль.
```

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

```python run crash
class Point:
    def __init__(self, x):
        self.x = x

    def __eq__(self, other):
        return self.x == other.x

print({Point(1)})
```

Написали `__eq__` без `__hash__` — и объект перестал помещаться в множество.

```predict py-q-635
Что выведет программа?
---
class Point:
    def __init__(self, x):
        self.x = x

    def __eq__(self, other):
        return isinstance(other, Point) and self.x == other.x

print(Point(1) == Point(1), Point(1) == 1, Point(1) in [Point(3), Point(1)])
= True False True
> `in` для списка сравнивает через `==`, поэтому тоже заработал.
```

```bug
Маяк пропал из множества, хотя его никто не удалял. Какая строка виновата?
---
places = {point}
point.x = 7  <-
print(point in places)
> Хеш зависит от `x`. Поле изменили, и множество ищет объект не на той полке. Поля из хеша не меняют.
```

```quiz py-q-636
Чем этот класс проще заменить?
- [ ] Обычным списком
- [ ] Ничем
- [x] `@dataclass(frozen=True)`: он сам напишет `__eq__`, `__hash__` и `__repr__`
> Понимать, что он пишет, полезно. Писать это каждый раз руками — нет.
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

## Сравнить больше и меньше

Для сортировки объектам нужен `__lt__` — «меньше чем». Остальные сравнения допишет `total_ordering`.

```python run
from functools import total_ordering

@total_ordering
class Version:
    def __init__(self, text):
        self.text = text
        self.parts = [int(p) for p in text.split(".")]

    def __eq__(self, other):
        return self.parts == other.parts

    def __lt__(self, other):
        return self.parts < other.parts

    def __repr__(self):
        return self.text

versions = [Version("1.10"), Version("1.9"), Version("2.0")]
print(sorted(versions), max(versions))
print(Version("1.9") >= Version("1.10"))
print("1.9" < "1.10")
```

```text output
[1.9, 1.10, 2.0] 2.0
False
False
```

Обычные строки сравниваются по буквам, и там 1.9 «больше» 1.10. Наш класс сравнивает числа.

```python run crash
class Card:
    def __init__(self, number):
        self.number = number

print(sorted([Card(2), Card(1)]))
```

```quiz py-q-637
Нужно один раз отсортировать карточки по номеру. Что проще?
- [ ] Переписать всё на списки
- [x] `sorted(cards, key=lambda c: c.number)`
- [ ] Написать `__lt__`
> `__lt__` нужен, если у объектов есть один очевидный порядок. Иначе хватит `key`.
```

## Сложение с разными типами

`a + b` спрашивает сначала левого. Если он не умеет, спрашивают правого через `__radd__`.

```python run
class Money:
    def __init__(self, cents):
        self.cents = cents

    def __add__(self, other):
        if isinstance(other, Money):
            return Money(self.cents + other.cents)
        if other == 0:
            return self
        return NotImplemented

    __radd__ = __add__

    def __repr__(self):
        return f"{self.cents / 100:.2f}"

print(Money(450) + Money(300))
print(sum([Money(450), Money(300), Money(25)]))
```

```text output
7.50
7.75
```

`sum` начинает с нуля: сначала считает `0 + Money(450)`. Ноль складывать с деньгами не умеет, и Python спросил `__radd__`.

```predict py-q-638
Что выведет программа?
---
class Vector:
    def __init__(self, x, y):
        self.x, self.y = x, y

    def __mul__(self, k):
        return Vector(self.x * k, self.y * k)

    def __neg__(self):
        return Vector(-self.x, -self.y)

    def __repr__(self):
        return f"<{self.x}, {self.y}>"

v = Vector(2, 3)
print(v * 2, -v)
= <4, 6> <-2, -3>
> `*` вызвал `__mul__`, минус перед именем — `__neg__`.
```

```python run crash
class Vector:
    def __init__(self, x):
        self.x = x

    def __mul__(self, k):
        return Vector(self.x * k)

2 * Vector(3)
```

Слева число, а оно о векторах не знает. Помог бы `__rmul__`.

```quiz py-q-639
Стоит ли делать `robot + 10`, чтобы добавить заряд?
- [ ] Да, это коротко
- [ ] Да, если есть комментарий
- [x] Нет, понятнее `robot.recharge(10)`
> Знаки хороши там, где смысл очевиден: деньги, векторы, даты, наборы.
```

```fill py-q-640
Объект должен вести себя как функция. Какой метод дописать?
---
class Doubler:
    def [[__call__|__init__|__len__]](self, x):
        return x * 2
print(Doubler()(21))
> `obj(...)` вызывает `obj.__call__(...)`.
```

## Карта без двойников

Координаты Веры теперь узнают друг друга, складываются и печатаются.

```python run
class Point:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    def __repr__(self):
        return f"Point({self.x}, {self.y})"

    def __eq__(self, other):
        if not isinstance(other, Point):
            return NotImplemented
        return (self.x, self.y) == (other.x, other.y)

    def __hash__(self):
        return hash((self.x, self.y))

    def __sub__(self, other):
        return Point(self.x - other.x, self.y - other.y)

    def __abs__(self):
        return (self.x ** 2 + self.y ** 2) ** 0.5

beacons = {Point(2, 5), Point(2, 5), Point(5, 9)}
print("маяков:", len(beacons))

names = {Point(2, 5): "северный", Point(5, 9): "портовый"}
print(names[Point(2, 5)])

print("между ними:", abs(Point(5, 9) - Point(2, 5)))
```

```text output
маяков: 2
северный
между ними: 5.0
```

```order
Расставь действия по порядку: как множество ищет объект.
1. Посчитать hash объекта
2. Пойти на полку с этим числом
3. Сравнить через == с теми, кто там лежит
4. Ответить, найден или нет
> Поэтому нужны оба метода: hash выбирает полку, `==` подтверждает.
```

## Что запомнить

- Начинай с `__repr__`: он помогает всюду.
- `__len__`, `__getitem__`, `__contains__` делают класс похожим на список.
- `__eq__` и `__hash__` пишут парой, поля из них не меняют.
- `__lt__` с `total_ordering` даёт порядок, для разовой сортировки хватит `key`.
- `NotImplemented` передаёт слово другому объекту, `__radd__` отвечает справа.
- Готовое почти всё умеет `@dataclass`.
