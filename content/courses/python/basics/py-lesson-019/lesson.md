# Области видимости и замыкания

Цель — отделять локальные имена и хранить состояние независимо.

## Архив Горизонта

Для двух журналов нужны независимые номера записей. Вера заметила, что номер в одном вырос после записи в другом.

## Пример

```python run
def counter():
    value = 0
    def next_value():
        nonlocal value
        value += 1
        return value
    return next_value

a = counter()
b = counter()
print(a(), a(), b())
```

```text output
1 2 1
```

Область видимости определяет, где доступно имя. Параметры и присваивания внутри функции обычно создают локальные имена. Замыкание — функция, которая сохраняет доступ к именам внешней функции после её завершения. nonlocal позволяет присвоить значение имени из ближайшей внешней функции. Каждый вызов фабрики counter создаёт отдельное значение. Для простого расчёта можно явно передать состояние аргументом и вернуть новое.

```quiz py-q-147
Почему первый вызов b вернул 1?
- [x] У b своё состояние
- [ ] a сбрасывает общий счётчик
- [ ] nonlocal всегда означает глобальное имя
> Каждый вызов counter создаёт собственную внешнюю область.
```

```compare python
def area():
    value = 2
    return value
=== javascript typescript
function area() { const value = 2; return value; }
> Python не использует const для локальных имён.
=== java
static int area() { int value = 2; return value; }
> Локальное имя также видно только внутри блока.
=== csharp
static int Area() { int value = 2; return value; }
> Локальное имя объявляется внутри блока.
=== c cpp
int area(void) { int value = 2; return value; }
> Локальный тип указан явно.
=== php
function area() { $value = 2; return $value; }
> Имя внутри функции локальное.
=== go
func area() int { value := 2; return value }
> Короткое объявление создаёт локальную переменную.
=== kotlin
fun area(): Int { val value = 2; return value }
> val не позволяет переназначить локальное имя.
=== swift
func area() -> Int { let value = 2; return value }
> let объявляет локальное значение без переназначения.
=== rust
fn area() -> i32 { let value = 2; value }
> Последнее выражение возвращается без слова return.
```

```fill py-q-148
Выбери пропущенную часть.
---
def outer():
    value = 0
    def advance():
        [[nonlocal|global]] value
        value += 1
    return advance
> Каждый вызов counter создаёт собственную внешнюю область.
```

## Найди ошибку

```python run
value = 5
def change():
    value = 9

change()
print(value)
```

```text output
5
```

Передай значение в функцию и присвой вернувшийся результат снаружи.

## Что запомнить

- Каждый вызов counter создаёт собственную внешнюю область.
