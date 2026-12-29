# Декораторы

Цель — оборачивать вызов с сохранением результата и метаданных.

## Архив Горизонта

Марк хочет посчитать запуски проверки. Имя исходной функции должно остаться в отчёте.

## Пример

```python run
from functools import wraps

def traced(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        print("вызов")
        return fn(*args, **kwargs)
    return wrapper

@traced
def double(value):
    return value * 2

print(double(3), double.__name__)
```

```text output
вызов
6 double
```

Декоратор получает функцию и возвращает замену. Запись @traced над def равносильна присваиванию имени результату traced(исходная_функция). Обёртка выполняет дополнительную работу, передаёт аргументы и возвращает результат. functools.wraps переносит метаданные, например имя и строку документации.

```quiz py-q-205
Что делает wraps?
- [x] Переносит метаданные на обёртку
- [ ] Считает число вызовов
- [ ] Запускает исходную функцию дважды
> Логику вызова по-прежнему задаёт обёртка.
```

```compare python
def traced(fn):
    def wrapper():
        print("call")
        return fn()
    return wrapper
=== javascript typescript
const traced = (fn) => () => { console.log("call"); return fn(); };
> Обёртка возвращает функцию, как в Python.
=== java
static Runnable traced(Runnable fn) {
    return () -> { System.out.println("call"); fn.run(); };
}
> Runnable представляет действие без возвращаемого значения.
=== csharp
Action Traced(Action fn) => () => { Console.WriteLine("call"); fn(); };
> Action представляет действие без результата.
=== c cpp
void traced(void (*fn)(void)) { puts("call"); fn(); }
> Указатель передаётся функции, здесь обёртка вызывается сразу.
=== php
function traced($fn) { return function () use ($fn) { echo "call"; return $fn(); }; }
> use переносит fn в область замыкания.
=== go
func traced(fn func()) func() {
    return func() { fmt.Println("call"); fn() }
}
> Функция возвращает новое действие.
=== kotlin
fun traced(fn: () -> Unit): () -> Unit = { println("call"); fn() }
> Тип сигнатуры передаётся явно.
=== swift
func traced(_ fn: @escaping () -> Void) -> () -> Void {
    return { print("call"); fn() }
}
> escaping позволяет вернуть замыкание, использующее аргумент.
=== rust
fn traced(f: impl Fn()) -> impl Fn() {
    move || { println!("call"); f(); }
}
> move переносит f в возвращаемую функцию.
```

```fill py-q-206
Сохрани исходное имя функции.
---
@[[wraps|property]](fn)
def wrapper():
    return fn()
> wraps переносит метаданные.
```

## Найди ошибку

```python run
def wrap(fn):
    def wrapper():
        fn()
    return wrapper

@wrap
def answer():
    return 7

print(answer())
```

```text output
None
```

Добавь return перед вызовом исходной функции.

## Что запомнить

- Логику вызова по-прежнему задаёт обёртка.
