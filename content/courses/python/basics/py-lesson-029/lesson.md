# Композиция

Соберём объект из деталей и научимся менять одну деталь, не трогая остальные.

## Архив Горизонта

Для каждого нового робота кто-то заводил новый класс: летающий грузовой, летающий разведчик, колёсный грузовой. Вера насчитала девять классов на три двигателя.

## Объект внутри объекта

```python run
class Battery:
    def __init__(self, charge):
        self.charge = charge

    def use(self, amount):
        self.charge -= amount

class Robot:
    def __init__(self, battery):
        self.battery = battery

    def work(self):
        self.battery.use(10)
        return self.battery.charge

print(Robot(Battery(80)).work())
```

```text output
70
```

**Композиция** — это когда объект хранит другие объекты и поручает им часть работы. Робот не является батареей, у него есть батарея. Передавать работу вложенному объекту называют **делегированием**.

Простая проверка при выборе: фраза «X — это разновидность Y» звучит правдиво — подходит наследование. Правдиво только «у X есть Y» — нужна композиция.

```quiz py-q-177
Как связаны автомобиль и двигатель?
- [x] Композицией: у автомобиля есть двигатель
- [ ] Наследованием: автомобиль — разновидность двигателя
- [ ] Наследованием: двигатель — разновидность автомобиля
> Двигатель — часть автомобиля, и его можно заменить другим.
```

## Замени деталь

```python run
class Wheels:
    def move(self):
        return "едет"

class Wings:
    def move(self):
        return "летит"

class Robot:
    def __init__(self, drive):
        self.drive = drive

    def go(self):
        return self.drive.move()

robot = Robot(Wheels())
print(robot.go())
robot.drive = Wings()
print(robot.go())
```

```text output
едет
летит
```

`Robot` не знает, колёса у него или крылья: ему нужен только метод `move`. Такую сменную деталь с поведением называют **стратегией**. Замена происходит во время работы программы, а при наследовании класс объекта выбран раз и навсегда.

Передавать деталь снаружи, а не создавать внутри класса, удобно и для проверок: вместо настоящего двигателя можно подставить учебный. Этот приём называют **внедрением зависимости**.

```compare python
robot = Robot(Wheels())
=== javascript typescript
const robot = new Robot(new Wheels());
> Подходит любой объект с методом move, как и в Python.
=== java
Robot robot = new Robot(new Wheels());
> Тип детали описывают интерфейсом, например Drive.
=== csharp
var robot = new Robot(new Wheels());
> Колёса и крылья должны реализовать общий интерфейс.
=== c cpp
Robot robot{std::make_unique<Wheels>()};
> Важно решить, кто владеет деталью. В C передают указатель на функцию.
=== php
$robot = new Robot(new Wheels());
> Тип параметра обычно задают интерфейсом.
=== go
robot := Robot{Drive: Wheels{}}
> Тип подходит под интерфейс сам, без объявления об этом.
=== kotlin
val robot = Robot(Wheels())
> Делегирование интерфейса можно записать словом by.
=== swift
let robot = Robot(drive: Wheels())
> Контракт детали описывают протоколом.
=== rust
let robot = Robot { drive: Box::new(Wheels) };
> Контракт задают трейтом, а разные типы хранят за указателем Box.
```

## Функция тоже деталь

```python run
def careful(charge):
    return charge - 5

def fast(charge):
    return charge - 15

class Robot:
    def __init__(self, style):
        self.style = style

print(Robot(careful).style(80), Robot(fast).style(80))
```

```text output
75 65
```

Если у стратегии одно действие и нет своих данных, класс не нужен: хватит функции. Её передают без скобок, как в уроке о функциях высшего порядка.

```order py-q-178
Расставь строки так, чтобы робот поехал.
1. class Wheels:
2.     def move(self):
3.         return "едет"
4. drive = Wheels()
5. print(drive.move())
> Сначала описывают класс, потом создают деталь и вызывают её метод.
```

## Найди ошибку

```python run crash
class Wings:
    def move(self):
        return "летит"

class Robot:
    def __init__(self, drive):
        self.drive = drive

print(Robot(Wings).drive.move())
```

Роботу передали класс `Wings`, а не объект. Метод вызван без объекта, и для `self` ничего нет. Напиши `Robot(Wings())`.

## Что запомнить

- «Есть» — композиция, «является» — наследование.
- Сменное поведение передают объектом или функцией.
- Переданную снаружи деталь легко заменить и проверить.
