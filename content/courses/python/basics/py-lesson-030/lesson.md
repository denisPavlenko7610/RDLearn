# Классы данных

Цель — отделить конфигурацию от изменяемого состояния.

## Архив Горизонта

Иона сверяет описание коробки и число выданных экземпляров. Описание не меняется.

## Пример

```python run
from dataclasses import dataclass

@dataclass(frozen=True)
class Item:
    name: str
    mass: int

print(Item("ключ", 3) == Item("ключ", 3))
```

```text output
True
```

dataclass строит инициализацию и сравнение по полям. Аннотация name: str описывает ожидаемый тип для читателя и инструментов. Она сама не проверяет вход. frozen=True запрещает обычное переназначение поля, но вложенный изменяемый объект сохраняет свои свойства.

```quiz py-q-189
Что стоит хранить в замороженной конфигурации?
- [x] Постоянные настройки
- [ ] Меняющийся счётчик
- [ ] Общий изменяемый список
> Настройки и рабочее состояние имеют разный срок жизни.
```

```compare python
@dataclass(frozen=True)
class Item:
    name: str
=== javascript typescript
const item = Object.freeze({ name: "key" });
> freeze защищает верхний уровень объекта.
=== java
record Item(String name) {}
> record описывает компоненты для инициализации и сравнения.
=== csharp
record Item(string Name);
> record генерирует сравнение по значению.
=== c cpp
struct Item { const char *name; };
> Структура задаёт поля, сравнение пишется отдельно.
=== php
final readonly class Item { public function __construct(public string $name) {} }
> readonly запрещает обычное переназначение свойств.
=== go
type Item struct { Name string }
> Поля структуры остаются изменяемыми.
=== kotlin
data class Item(val name: String)
> data class генерирует сравнение.
=== swift
struct Item: Equatable { let name: String }
> Сравнение синтезируется для подходящих полей.
=== rust
#[derive(PartialEq)]
struct Item { name: String }
> derive генерирует сравнение по полям.
```

```fill py-q-190
Запрети обычное изменение поля.
---
@dataclass(frozen=[[True|False]])
class Item:
    name: str
> frozen=True запрещает переназначение поля.
```

## Найди ошибку

```python run
from dataclasses import dataclass

@dataclass
class Item:
    mass: int

print(Item("три").mass)
```

```text output
три
```

При чтении внешних данных проверяй тип явно.

## Что запомнить

- Настройки и рабочее состояние имеют разный срок жизни.
