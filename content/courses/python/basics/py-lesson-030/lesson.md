# Dataclasses

Опишем класс для данных в несколько строк и получим сравнение и читаемый вывод даром.

## Архив Горизонта

Вера печатает карточку детали, чтобы сверить склад, а видит только адрес объекта в памяти. Два одинаковых болта программа считает разными.

## Поля вместо конструктора

```python run
from dataclasses import dataclass

@dataclass
class Part:
    name: str
    count: int = 1

first = Part("болт")
second = Part("болт", 1)
print(first)
print(first == second, first is second)
```

```text output
Part(name='болт', count=1)
True False
```

Декоратор `@dataclass` читает список полей и сам пишет `__init__`, текстовое представление `__repr__` и сравнение `__eq__`. Методы с двумя подчёркиваниями по краям Python вызывает сам в особых случаях. Поле с `=` получает значение по умолчанию, такие поля идут после обязательных.

`==` сравнивает содержимое полей, `is` спрашивает, один ли это объект. У обычного класса без `__eq__` оператор `==` тоже сравнивает объекты, а не поля.

Запись `name: str` называется **аннотацией типа**. Она подсказывает людям и редактору, но во время работы Python тип не проверяет.

```predict py-q-179
Что напечатает код?
---
from dataclasses import dataclass

@dataclass
class Part:
    count: int

print(Part("семь").count)
= семь
> Аннотация int не превращает и не проверяет значение.
```

```compare python
@dataclass
class Part:
    name: str
    count: int = 1
=== javascript typescript
const part = { name: "болт", count: 1 };
> Для данных обычно берут объект; сравнение полей пишут самим. В TypeScript форму описывают interface.
=== java
record Part(String name, int count) {}
> record даёт конструктор, equals и toString; поля не меняются.
=== csharp
record Part(string Name, int Count = 1);
> record сравнивается по значениям, копию с изменением делают через with.
=== c cpp
struct Part {
    std::string name;
    int count = 1;
};
> Сравнение в C++20 добавляют через operator== = default; в C сравнивают поля вручную.
=== php
final class Part {
    public function __construct(
        public string $name, public int $count = 1) {}
}
> Оператор == сравнивает свойства объектов одного класса.
=== go
type Part struct {
    Name  string
    Count int
}
> Структуры из сравнимых полей можно сравнивать через ==.
=== kotlin
data class Part(val name: String, val count: Int = 1)
> data class создаёт equals, toString и copy.
=== swift
struct Part: Equatable {
    var name: String
    var count = 1
}
> Сравнение появляется после пометки Equatable.
=== rust
#[derive(Debug, PartialEq)]
struct Part {
    name: String,
    count: u32,
}
> Вывод и сравнение подключают через derive.
```

```predict py-q-593
Что выведет программа?
---
from dataclasses import dataclass

@dataclass
class Point:
    x: int
    y: int = 0

p = Point(3)
p.x += 1
print(p)
print(Point(y=2, x=1))
= Point(x=4, y=0)
= Point(x=1, y=2)
> Поля — обычные атрибуты, их можно менять. Создавать можно и по именам.
```

```pairs
Соедини строку с тем, что за тебя написал dataclass.
Part("болт", 3) = метод __init__
print(part) = метод __repr__
first == second = метод __eq__
> Всё это ты мог бы написать сам. Просто больше не нужно.
```

```python run crash
from dataclasses import dataclass

@dataclass
class Part:
    count: int = 1
    name: str
```

Поле без значения по умолчанию идёт раньше поля со значением, как у параметров функции.

## Добавить свои методы

`dataclass` — обычный класс. Методы, свойства и наследование работают как всегда.

```python run
from dataclasses import dataclass

@dataclass
class Part:
    name: str
    price: float
    count: int = 1

    @property
    def total(self):
        return self.price * self.count

    def split(self, count):
        self.count -= count
        return Part(self.name, self.price, count)

bolts = Part("болт", 0.5, 40)
taken = bolts.split(10)
print(bolts.total, taken)
```

```text output
15.0 Part(name='болт', price=0.5, count=10)
```

```fill py-q-594
Поле должно быть необязательным, с нулём по умолчанию. Что вставить?
---
from dataclasses import dataclass
@dataclass
class Tank:
    name: str
    level: [[int = 0|int 0|= int(0)]]
print(Tank("A"))
> Сначала тип после двоеточия, потом значение после знака «равно».
```

```quiz py-q-595
Когда обычный класс лучше, чем dataclass?
- [x] Когда главное в нём — поведение, а не набор полей
- [ ] Никогда
- [ ] Когда полей больше трёх
> Dataclass для тех, кто в первую очередь хранит данные: карточка, точка, настройка.
```

## Свой список у каждого объекта

```python run
from dataclasses import dataclass, field

@dataclass
class Crate:
    items: list = field(default_factory=list)

a = Crate()
b = Crate()
a.items.append("гайка")
print(a.items, b.items)
```

```text output
['гайка'] []
```

Написать `items: list = []` нельзя: такой список был бы общим, и dataclass сразу останавливается с ошибкой. `default_factory` получает функцию, которую вызывают для каждого нового объекта. Здесь это `list`, без скобок.

```python run crash
from dataclasses import dataclass

@dataclass
class Crate:
    items: list = []
```

Список по умолчанию dataclass запрещает. Помнишь ловушку с `items=[]` в функции? Здесь она поймана заранее.

## Настройки, которые нельзя изменить

```python run
from dataclasses import dataclass, replace

@dataclass(frozen=True)
class Config:
    limit: int

base = Config(10)
night = replace(base, limit=3)
print(base.limit, night.limit)
```

```text output
10 3
```

С `frozen=True` присваивание полю вызывает ошибку. Чтобы получить другое значение, `replace` создаёт копию с изменёнными полями. Так удобно разделять настройки, которые задают один раз, и состояние, которое меняется по ходу работы.

Замораживается только сам объект: список внутри такого объекта всё ещё можно изменить.

```quiz py-q-180
Для чего нужен field(default_factory=list)?
- [x] Чтобы каждый объект получил свой новый список
- [ ] Чтобы список нельзя было изменить
- [ ] Чтобы Python проверял тип элементов
> Функция-фабрика вызывается при каждом создании объекта.
```

## Найди ошибку

```python run crash
from dataclasses import dataclass

@dataclass(frozen=True)
class Config:
    limit: int

config = Config(10)
config.limit = 5
```

Объект заморожен. Создай новую настройку через `replace(config, limit=5)` или убери `frozen=True`, если значение должно меняться.

```work
Dataclass внутри, Pydantic на входе
Для своих данных берут dataclass: он быстрый и уже в Python. А то, что прислал чужой, проверяют через Pydantic: он читает подсказки типов и отказывает неверному. В FastAPI эту пару встретишь в каждом проекте.
```

## Проверка при создании

Конструктор пишется сам. Если после него нужно что-то проверить или посчитать, добавь `__post_init__`.

```python run crash
from dataclasses import dataclass

@dataclass
class Part:
    name: str
    count: int

    def __post_init__(self):
        self.name = self.name.strip()
        if self.count < 0:
            raise ValueError(f"{self.name}: количество {self.count}")

print(Part("  болт ", 3))
Part("гайка", -1)
```

```quiz py-q-596
Когда вызывается `__post_init__`?
- [x] Сразу после того, как заполнены все поля
- [ ] До заполнения
- [ ] При каждом изменении поля
> Для проверки каждого изменения нужно свойство.
```

## Сравнить и положить в множество

`order=True` разрешает сравнивать больше и меньше: по полям слева направо. А `frozen=True` позволяет класть объект в множество и делать ключом словаря.

```python run
from dataclasses import dataclass

@dataclass(frozen=True, order=True)
class Cell:
    row: int
    col: int

cells = [Cell(2, 1), Cell(1, 5), Cell(1, 2)]
print(sorted(cells)[0])
print(len({Cell(1, 2), Cell(1, 2), Cell(2, 1)}))

cargo = {Cell(1, 2): "насос"}
print(cargo[Cell(1, 2)])
```

```text output
Cell(row=1, col=2)
2
насос
```

```predict py-q-597
Что выведет программа?
---
from dataclasses import dataclass

@dataclass(order=True)
class Version:
    major: int
    minor: int

print(Version(1, 9) < Version(1, 10), Version(2, 0) > Version(1, 99))
= True True
> Сравнивают сначала первое поле, при равенстве — второе. Числа, а не строки, поэтому 9 меньше 10.
```

```python run crash
from dataclasses import dataclass

@dataclass
class Cell:
    row: int

print({Cell(1)})
```

Обычный, изменяемый dataclass в множество не кладут: изменись поле — множество его потеряет.

```pairs
Соедини настройку с тем, что она даёт.
frozen=True = поля нельзя изменить
order=True = можно сортировать без key
slots=True = нельзя завести лишний атрибут
kw_only=True = поля передают только по имени
> Настройки перечисляют через запятую: `@dataclass(frozen=True, slots=True)`.
```

## В словарь и обратно

Чтобы сохранить объект в JSON, его превращают в словарь. Обратно — две звёздочки.

```python run
import json
from dataclasses import asdict, dataclass

@dataclass
class Part:
    name: str
    count: int = 1

text = json.dumps(asdict(Part("болт", 40)), ensure_ascii=False)
print(text)
print(Part(**json.loads(text)))
```

```text output
{"name": "болт", "count": 40}
Part(name='болт', count=40)
```

```quiz py-q-598
В файле появилось новое поле `colour`, которого нет в классе. Что будет?
- [x] `TypeError`: конструктор не знает такого аргумента
- [ ] Поле добавится само
- [ ] Поле молча пропадёт
> Чужие данные сначала проверяют и отбирают нужные поля.
```

## Склад Веры

Одинаковые детали теперь узнают друг друга, и сложить их просто.

```python run
from dataclasses import dataclass, field

@dataclass(frozen=True)
class Part:
    name: str
    size: str

@dataclass
class Store:
    title: str
    counts: dict[Part, int] = field(default_factory=dict)

    def add(self, part, count=1):
        self.counts[part] = self.counts.get(part, 0) + count

    @property
    def total(self):
        return sum(self.counts.values())

store = Store("Мастерская")
store.add(Part("болт", "M6"), 40)
store.add(Part("болт", "M8"), 10)
store.add(Part("болт", "M6"), 5)

for part, count in store.counts.items():
    print(f"{part.name} {part.size}: {count}")
print(store.total)
print(Part("болт", "M6"))
```

```text output
болт M6: 45
болт M8: 10
55
Part(name='болт', size='M6')
```

```quiz py-q-599
Почему `Part` здесь заморожен, а `Store` нет?
- [ ] Иначе не посчитать сумму
- [x] Деталь — это описание и ключ словаря, а склад меняется всё время
- [ ] Чтобы было разнообразие
> Описания замораживай, состояние — нет.
```

```order
Собери настройку, которую нельзя изменить, и её ночную версию.
1. @dataclass(frozen=True)
2. class Config:
3.     limit: int = 10
4. base = Config()
5. night = replace(base, limit=3)
> `replace` создал новый объект, прежний не тронут.
```

## Что запомнить

- Поля без значения по умолчанию идут первыми. Свои методы и свойства добавляй как обычно.
- `__post_init__` проверяет поля сразу после создания.
- `order=True` даёт сортировку, `frozen=True` — место в множестве и ключах словаря.
- `asdict(obj)` превращает в словарь, `Class(**data)` — обратно.
