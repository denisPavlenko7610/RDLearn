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

## Что запомнить

- Метод получает объект в `self` и держит правила рядом с данными.
- `@property` даёт чтение как у атрибута, setter проверяет значение.
- `_имя` — договорённость, а не замок.
