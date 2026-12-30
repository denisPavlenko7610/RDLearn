# Наследование

Опишем общее поведение один раз, а в новых классах допишем только отличия.

## Архив Горизонта

Вера нашла два класса дронов, скопированных целиком. В одном ошибку расхода давно исправили, в другом она живёт до сих пор.

## Базовый класс и наследник

```python run
class Drone:
    def __init__(self, name):
        self.name = name

    def move(self):
        return f"{self.name} летит"

class Cargo(Drone):
    def move(self):
        return f"{self.name} везёт груз"

for drone in [Drone("D1"), Cargo("C2")]:
    print(drone.move())
```

```text output
D1 летит
C2 везёт груз
```

`class Cargo(Drone)` значит: `Cargo` — это разновидность `Drone`. `Drone` называют **базовым классом**, `Cargo` — наследником. Наследник получает все методы базового класса и может переопределить любой, то есть написать свой с тем же именем.

Цикл вызывает `move` и не спрашивает, какой перед ним дрон. Один вызов и разное поведение — это полиморфизм.

## Что достаётся наследнику

Всё, что наследник не переписал, он берёт у базового класса. Своё можно добавить.

```python run
class Drone:
    def __init__(self, name):
        self.name = name

    def move(self):
        return f"{self.name} летит"

    def land(self):
        return f"{self.name} сел"

class Cargo(Drone):
    def drop(self):
        return f"{self.name} сбросил груз"

c = Cargo("C2")
print(c.move())
print(c.drop())
print(c.land())
```

```text output
C2 летит
C2 сбросил груз
C2 сел
```

В классе `Cargo` только один метод, а умеет он три.

```python run crash
class Drone:
    def __init__(self, name):
        self.name = name

class Cargo(Drone):
    def drop(self):
        return "груз сброшен"

Drone("D1").drop()
```

В обратную сторону это не работает: базовый класс ничего не знает о наследниках.

```walk
c.land()
Cargo
Drone
object
---
Нужен метод `land`
> 1
Ищем в классе объекта: нет
> 2
Ищем в базовом классе: нашли
> 3
Если бы не нашли и там, последним был бы `object`, общий предок всех классов
> 4
```

```predict py-q-577
Что выведет программа?
---
class A:
    def hello(self):
        return "A"

    def show(self):
        return self.hello()

class B(A):
    def hello(self):
        return "B"

print(A().show(), B().show())
= A B
> Метод `show` общий, но `self` во втором случае — объект `B`, и `hello` ищут начиная с `B`.
```

```pairs
Соедини фразу с тем, подходит ли наследование.
грузовой дрон — это дрон = да, наследник
у дрона есть батарея = нет, батарея — атрибут
кошка — это животное = тоже да
заказ — это список товаров = нет, список лежит внутри заказа
> Проверяй словами «это» и «у него есть».
```

## super() продолжает работу родителя

```python run
class Drone:
    def __init__(self, name):
        self.name = name
        self.charge = 100

class Cargo(Drone):
    def __init__(self, name, limit):
        super().__init__(name)
        self.limit = limit

cargo = Cargo("C2", 20)
print(cargo.name, cargo.charge, cargo.limit)
print(isinstance(cargo, Drone), type(cargo) is Drone)
```

```text output
C2 100 20
True False
```

Свой `__init__` у наследника полностью заменяет родительский. `super().__init__(name)` вызывает родительский, чтобы общие атрибуты тоже появились.

`isinstance` спрашивает, подходит ли объект под класс с учётом наследования. `type(...) is` сравнивает точный класс.

Когда метода нет у объекта и его класса, Python идёт к базовым классам по очереди. Этот порядок называется MRO (порядок разрешения методов), его видно в `Cargo.__mro__`.

```quiz py-q-175
У наследника есть свой __init__ без вызова super().__init__. Что будет с атрибутами, которые создавал родитель?
- [x] Они не появятся у объекта
- [ ] Python создаст их сам
- [ ] Они появятся со значением None
> Переопределённый метод заменяет родительский, пока ты сам его не вызовешь.
```

```compare python
class Cargo(Drone):
    pass
=== javascript typescript
class Cargo extends Drone {}
> Родитель указывается после extends, вызов родителя — super(...).
=== java
class Cargo extends Drone {}
> У класса только один родитель, общие контракты описывают интерфейсами.
=== csharp
class Cargo : Drone { }
> Переопределять можно только метод, помеченный virtual или abstract.
=== c cpp
class Cargo : public Drone {};
> Для подмены метода через ссылку на родителя нужен virtual. В C наследования нет.
=== php
class Cargo extends Drone {}
> Родительский метод вызывают через parent::.
=== go
type Cargo struct {
    Drone
}
> Наследования нет: тип встраивают внутрь другого, а общее поведение задают интерфейсом.
=== kotlin
class Cargo : Drone()
> Класс можно наследовать, только если он помечен open.
=== swift
class Cargo: Drone {}
> Переопределение помечают словом override; struct не наследуются.
=== rust
impl Vehicle for Cargo {}
> Наследования типов нет: общее поведение задают трейтами.
```

## Дополнить, а не заменить

`super()` работает в любом методе, не только в конструкторе. Наследник делает своё и зовёт родителя.

```python run
class Drone:
    def report(self):
        return ["заряд: 80%"]

class Cargo(Drone):
    def report(self):
        return super().report() + ["груз: 12 кг"]

print(Cargo().report())
```

```text output
['заряд: 80%', 'груз: 12 кг']
```

```predict py-q-578
Что выведет программа?
---
class Base:
    def cost(self):
        return 10

class Rush(Base):
    def cost(self):
        return super().cost() * 2

class Night(Rush):
    def cost(self):
        return super().cost() + 5

print(Night().cost())
= 25
> 10, потом удвоили, потом прибавили 5. Каждый зовёт следующего.
```

```bug
Программа зависает и падает с `RecursionError`. Где ошибка?
---
class Cargo(Drone):
    def report(self):
        return self.report() + ["груз"]  <-
> `self.report()` — это снова он сам. Нужно `super().report()`.
```

```order
Собери наследника со своим конструктором.
1. class Scout(Drone):
2.     def __init__(self, name, zoom):
3.         super().__init__(name)
4.         self.zoom = zoom
> Сначала часть родителя, потом своя.
```

```quiz py-q-579
Что вернёт `isinstance(Cargo("C2"), Drone)`?
- [ ] Ошибку
- [x] `True`: грузовой дрон — тоже дрон
- [ ] `False`: классы разные
> Поэтому проверяют через `isinstance`, а не сравнением `type`.
```

## Общий контракт

```python run
class Enemy:
    def attack(self):
        raise NotImplementedError("опиши attack в наследнике")

class Turret(Enemy):
    def attack(self):
        return 12

class Swarm(Enemy):
    def attack(self):
        return 3 * 5

print(sum(enemy.attack() for enemy in [Turret(), Swarm()]))
```

```text output
27
```

Базовый класс здесь называет, что обязан уметь любой враг. `raise` намеренно вызывает ошибку: если наследник забудет метод, это будет видно сразу.

Python не требует общего родителя, чтобы цикл работал. Достаточно, чтобы у объекта был нужный метод. Это называют **утиной типизацией**: важно, что объект умеет, а не как называется его класс.

```fill py-q-176
Заполни вызов родительского конструктора.
---
class Cargo(Drone):
    def __init__(self, name):
        [[super().__init__(name)|Cargo.__init__(name)|self.Drone(name)]]
> super() находит следующий класс по порядку и передаёт ему тот же объект.
```

## Найди ошибку

```python run crash
class Drone:
    def __init__(self):
        self.charge = 100

class Scout(Drone):
    def __init__(self):
        self.range = 5

print(Scout().charge)
```

У объекта нет `charge`: родительский `__init__` никто не вызвал. Добавь `super().__init__()` первой строкой в `Scout.__init__`.

```work
Глубже двух уровней не ходят
В Django ты наследуешься от готовой модели или формы, и это удобно. А свою лестницу из пяти классов через год боятся трогать все. Поэтому один уровень да, а дальше части вкладывают друг в друга.
```

## Обязательный метод

`NotImplementedError` сработает только при вызове. Модуль `abc` умеет строже: класс с невыполненным обещанием **нельзя создать**.

```python run crash
from abc import ABC, abstractmethod

class Enemy(ABC):
    @abstractmethod
    def attack(self):
        """Сколько урона нанесёт враг."""

class Turret(Enemy):
    def atack(self):
        return 12

Turret()
```

В имени метода опечатка, и Python сказал об этом при создании, а не посреди боя.

```quiz py-q-580
Чем `ABC` лучше простого `raise NotImplementedError`?
- [ ] Метод можно не писать
- [x] Ошибка видна сразу, при создании объекта
- [ ] Работает быстрее
> Чем раньше ошибка, тем она дешевле.
```

```predict py-q-581
Что выведет программа?
---
from abc import ABC, abstractmethod

class Shape(ABC):
    @abstractmethod
    def area(self): ...

    def label(self):
        return f"площадь {self.area()}"

class Square(Shape):
    def __init__(self, side):
        self.side = side

    def area(self):
        return self.side ** 2

print(Square(4).label())
= площадь 16
> Базовый класс уже пользуется методом, который напишет наследник.
```

## Когда не надо

Наследование связывает классы крепко: поменяли родителя — изменились все потомки. Поэтому цепочки в три и больше уровней стараются не строить.

```quiz py-q-582
Нужен дрон, который и грузовой, и разведчик. Что лучше?
- [ ] Скопировать код
- [x] Обычный дрон с деталями: грузовым отсеком и камерой
- [ ] Класс от двух родителей сразу
> Так делают в следующем уроке. Наследовать от двух классов Python разрешает, но разбираться потом тяжело.
```

```quiz py-q-583
Два класса похожи одной общей функцией. Нужен ли общий родитель?
- [ ] Да, если функция длинная
- [x] Нет, хватит обычной функции рядом
- [ ] Да, всегда
> Наследование — про «это разновидность», а не про экономию строк.
```

## Дроны без копий

Ошибка расхода теперь живёт в одном методе. Исправишь его — исправятся все.

```python run
class Drone:
    use = 5

    def __init__(self, name):
        self.name = name
        self.charge = 100

    def fly(self, km):
        need = km * self.use
        if need > self.charge:
            return f"{self.name}: не хватит заряда"
        self.charge -= need
        return f"{self.name}: {km} км, осталось {self.charge}%"

class Cargo(Drone):
    use = 8

    def __init__(self, name, limit):
        super().__init__(name)
        self.limit = limit

    def load(self, weight):
        if weight > self.limit:
            raise ValueError(f"{self.name} поднимет только {self.limit} кг")
        self.use = Cargo.use + weight // 10

class Scout(Drone):
    use = 3

fleet = [Drone("D1"), Cargo("C2", 20), Scout("S3")]
fleet[1].load(20)
for drone in fleet:
    print(drone.fly(10))
```

```text output
D1: 10 км, осталось 50%
C2: 10 км, осталось 0%
S3: 10 км, осталось 70%
```

```quiz py-q-584
Почему грузовому не понадобился свой метод `fly`?
- [ ] Забыли написать
- [x] Отличается только расход, а это атрибут
- [ ] Он не летает
> Чем меньше переписано в наследнике, тем меньше мест для ошибки.
```

```predict py-q-585
Что выведет программа?
---
class Drone:
    use = 5

class Scout(Drone):
    pass

Drone.use = 7
print(Scout.use, Scout().use)
= 7 7
> У разведчика своего значения нет, поэтому он видит новое значение родителя.
```

## Что запомнить

- Наследник умеет всё, что умеет родитель. Наоборот — нет.
- `super().метод()` дополняет родителя, а не заменяет.
- `ABC` и `@abstractmethod` не дадут создать класс с недописанным методом.
- Наследуй, когда верно «это разновидность». Общая функция — не повод.
