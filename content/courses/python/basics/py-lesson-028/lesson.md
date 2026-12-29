# Наследование

Цель — переопределить метод, сохранив контракт.

## Архив Горизонта

В симуляции гонец и разведчик движутся с разной скоростью. Табло запрашивает шаг у обоих одинаково.

## Пример

```python run
class Walker:
    def step(self):
        return 1

class Runner(Walker):
    def step(self):
        return 3

print([actor.step() for actor in [Walker(), Runner()]])
```

```text output
[1, 3]
```

Наследник получает методы базового класса. Переопределение заменяет реализацию метода для экземпляров наследника. Контракт задаёт способ вызова и ожидаемый смысл результата. super() позволяет обратиться к реализации выше по цепочке наследования.

```quiz py-q-185
Что сохраняет переопределение?
- [x] Способ вызова и смысл результата
- [ ] Тот же код
- [ ] То же число при любых данных
> Разные реализации обязуются соблюдать один контракт.
```

```compare python
class Child(Parent):
    pass
=== javascript typescript
class Child extends Parent {}
> extends объявляет базовый класс.
=== java
class Child extends Parent {}
> extends объявляет базовый класс.
=== csharp
class Child : Parent {}
> Базовый класс указан после двоеточия.
=== c cpp
struct Child { struct Parent parent; };
> В C пример включает базовые данные как отдельное поле.
=== php
class Child extends Parent {}
> extends объявляет базовый класс.
=== go
type Child struct { Parent }
> Go встраивает тип, но это не наследование класса.
=== kotlin
class Child : Parent()
> Parent должен разрешать наследование через open или быть абстрактным.
=== swift
class Child: Parent {}
> Базовый класс указан после двоеточия.
=== rust
struct Child { parent: Parent }
> Здесь хранится компонент; общий интерфейс выражают через trait.
```

```fill py-q-186
Верни обычное число из метода.
---
def step(self):
    [[return|yield]] 2
> return возвращает значение вызывающему коду.
```

## Найди ошибку

```python run
class Walker:
    def step(self):
        return 1

class Runner(Walker):
    def step(self):
        print(3)

print(Runner().step())
```

```text output
3
None
```

Верни число, чтобы вызывающий код мог его использовать.

## Что запомнить

- Разные реализации обязуются соблюдать один контракт.
