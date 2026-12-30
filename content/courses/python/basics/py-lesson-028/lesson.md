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

## Что запомнить

- Наследник — разновидность базового класса и может переопределять методы.
- Свой `__init__` обычно начинается с `super().__init__(...)`.
- Для общего цикла важны методы объекта, а не общий родитель.
