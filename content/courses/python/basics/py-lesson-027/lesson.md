# Методы и свойства

Научим объект действовать и не пускать внутрь значения, которых не бывает.

## Архив Горизонта

Ремонтный стенд показал здоровье робота минус сорок. Кто-то вычел урон прямо из поля, и никто не проверил результат.

## Метод — функция внутри класса

```python run
class Robot:
    def __init__(self, health):
        self.health = health

    def damage(self, amount):
        self.health = max(0, self.health - amount)

robot = Robot(50)
robot.damage(70)
print(robot.health)
```

```text output
0
```

**Метод** — это функция, объявленная в классе. Вызов `robot.damage(70)` Python понимает как `Robot.damage(robot, 70)`: объект слева от точки попадает в `self`. Поэтому правило «здоровье не ниже нуля» живёт в одном месте, а не в каждой строке, где наносят урон.

## Методы вместе

Методы вызывают друг друга через `self`. Одни меняют объект, другие только отвечают на вопрос.

```python run
class Robot:
    def __init__(self, name):
        self.name = name
        self.health = 100

    def is_broken(self):
        return self.health == 0

    def damage(self, amount):
        self.health = max(0, self.health - amount)
        if self.is_broken():
            print(self.name, "остановлен")

robot = Robot("A7")
robot.damage(60)
print(robot.is_broken())
robot.damage(60)
```

```text output
False
A7 остановлен
```

```python run crash
class Robot:
    def is_broken(self):
        return False

    def check(self):
        return is_broken()

Robot().check()
```

Внутри метода соседний метод не виден сам по себе: нужен `self.is_broken()`.

```predict py-q-570
Что выведет программа?
---
class Robot:
    def __init__(self):
        self.health = 100

    def damage(self, amount):
        self.health -= amount

a = Robot()
b = Robot()
a.damage(30)
print(a.health, b.health)
= 70 100
> `self` в вызове `a.damage` — это `a`. Второй робот цел.
```

```walk
robot.damage(70)
Robot.damage(robot, 70)
self.health = max(0, self.health - 70)
---
Так пишем мы
> 1
Так это понимает Python: объект слева от точки стал `self`
> 2
Метод меняет атрибут этого робота
> 3
```

```quiz py-q-571
Метод ничего не читает и не меняет в объекте. Что это значит?
- [x] Скорее всего, это обычная функция, и классу она не нужна
- [ ] Это лучший метод
- [ ] Python выдаст ошибку
> Посмотри, есть ли внутри `self`. Если нет — подумай, что он тут делает.
```

Методы, которые возвращают `self`, можно вызывать цепочкой.

```python run
class Route:
    def __init__(self):
        self.points = []

    def add(self, point):
        self.points.append(point)
        return self

print(Route().add("склад").add("док").points)
```

```text output
['склад', 'док']
```

## Свойство проверяет присваивание

```python run
class Robot:
    def __init__(self, health):
        self.health = health

    @property
    def health(self):
        return self._health

    @health.setter
    def health(self, value):
        self._health = min(100, max(0, value))

    @property
    def status(self):
        return "цел" if self.health == 100 else "нужен ремонт"

robot = Robot(150)
print(robot.health, robot.status)
robot.health -= 130
print(robot.health, robot.status)
```

```text output
100 цел
0 нужен ремонт
```

Свойство выглядит как атрибут, а работает как метод. Строка с `@` над функцией называется **декоратором**: она берёт функцию и меняет то, как к ней обращаются. `@property` вызывается при чтении `robot.health`, а `@health.setter` — при присваивании, даже из `__init__`.

Само значение лежит в `_health`. Подчёркивание в начале — договорённость «это внутреннее, не трогай снаружи». Python не запрещает доступ: инкапсуляция, то есть сокрытие устройства объекта, здесь держится на договорённости.

`status` нигде не хранится, а вычисляется при каждом чтении. Поэтому он не может разойтись со здоровьем.

```quiz py-q-173
У класса есть свойство total без setter. Что сделает присваивание obj.total = 5?
- [x] Вызовет ошибку AttributeError
- [ ] Молча заменит свойство числом
- [ ] Изменит данные, из которых считается total
> Без setter свойство доступно только для чтения.
```

```compare python
@property
def status(self):
    return self.text
=== javascript typescript
get status() {
  return this.text;
}
> Геттер и сеттер объявляют словами get и set.
=== java
String getStatus() {
    return text;
}
> Свойств нет: пишут пару обычных методов getX и setX.
=== csharp
public string Status => text;
> Свойства — часть языка: у них есть свои get и set.
=== c cpp
const std::string& status() const {
    return text;
}
> Свойств нет: вызывают метод со скобками. В C это обычная функция.
=== php
public function status(): string {
    return $this->text;
}
> Обычно пишут метод; закрыть поле можно словом private.
=== go
func (r Robot) Status() string {
    return r.text
}
> Приватность задаётся регистром первой буквы имени.
=== kotlin
val status: String
    get() = text
> Свойство объявляют как поле со своим get.
=== swift
var status: String {
    text
}
> Вычисляемое свойство пишут блоком после типа.
=== rust
fn status(&self) -> &str {
    &self.text
}
> Свойств нет: метод вызывают со скобками.
```

```walk
robot = Robot(150)
robot.health = 150
self._health = min(100, max(0, 150))
print(robot.health)
return self._health
---
Конструктор пишет `self.health = health`
> 1
Для свойства это вызов setter
> 2
Setter урезал значение и сохранил в `_health`
> 3
Чтение без скобок вызвало метод под `@property`
> 4-5
```

```predict py-q-572
Что выведет программа?
---
class Rect:
    def __init__(self, w, h):
        self.w = w
        self.h = h

    @property
    def area(self):
        return self.w * self.h

r = Rect(2, 3)
r.w = 10
print(r.area)
= 30
> Площадь считается заново при каждом чтении, поэтому всегда верна.
```

```python run crash
class Rect:
    def __init__(self, w):
        self.w = w

    @property
    def area(self):
        return self.w ** 2

print(Rect(3).area())
```

Свойство читают без скобок. `area` уже дало число 9, а число вызвать нельзя.

```quiz py-q-573
Когда превращать атрибут в свойство?
- [x] Когда понадобилась проверка или значение вычисляется
- [ ] Сразу для каждого атрибута
- [ ] Никогда
> В Python начинают с простого `self.health`. Если правило появится потом, `@property` добавят, и весь код снаружи останется прежним.
```

```fill py-q-574
Свойство должно возвращать полное имя. Что вставить над методом?
---
class Person:
    [[@property|@staticmethod|@classmethod]]
    def full_name(self):
        return f"{self.first} {self.last}"
> Тогда `person.full_name` читается как обычный атрибут.
```

## Метод класса и статический метод

```python run
class Robot:
    def __init__(self, name):
        self.name = name

    @classmethod
    def from_tag(cls, tag):
        return cls(tag.strip().upper())

    @staticmethod
    def is_valid(tag):
        return tag.strip() != ""

print(Robot.is_valid("  "))
print(Robot.from_tag(" a7 ").name)
```

```text output
False
A7
```

Обычный метод получает объект в `self`. Метод класса получает сам класс в `cls`: им удобно сделать ещё один способ создания объекта. Статический метод не получает ничего из этого: это обычная функция, которую положили в класс по смыслу.

```pairs py-q-174
Соедини вид метода с его задачей.
обычный метод = изменить здоровье этого робота
метод класса = создать робота из строки с биркой
статический метод = проверить строку без объекта
свойство = прочитать вычисленный статус без скобок
> Выбор зависит от того, что нужно внутри: объект, класс или только аргументы.
```

## Найди ошибку

```python run crash
class Robot:
    @property
    def health(self):
        return self.health

print(Robot().health)
```

Свойство читает само себя, вызовы идут по кругу, пока Python не остановит их ошибкой `RecursionError`. Храни значение под другим именем, например `self._health`.

```work
Геттеры не пишут
Люди, пришедшие из Java, делают `get_name()` и `set_name()`. В Python начинают с простого поля, а когда понадобилась проверка, превращают его в `@property`. Код, который им пользуется, при этом не меняется.
```

## Запрет вместо исправления

Setter может не подправить значение, а отказаться от него. Так ошибка найдётся там, где её сделали.

```python run crash
class Tank:
    def __init__(self, level):
        self.level = level

    @property
    def level(self):
        return self._level

    @level.setter
    def level(self, value):
        if not 0 <= value <= 100:
            raise ValueError(f"уровень {value}, а должен быть от 0 до 100")
        self._level = value

tank = Tank(40)
tank.level = 140
```

```pairs
Соедини ситуацию с решением.
урон больше здоровья = тихо остановиться на нуле
уровень воды 140% от датчика = ошибка, датчик врёт
пустое имя при создании = ошибка, без имени робота не найти
громкость 11 из 10 = тихо поставить 10
> Подправляй, когда такое значение естественно. Отказывай, когда оно означает поломку.
```

## Стенд, который не врёт

```python run
class Robot:
    MAX = 100

    def __init__(self, name, health=MAX):
        self.name = name
        self.health = health
        self.journal = []

    @property
    def health(self):
        return self._health

    @health.setter
    def health(self, value):
        self._health = min(self.MAX, max(0, value))

    @property
    def bar(self):
        filled = self.health // 10
        return "#" * filled + "." * (10 - filled)

    def damage(self, amount):
        if amount < 0:
            raise ValueError("урон не бывает отрицательным")
        self.health -= amount
        self.journal.append(f"-{amount}")

    def repair(self, amount):
        self.health += amount
        self.journal.append(f"+{amount}")

robot = Robot("A7")
robot.damage(70)
print(robot.bar, robot.health)
robot.damage(70)
print(robot.bar, robot.health)
robot.repair(45)
print(robot.bar, robot.health, robot.journal)
```

```text output
###....... 30
.......... 0
####...... 45 ['-70', '-70', '+45']
```

```quiz py-q-575
Почему минус сорок теперь невозможен?
- [ ] Метод `damage` проверяет здоровье
- [ ] Атрибут `_health` защищён языком
- [x] Любая запись в `health` идёт через setter
> Даже прямое `robot.health = -40` превратится в ноль.
```

```quiz py-q-576
Зачем проверять, что урон не отрицательный, если здоровье и так ограничено?
- [ ] Так требует `property`
- [x] `damage(-30)` тихо вылечил бы робота
- [ ] Незачем
> Границы здоровья соблюдены, а смысл действия нарушен.
```

## Что запомнить

- Метод вызывает соседний метод через `self.`.
- Свойство читают без скобок. Начинай с простого атрибута, свойство добавишь, когда появится правило.
- Естественный перебор подправляй, поломку отвергай через `raise`.
