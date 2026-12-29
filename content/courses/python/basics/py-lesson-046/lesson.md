# Аннотации типов

Подпишем, что функция принимает и возвращает, и найдём несовместимый аргумент до запуска.

## Архив Горизонта

Функция награды получила строку вместо числа и радостно выдала `"101010"` монет.

## Подсказки, а не проверки

```python run
def reward(base: int) -> int:
    return base * 3

print(reward(10))
print(reward("10"))
```

```text output
30
101010
```

Запись `base: int` называется **аннотацией типа**, а `-> int` говорит о результате. Python во время запуска их не проверяет: строка прошла и умножилась как строка.

Проверяют аннотации отдельные программы — статические анализаторы, например mypy или pyright. Они читают код, не запуская его, и сообщают о несовместимых типах. Редактор использует те же подсказки для автодополнения.

```quiz py-q-213
Что сделает Python, если передать строку в параметр с аннотацией int?
- [x] Выполнит функцию, не проверяя тип
- [ ] Остановит программу до вызова
- [ ] Превратит строку в число
> Аннотации читают инструменты и люди, а не интерпретатор.
```

## Коллекции

```python run
def total(prices: list[int], tax: dict[str, float]) -> float:
    return sum(prices) * tax["rate"]

print(total([10, 20], {"rate": 1.5}))
print(total.__annotations__["prices"])
```

```text output
45.0
list[int]
```

`list[int]` — список целых, `dict[str, float]` — словарь со строковыми ключами и дробными значениями. Аннотации хранятся у функции в `__annotations__`.

```fill py-q-214
Подпиши функцию, которая возвращает список имён.
---
def names() -> [[list[str]|str|dict[str]]]:
    return ["A7", "B2"]
> Результат — список, и каждый элемент в нём строка.
```

```compare python
def reward(base: int) -> int:
    return base * 2
=== javascript typescript
function reward(base: number): number {
  return base * 2;
}
> В JavaScript типов в сигнатуре нет, в TypeScript компилятор их проверяет.
=== java
int reward(int base) { return base * 2; }
> Типы обязательны и проверяются при сборке.
=== csharp
int Reward(int value) => value * 2;
> Несовместимый аргумент не скомпилируется.
=== c cpp
int reward(int base) { return base * 2; }
> Типы проверяет компилятор, в C тоже.
=== php
function reward(int $base): int { return $base * 2; }
> PHP проверяет типы параметров во время выполнения.
=== go
func reward(base int) int { return base * 2 }
> Тип пишут после имени, проверка при сборке.
=== kotlin
fun reward(base: Int): Int = base * 2
> Запись похожа, но компилятор строг.
=== swift
func reward(_ base: Int) -> Int { base * 2 }
> Типы проверяются при сборке.
=== rust
fn reward(base: i32) -> i32 { base * 2 }
> Типы в сигнатуре обязательны.
```

## Найди ошибку

```python run
def double(value: int) -> int:
    return value * 2

print(double("21"))
```

```text output
2121
```

Аннотация не превратила строку в число. Сделай это явно: `double(int("21"))`.

## Что запомнить

- Аннотации не проверяются при запуске.
- Несовместимости находит статический анализатор.
- `list[int]` и `dict[str, float]` описывают содержимое.
