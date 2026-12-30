# Классы и экземпляры

Соберём свой тип данных, в котором имя и заряд робота лежат вместе и не путаются с соседними.

## Архив Горизонта

У Веры в старом скрипте три списка: имена, заряды и отсеки. Один элемент удалили только из двух, и все роботы поменялись батареями.

## Один шаблон, много роботов

```python run
class Robot:
    def __init__(self, name, charge):
        self.name = name
        self.charge = charge

a7 = Robot("A7", 80)
b2 = Robot("B2", 35)
a7.charge -= 10
print(a7.name, a7.charge)
print(b2.name, b2.charge)
```

```text output
A7 70
B2 35
```

**Класс** — это описание нового типа: какие данные есть у объекта и что он умеет. Экземпляр, или объект, — конкретное значение этого типа. `Robot` здесь класс, `a7` и `b2` — два экземпляра.

`__init__` Python вызывает сам сразу после создания объекта, чтобы заполнить его начальными данными. `self` — это тот самый новый объект. Запись `self.name = name` кладёт значение внутрь него. Такие значения называют **атрибутами**. Имя `self` не ключевое слово, но так принято, и менять его не стоит.

```quiz py-q-171
Зачем в __init__ писать self.name = name, а не просто name = name?
- [x] Чтобы значение осталось внутри объекта после выхода из метода
- [ ] Чтобы Python проверил тип значения
- [ ] Чтобы имя нельзя было изменить
> Обычная переменная живёт только внутри метода, атрибут объекта остаётся вместе с объектом.
```

```compare python
class Robot:
    def __init__(self, name):
        self.name = name
=== javascript typescript
class Robot {
  constructor(name) { this.name = name; }
}
> Вместо __init__ — constructor, а this не пишут среди параметров.
=== java
class Robot {
    final String name;
    Robot(String name) { this.name = name; }
}
> Поля объявляют заранее, конструктор называется как класс.
=== csharp
class Robot(string name) {
    public string Name { get; } = name;
}
> Состав класса известен при компиляции: новое поле объекту на ходу не добавить.
=== c cpp
struct Robot {
    std::string name;
};
> Поля объявляют в типе. В C нет методов: есть только struct и отдельные функции.
=== php
class Robot {
    public function __construct(public string $name) {}
}
> Конструктор называется __construct, объект внутри доступен как $this.
=== go
type Robot struct {
    Name string
}
> Классов нет: есть struct и методы с получателем.
=== kotlin
class Robot(val name: String)
> Конструктор и поле записываются в заголовке класса.
=== swift
struct Robot {
    var name: String
}
> У struct конструктор появляется сам, а присваивание копирует значение.
=== rust
struct Robot {
    name: String,
}
> Данные лежат в struct, методы пишут отдельно в блоке impl.
```

## Разбери по шагам

```walk
class Robot:
    def __init__(self, name):
        self.name = name

a7 = Robot("A7")
b2 = Robot("B2")
print(a7.name)
---
Класс описан, роботов ещё нет
> 1-3
Создан пустой объект, он стал `self`, а "A7" стало `name`
> 5, 2
Внутрь объекта положили имя. Готовый объект получил имя `a7`
> 3, 5
То же самое для второго. У него свой `name`
> 6, 2-3
Прочитали имя первого
> 7
```

```pairs
Соедини слово с тем, что им называют.
класс = Robot
экземпляр = a7
атрибут = a7.name
создание объекта = Robot("A7")
> Классы пишут с большой буквы, объекты — с маленькой.
```

```predict py-q-564
Что выведет программа?
---
class Robot:
    def __init__(self, name):
        self.name = name

a = Robot("A7")
b = a
b.name = "Z9"
print(a.name)
= Z9
> Второй робот не создавался. `a` и `b` — два имени одного объекта, как было со списками.
```

```python run crash
class Robot:
    def __init__(self, name):
        self.name = name

robot = Robot()
```

Конструктору нужно имя. Python считает только недостающие аргументы, `self` он передаёт сам.

```python run crash
class Robot:
    def __init__(self, name):
        self.name = name

print(Robot("A7").charge)
```

Атрибута `charge` никто не создавал. Все атрибуты заводи в `__init__`, даже если они пока пустые: тогда видно, из чего состоит объект.

```order
Собери класс карточки и создай одну.
1. class Card:
2.     def __init__(self, title):
3.         self.title = title
4. card = Card("Маяки")
5. print(card.title)
> Описание, конструктор, атрибут, объект, чтение.
```

## Обычные значения и списки объектов

Параметры конструктора — обычные параметры: им можно дать значения по умолчанию. А готовые объекты — складывать в список и сортировать.

```python run
class Robot:
    def __init__(self, name, charge=100):
        self.name = name
        self.charge = charge

robots = [Robot("A7", 80), Robot("B2", 15), Robot("C3")]

for robot in sorted(robots, key=lambda r: r.charge):
    print(robot.name, robot.charge)

print([r.name for r in robots if r.charge < 50])
```

```text output
B2 15
A7 80
C3 100
['B2']
```

```quiz py-q-565
Чем это лучше трёх отдельных списков?
- [x] Имя и заряд одного робота не разойдутся: они в одном объекте
- [ ] Работает быстрее
- [ ] Занимает меньше строк
> Удалили робота из списка — ушли сразу все его данные.
```

```fill py-q-566
Найди робота с самым большим зарядом.
---
best = max(robots, key=lambda r: [[r.charge|r|charge]])
print(best.name)
> `max` вернёт весь объект, а сравнит по заряду.
```

## Общее и личное

```python run
class Robot:
    station = "Горизонт"

    def __init__(self, name):
        self.name = name

a7 = Robot("A7")
b2 = Robot("B2")
a7.station = "Архив"
print(a7.station, b2.station, Robot.station)
```

```text output
Архив Горизонт Горизонт
```

Переменная, записанная прямо в теле класса, — атрибут класса. Он один на всех. Чтение `b2.station` не находит такого атрибута у объекта и берёт его у класса. Присваивание `a7.station = ...` создаёт личный атрибут у `a7` и класс не трогает.

С изменяемыми значениями это коварно. Если в теле класса написать `parts = []`, а потом вызвать `a7.parts.append(...)`, присваивания не будет: деталь попадёт в общий список и появится у всех. Личный список создают в `__init__`.

```predict py-q-172
Что напечатает код?
---
class Box:
    items = []

first = Box()
second = Box()
first.items.append("болт")
print(len(second.items))
= 1
> Список один на класс: append изменил его, а не создал новый у first.
```

## Найди ошибку

```python run crash
class Robot:
    def __init__(name):
        self.name = name

Robot("A7")
```

Python передаёт новый объект первым аргументом. Здесь для него нет места: параметр `name` получил объект, а строка `"A7"` оказалась лишней. Добавь `self` первым параметром.

```work
Класс нужен не всегда
Если у класса один метод и `__init__`, это функция в костюме. Класс заводят, когда данные и действия ходят вместе и живут долго. В скриптах на сто строк обычно хватает функций и одного dataclass.
```

## Объект внутри программы

Объекты передают в функции целиком. Функция получит тот же объект и сможет его изменить.

```python run
class Robot:
    def __init__(self, name, charge):
        self.name = name
        self.charge = charge

def recharge(robot):
    robot.charge = 100

a7 = Robot("A7", 12)
recharge(a7)
print(a7.charge)
print(type(a7).__name__)
print(vars(a7))
```

```text output
100
Robot
{'name': 'A7', 'charge': 100}
```

Если напечатать сам объект, увидишь что-то вроде `<Robot object at 0x7f…>`: имя класса и адрес. `vars` показывает атрибуты словарём, это удобно при поиске ошибок. Красивую печать настроим через несколько уроков.

```quiz py-q-567
Что выбрать: словарь или класс?
- [ ] Всегда класс
- [x] Класс, если у данных постоянный набор полей и есть действия
- [ ] Всегда словарь
> Словарь хорош для данных, у которых ключи заранее неизвестны.
```

```predict py-q-568
Что выведет программа?
---
class Counter:
    total = 0

    def __init__(self):
        Counter.total += 1

Counter()
Counter()
print(Counter.total)
= 2
> К атрибуту класса обратились через имя класса, поэтому изменился именно он, общий.
```

```bug
У всех ящиков общее содержимое. Какая строка виновата?
---
class Box:
    items = []  <-
    def put(self, item):
        self.items.append(item)
> Список создан один раз, вместе с классом. Ему место в `__init__`: `self.items = []`.
```

## Списки Веры

Три списка становятся одним. Удалить робота теперь можно только целиком.

```python run
class Robot:
    def __init__(self, name, charge, bay):
        self.name = name
        self.charge = charge
        self.bay = bay

names = ["A7", "B2", "C3"]
charges = [80, 15, 55]
bays = [4, 1, 7]

robots = [Robot(n, c, b) for n, c, b in zip(names, charges, bays, strict=True)]
robots = [r for r in robots if r.name != "B2"]

for r in robots:
    print(f"{r.name}: заряд {r.charge}, отсек {r.bay}")
```

```text output
A7: заряд 80, отсек 4
C3: заряд 55, отсек 7
```

```quiz py-q-569
Зачем здесь `strict=True`?
- [ ] Чтобы имена не повторялись
- [ ] Для скорости
- [x] Если списки уже разошлись по длине, программа скажет об этом сразу
> Иначе последний робот пропал бы молча.
```

## Что запомнить

- Все атрибуты создавай в `__init__`, тогда устройство объекта видно в одном месте.
- `b = a` не создаёт второй объект.
- `vars(obj)` показывает атрибуты.
- Список объектов сортируют и отбирают через `key=lambda r: r.charge`.
