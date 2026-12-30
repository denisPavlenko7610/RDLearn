# Декораторы

Добавим функции поведение, не меняя её код: счётчик, проверку или запись в журнал.

## Архив Горизонта

Вера вписала одну и ту же строку журнала в двенадцать функций. В одной из них опечатка, и половина вызовов записана под чужим именем.

## Функция, которая оборачивает функцию

```python run
def loud(func):
    def wrapper(text):
        return func(text).upper()
    return wrapper

@loud
def report(bay):
    return f"отсек {bay} открыт"

print(report("b2"))
```

```text output
ОТСЕК B2 ОТКРЫТ
```

**Декоратор** — это функция, которая получает функцию и возвращает новую. Запись `@loud` над `report` значит то же самое, что `report = loud(report)`.

`wrapper` помнит `func` и после того, как `loud` закончила работу. Такая связка функции с переменными снаружи называется **замыканием**.

```quiz py-q-186
Чему равна запись @loud над функцией report?
- [x] report = loud(report)
- [ ] loud = report(loud)
- [ ] report(loud())
> Декоратор получает функцию и подменяет имя своим результатом.
```

## Любые аргументы

```python run
from functools import wraps

def counted(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        wrapper.calls += 1
        return func(*args, **kwargs)
    wrapper.calls = 0
    return wrapper

@counted
def add(a, b):
    return a + b

print(add(2, 3), add(a=1, b=1))
print(add.calls, add.__name__)
```

```text output
5 2
2 add
```

`*args` собирает позиционные аргументы, `**kwargs` — именованные, а те же звёздочки при вызове раскладывают их обратно. Так один декоратор подходит любой функции. Не забудь `return`, иначе результат потеряется.

Без `@wraps(func)` обёрнутая функция называлась бы `wrapper`. `wraps` переносит имя и описание исходной функции: это важно для отладки и журналов.

```predict py-q-187
Что напечатает код?
---
def twice(func):
    def wrapper():
        func()
        func()
    return wrapper

@twice
def ping():
    print("пинг")

ping()
= пинг
= пинг
> Обёртка вызывает исходную функцию два раза.
```

```compare python
@loud
def report(bay):
    return bay
=== javascript typescript
const report = loud(bay => bay);
> Функцию оборачивают обычным вызовом; @ есть только для классов и их членов.
=== java
Function<String, String> report = loud(bay -> bay);
> Знак @ в Java — аннотация: сама по себе она поведение не меняет.
=== csharp
Func<string, string> report = Loud(bay => bay);
> Атрибуты в квадратных скобках только помечают код.
=== c cpp
auto report = loud([](auto bay) { return bay; });
> Оборачивают лямбдой; в C передают указатель на функцию.
=== php
$report = loud(fn($bay) => $bay);
> Атрибуты #[...] не подменяют функцию.
=== go
report := Loud(func(bay string) string { return bay })
> Обёртки пишут вручную, так делают middleware.
=== kotlin
val report = loud { bay: String -> bay }
> Функцию передают в другую функцию.
=== swift
let report = loud { (bay: String) in bay }
> Похожую роль для свойств играют property wrappers.
=== rust
let report = loud(|bay: &str| bay.to_string());
> Атрибуты вроде #[test] — это макросы времени сборки.
```

## Найди ошибку

```python run
def logged(func):
    def wrapper(*args):
        func(*args)
    return wrapper

@logged
def add(a, b):
    return a + b

print(add(2, 3))
```

```text output
None
```

Обёртка вызвала функцию, но не вернула результат. Напиши `return func(*args)`.

```work
Ты их уже видишь
`@app.get("/")`, `@pytest.fixture`, `@dataclass`: каркасы Python стоят на декораторах. Свои пишут для журнала, замера времени и повторов. И не забывают `functools.wraps`, иначе все функции в отчёте получат одно имя.
```

## Что запомнить

- `@dec` заменяет функцию на `dec(функция)`.
- Обёртка принимает `*args, **kwargs` и возвращает результат.
- `functools.wraps` сохраняет имя и описание.
