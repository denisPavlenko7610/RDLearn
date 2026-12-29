# Переменное число аргументов

Цель — принимать произвольные позиционные и именованные аргументы.

## Архив Горизонта

Датчики прислали разные наборы настроек. Кай оставил только поля, которые читает табло.

## Пример

```python run
def incoming(*args, **kwargs):
    print(args, kwargs)

incoming(2, 4, mode="quiet")
```

```text output
(2, 4) {'mode': 'quiet'}
```

В объявлении *args собирает лишние позиционные аргументы в кортеж, **kwargs собирает именованные аргументы в словарь. Имена args и kwargs — соглашение, действие задают звёздочки. При вызове смысл обратный: *parts раскрывает элементы последовательности как аргументы, **options раскрывает пары словаря. Если имя параметра передать дважды, Python сообщит об ошибке.

```quiz py-q-145
Во что собираются именованные аргументы?
- [x] В словарь
- [ ] В кортеж
- [ ] В строку
> Имена остаются ключами, значения лежат под ними.
```

```compare python
def count(*items):
    return len(items)
=== javascript typescript
function count(...items) { return items.length; }
> Как и звёздочка в Python, три точки собирают остаток аргументов.
=== java
static int count(int... items) { return items.length; }
> Дополнительные числа собираются в массив.
=== csharp
static int Count(params int[] items) => items.Length;
> params собирает числа в массив.
=== c cpp
// C и C++: здесь передаём длину явно
int count(int length) { return length; }
> Здесь длина передаётся явно, Python может сам посчитать элементы args.
=== php
function count_items(...$items) { return count($items); }
> Три точки собирают аргументы в массив.
=== go
func count(items ...int) int { return len(items) }
> Три точки собирают аргументы в срез.
=== kotlin
fun count(vararg items: Int) = items.size
> vararg отмечает параметр с переменным числом значений.
=== swift
func count(_ items: Int...) -> Int { items.count }
> Три точки после типа делают параметр переменным по длине.
=== rust
fn count(items: &[i32]) -> usize { items.len() }
> Срез передаётся одним аргументом.
```

```fill py-q-146
Выбери пропущенную часть.
---
def show([[**|*]]options):
    print(options)
> Имена остаются ключами, значения лежат под ними.
```

## Найди ошибку

```python run
def incoming(*args):
    print(args)

incoming([1, 2])
```

```text output
([1, 2],)
```

Добавь звёздочку при вызове, чтобы передать два числа вместо одного списка.

## Что запомнить

- Имена остаются ключами, значения лежат под ними.
