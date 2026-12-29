# Методы и свойства

Цель — ограничить состояние и вычислять свойства.

## Архив Горизонта

После разгрузки тележки Рен сверяет новый вес на табличке.

## Пример

```python run
class Load:
    def __init__(self, weights):
        self.weights = weights

    @property
    def weight(self):
        return sum(self.weights)

print(Load([2, 3]).weight)
```

```text output
5
```

Метод — функция класса, которая при вызове на экземпляре получает его как self. Декоратор @property превращает метод чтения в свойство: значение вычисляется при обращении без скобок. Метод изменения может применять ограничения через min и max.

```quiz py-q-183
Как прочитать вычисляемое свойство?
- [x] load.weight
- [ ] load.weight()
- [ ] load()
> Обращение выглядит как чтение атрибута.
```

```compare python
class Box:
    @property
    def weight(self):
        return 3
=== javascript typescript
class Box { get weight() { return 3; } }
> Геттер читается как свойство Python.
=== java
class Box { int getWeight() { return 3; } }
> Здесь обычный метод вызывается явно.
=== csharp
class Box { public int Weight => 3; }
> Свойство тоже читается без скобок.
=== c cpp
int box_weight(void) { return 3; }
> В C показана отдельная функция.
=== php
class Box { function weight() { return 3; } }
> Обычный метод вызывается со скобками.
=== go
func (b Box) Weight() int { return 3 }
> Метод явно указывает получателя.
=== kotlin
class Box { val weight: Int get() = 3 }
> get задаёт вычисление при чтении.
=== swift
struct Box { var weight: Int { 3 } }
> Тело свойства задаёт значение при чтении.
=== rust
impl Box { fn weight(&self) -> i32 { 3 } }
> Обычный метод вызывается со скобками.
```

```fill py-q-184
Сделай значение доступным без скобок.
---
class Box:
    @[[property|staticmethod]]
    def weight(self):
        return 3
> property вызывает метод при чтении атрибута.
```

## Найди ошибку

```python run
class Load:
    @property
    def weight(self):
        return 5

print(callable(Load().weight))
```

```text output
False
```

Прочитанное число нельзя вызвать как функцию.

## Что запомнить

- Обращение выглядит как чтение атрибута.
