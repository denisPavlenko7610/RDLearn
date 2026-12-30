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

## Девять классов или шесть деталей

Три способа двигаться и три вида работы. Наследованием вышло бы девять классов, а с деталями — шесть, и любые сочетания.

```diagram
Робот | drive | tool

Ход | колёса, крылья, гусеницы
Работа | груз, камера, ремонт

---
Робот -> Ход: хранит одну деталь
Робот -> Работа: хранит одну деталь
> Новый вид хода добавит один класс, а не три.
```

```quiz py-q-586
Добавился четвёртый вид хода. Сколько новых классов нужно с деталями?
- [x] Один
- [ ] Три
- [ ] Четыре
> При наследовании понадобилось бы по классу на каждый вид работы.
```

```predict py-q-587
Что выведет программа?
---
class Engine:
    def start(self):
        return "гудит"

class Car:
    def __init__(self):
        self.engine = Engine()

    def start(self):
        return "машина: " + self.engine.start()

print(Car().start())
= машина: гудит
> Машина передала работу двигателю и добавила своё.
```

```pairs
Соедини пару с тем, как её описать.
робот и батарея = робот хранит батарею
грузовой дрон и дрон = наследование
заказ и товары = заказ хранит список
журнал и запись в журнале = журнал хранит записи
> Там, где звучит «хранит», «состоит», «пользуется», — композиция.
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

```python run
class LoudDrive:
    def __init__(self, inner):
        self.inner = inner

    def move(self):
        return self.inner.move().upper() + "!"

class Wheels:
    def move(self):
        return "едет"

print(Wheels().move())
print(LoudDrive(Wheels()).move())
```

```text output
едет
ЕДЕТ!
```

Деталь может обернуть другую деталь и добавить своё. Робот разницы не заметит: у обеих есть `move`.

```python run crash
class Robot:
    def __init__(self, drive):
        self.drive = drive

    def go(self):
        return self.drive.move()

class Rails:
    def ride(self):
        return "катится"

Robot(Rails()).go()
```

Детали обязаны говорить на одном языке: метод должен называться одинаково у всех.

```quiz py-q-588
Зачем передавать деталь в конструктор, а не создавать её внутри?
- [x] Робот сможет работать с любой деталью, и в тестах тоже
- [ ] Так меньше памяти
- [ ] Иначе Python не разрешит
> Внутри `Robot` не упоминаются ни колёса, ни крылья.
```

```bug
Проверить этого робота без настоящей отправки нельзя. Какая строка мешает?
---
class Robot:
    def __init__(self):
        self.radio = RealRadio()  <-
    def report(self):
        self.radio.send("готов")
> Передай радио параметром. В проверке можно будет дать вместо него список или заглушку.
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

```work
Подменить и проверить
Программе передали отправителя писем снаружи. В работе это почтовый сервис, в тесте список в памяти. Ни одной хитрости, а проверить можно всё. Ради этого части и вкладывают, а не ради красоты.
```

## Заглушка вместо детали

Вместо настоящей детали можно подставить учебную, которая просто запоминает вызовы. Так проверяют код, который пишет письма или двигает руки робота.

```python run
class FakeRadio:
    def __init__(self):
        self.sent = []

    def send(self, text):
        self.sent.append(text)

class Robot:
    def __init__(self, name, radio):
        self.name = name
        self.radio = radio

    def finish(self):
        self.radio.send(f"{self.name}: готово")

radio = FakeRadio()
Robot("A7", radio).finish()
print(radio.sent)
```

```text output
['A7: готово']
```

```quiz py-q-589
Что здесь проверили?
- [ ] Радио работает
- [ ] Ничего
- [x] Робот отправляет верное сообщение, и ничего настоящего не ушло
> Настоящее радио проверят отдельно.
```

```predict py-q-590
Что выведет программа?
---
class Pack:
    def __init__(self, items):
        self.items = items

    def __len__(self):
        return len(self.items)

print(len(Pack(["ключ", "карта"])))
= 2
> Метод `__len__` учит `len` работать с нашим классом. Внутри работу делает обычный список.
```

## Наследовать список?

Хочется сделать инвентарь наследником списка: `class Bag(list)`. Но тогда наружу торчат все методы списка, и правило «не больше трёх» легко обойти.

```python run
class Bag:
    def __init__(self, limit):
        self.limit = limit
        self._items = []

    def put(self, item):
        if len(self._items) >= self.limit:
            return False
        self._items.append(item)
        return True

    def names(self):
        return list(self._items)

bag = Bag(2)
print([bag.put(x) for x in ["ключ", "карта", "лампа"]])
print(bag.names())
```

```text output
[True, True, False]
['ключ', 'карта']
```

```quiz py-q-591
Почему `names` возвращает `list(self._items)`, а не сам список?
- [ ] Для скорости
- [x] Чтобы снаружи не смогли добавить вещь в обход `put`
- [ ] Чтобы он стал кортежем
> Отдали копию — хозяин данных остался один.
```

## Мастерская Веры

Собираем любых роботов из шести деталей.

```python run
class Wheels:
    def move(self): return "едет"

class Wings:
    def move(self): return "летит"

class Cargo:
    def do(self): return "везёт груз"

class Camera:
    def do(self): return "снимает берег"

class Robot:
    def __init__(self, name, drive, tool):
        self.name = name
        self.drive = drive
        self.tool = tool

    def work(self):
        return f"{self.name} {self.drive.move()} и {self.tool.do()}"

fleet = [
    Robot("A7", Wheels(), Cargo()),
    Robot("B2", Wings(), Camera()),
    Robot("C3", Wings(), Cargo()),
]
for robot in fleet:
    print(robot.work())

fleet[0].drive = Wings()
print("после ремонта:", fleet[0].work())
```

```text output
A7 едет и везёт груз
B2 летит и снимает берег
C3 летит и везёт груз
после ремонта: A7 летит и везёт груз
```

```quiz py-q-592
В какой момент выбирается ход робота?
- [ ] При запуске Python, навсегда
- [ ] При объявлении класса
- [x] При создании, и его можно сменить позже
> Объект не может сменить класс, а деталь — легко.
```

```order
Добавь роботам гусеницы. Собери код.
1. class Tracks:
2.     def move(self):
3.         return "ползёт"
4. robot = Robot("D4", Tracks(), Camera())
5. print(robot.work())
> Ни один старый класс менять не пришлось.
```

## Что запомнить

- Детали с одинаковым методом взаимозаменяемы.
- Передавай деталь в конструктор: для проверки её заменит заглушка.
- Не наследуй от `list` и `dict` ради хранения: положи их внутрь.
- Отдавай наружу копию, если у данных есть правила.
