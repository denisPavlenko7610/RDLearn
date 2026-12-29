# Композиция

Цель — собрать объект из частей и заменить стратегию.

## Архив Горизонта

У тележки сменился маршрут. Мира меняет способ движения, оставляя карточку тележки на месте.

## Пример

```python run
class Vehicle:
    def __init__(self, movement):
        self.movement = movement

vehicle = Vehicle(lambda: 2)
print(vehicle.movement())
```

```text output
2
```

Композиция означает, что объект хранит компонент или функцию и передаёт им часть работы. Стратегия — заменяемое правило с тем же способом вызова. lambda создаёт короткую функцию из выражения; если перед двоеточием ничего нет, у неё нет аргументов.

```quiz py-q-187
Что меняется при замене стратегии?
- [x] Правило работы того же объекта
- [ ] Класс объекта
- [ ] Все его компоненты
> Сохраняется объект, меняется переданное поведение.
```

```compare python
class Vehicle:
    def __init__(self, motor):
        self.motor = motor
=== javascript typescript
class Vehicle { constructor(motor) { this.motor = motor; } }
> Компонент хранится через this.
=== java
class Vehicle { Motor motor; Vehicle(Motor m) { motor = m; } }
> Тип поля Motor указан явно.
=== csharp
class Vehicle(Motor motor) { public Motor Motor = motor; }
> Поле получает компонент из первичного конструктора.
=== c cpp
struct Vehicle { struct Motor motor; };
> Мотор хранится как вложенная структура.
=== php
class Vehicle { function __construct(public Motor $motor) {} }
> Параметр конструктора становится свойством.
=== go
type Vehicle struct { motor Motor }
> Мотор хранится в поле структуры.
=== kotlin
class Vehicle(val motor: Motor)
> Компонент объявляется свойством конструктора.
=== swift
struct Vehicle { let motor: Motor }
> Компонент объявлен отдельным полем.
=== rust
struct Vehicle { motor: Motor }
> Компонент объявлен отдельным полем.
```

```fill py-q-188
Вызови стратегию и напечатай результат.
---
movement = lambda: 2
print([[movement()|movement]])
> Скобки вызывают функцию.
```

## Найди ошибку

```python run
movement = lambda: 2
print(callable(movement()))
```

```text output
False
```

Сохрани ссылку на функцию без круглых скобок.

## Что запомнить

- Сохраняется объект, меняется переданное поведение.
