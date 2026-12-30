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

## Что запомнить

- `@dataclass` пишет конструктор, вывод и сравнение по полям.
- Списки и словари по умолчанию задают через `default_factory`.
- `frozen=True` запрещает присваивать поля.
