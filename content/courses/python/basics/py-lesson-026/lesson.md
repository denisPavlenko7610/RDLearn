# Классы и экземпляры

Цель — создать независимые экземпляры.

## Архив Горизонта

Кай раскладывает инструменты по двум отсекам. В ведомости их легко перепутать.

## Пример

```python run
class Box:
    def __init__(self, name):
        self.name = name
        self.items = []

a, b = Box("a"), Box("b")
a.items.append(1)
print(a.name, len(b.items))
```

```text output
a 0
```

Класс описывает структуру объекта. Экземпляр — отдельный объект класса. При создании __init__ настраивает его, self обозначает именно этот объект. Значение после точки — атрибут. Список в теле класса разделяется экземплярами; для независимых списков создавай каждый в __init__.

```quiz py-q-181
Где создать независимый список?
- [x] В __init__ на self
- [ ] В общем теле класса
- [ ] В имени класса
> Вызов __init__ создаёт список заново.
```

```compare python
class Box:
    pass

box = Box()
=== javascript typescript
class Box {}
const box = new Box();
> Python вызывает класс без new.
=== java
class Box {}
Box box = new Box();
> Python вызывает класс без new.
=== csharp
class Box {}
var box = new Box();
> Python вызывает класс без new.
=== c cpp
struct Box { int unused; };
struct Box box = {0};
> В C структура хранит поля, а инициализация выполняется отдельно.
=== php
class Box {}
$box = new Box();
> В PHP используется new.
=== go
type Box struct{}
box := Box{}
> В Go литерал структуры использует фигурные скобки.
=== kotlin
class Box
val box = Box()
> Вызов выглядит так же, как в Python.
=== swift
struct Box {}
let box = Box()
> Здесь используется структура с автоматически созданным инициализатором.
=== rust
struct Box;
let box = Box;
> Здесь экземпляр пустой структуры обозначен её именем.
```

```fill py-q-182
Выбери имя создаваемого экземпляра.
---
class Box:
    def __init__(self):
        [[self|Box]].items = []
> Каждый экземпляр получает свой список.
```

## Найди ошибку

```python run
class Box:
    items = []

a, b = Box(), Box()
a.items.append(1)
print(len(b.items))
```

```text output
1
```

Перенеси создание списка в __init__.

## Что запомнить

- Вызов __init__ создаёт список заново.
