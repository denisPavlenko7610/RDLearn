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

```walk
def loud(func):
    def wrapper(text):
        return func(text).upper()
    return wrapper
@loud
def report(bay):
    return f"отсек {bay} открыт"
report("b2")
---
Описан декоратор
> 1-4
Создана функция `report`, и её сразу отдали в `loud`
> 6-7, 5
Имя `report` теперь указывает на `wrapper`
> 4
Вызов попал в `wrapper`, а он вызвал настоящую функцию
> 8, 3, 7
Ответ сделали большими буквами и вернули
> 3
```

```predict py-q-616
Что выведет программа?
---
def twice(func):
    def wrapper(x):
        return func(func(x))
    return wrapper

@twice
def add_ten(x):
    return x + 10

print(add_ten(1))
= 21
> Обёртка вызвала исходную функцию дважды: 11, потом 21.
```

```predict py-q-617
Что выведет программа?
---
def mark(func):
    print("оборачиваю", func.__name__)
    return func

@mark
def hello():
    return "привет"

print("старт")
print(hello())
= оборачиваю hello
= старт
= привет
> Декоратор выполняется **один раз**, когда Python читает `def`. Это ещё до слова «старт».
```

```pairs
Соедини момент с тем, что выполняется.
Python читает @loud и def = тело loud
вызов report("b2") = тело wrapper
func(text) внутри wrapper = настоящая функция
> Декоратор работает при объявлении, обёртка — при каждом вызове.
```

```order
Запиши то же самое без знака `@`.
1. def report(bay):
2.     return f"отсек {bay} открыт"
3. report = loud(report)
4. print(report("b2"))
> `@loud` — просто короткая запись третьей строки.
```

```bug
Программа падает: `'NoneType' object is not callable`. Где ошибка?
---
def loud(func):
    def wrapper(text):
        return func(text).upper()
    wrapper  <-

@loud
def report(bay):
    return bay
report("b2")
> Декоратор ничего не вернул, поэтому имя `report` стало `None`. Нужно `return wrapper`.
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

## До, после и вместо

Обёртка может сделать что-то до вызова, после него или не вызвать функцию совсем.

```python run
from functools import wraps

def logged(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        print("→", func.__name__, args)
        result = func(*args, **kwargs)
        print("←", result)
        return result
    return wrapper

@logged
def add(a, b):
    return a + b

add(2, 3)
```

```text output
→ add (2, 3)
← 5
```

```python run
from functools import wraps

def needs_power(func):
    @wraps(func)
    def wrapper(robot):
        if robot["charge"] < 10:
            return "нет заряда"
        return func(robot)
    return wrapper

@needs_power
def lift(robot):
    robot["charge"] -= 10
    return "поднял"

robot = {"charge": 15}
print(lift(robot), lift(robot))
```

```text output
поднял нет заряда
```

Правило «не работай без заряда» написано один раз и подойдёт любому действию.

```quiz py-q-618
Что лучше не прятать в декоратор?
- [ ] Проверку прав
- [x] Главную логику функции
- [ ] Запись в журнал
> Декоратор для того, что **вокруг** дела. Суть должна быть видна в самой функции.
```

## Декоратор с настройкой

Хочется написать `@repeat(3)`. Тогда нужен ещё один слой: функция, которая принимает настройку и **возвращает декоратор**.

```python run
from functools import wraps

def repeat(times):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            return [func(*args, **kwargs) for _ in range(times)]
        return wrapper
    return decorator

@repeat(3)
def ping(name):
    return f"{name}?"

print(ping("A7"))
```

```text output
['A7?', 'A7?', 'A7?']
```

```pairs
Соедини слой с тем, что он получает.
repeat = настройку: сколько раз
decorator = саму функцию
wrapper = аргументы каждого вызова
> `@repeat(3)` сначала вызывает `repeat(3)`, а потом применяет то, что он вернул.
```

```fill py-q-619
Обёртка должна сохранить имя и описание функции. Что вставить?
---
from functools import wraps
def quiet(func):
    [[@wraps(func)|@func|@quiet]]
    def wrapper(*args, **kwargs):
        return func(*args, **kwargs)
    return wrapper
@quiet
def ping():
    return 1
print(ping.__name__)
> Без этого в журнале ошибок все функции назывались бы `wrapper`.
```

```quiz py-q-620
Декораторов два: сверху `@a`, под ним `@b`. Кто ближе к функции?
- [ ] `a`
- [ ] Порядок неважен
- [x] `b`: получится `a(b(func))`
> Применяются снизу вверх, а при вызове работа идёт снаружи внутрь.
```

```predict py-q-621
Что выведет программа?
---
def star(f):
    return lambda: "*" + f() + "*"

def bracket(f):
    return lambda: "[" + f() + "]"

@star
@bracket
def name():
    return "A7"

print(name())
= *[A7]*
> Сначала скобки, потом звёздочки снаружи.
```

## Готовые декораторы

Самые нужные уже написаны. `@cache` запоминает ответы и не считает дважды.

```python run
from functools import cache

calls = 0

@cache
def slow(n):
    global calls
    calls += 1
    return n * n

print(slow(4), slow(4), slow(5))
print("считали раз:", calls)
```

```text output
16 16 25
считали раз: 2
```

```quiz py-q-622
Какую функцию нельзя оборачивать в `@cache`?
- [x] Ту, чей ответ меняется: время, случайное число, остаток на складе
- [ ] Рекурсивную
- [ ] Функцию с двумя параметрами
> Кеш вернёт вчерашний остаток и не заметит. Аргументы к тому же должны годиться в ключи словаря, так что список не подойдёт.
```

```pairs
Соедини знакомую запись с тем, что она делает.
@property = читать метод без скобок
@staticmethod = метод без self
@dataclass = дописать __init__ и сравнение
@cache = запомнить ответы
> Да, это всё декораторы. `@dataclass` принимает не функцию, а класс.
```

## Журнал Веры

Двенадцать строк превращаются в одну. Имя берётся у самой функции, опечататься негде.

```python run
from functools import wraps

def journaled(log):
    """Записывать в log каждый вызов и его итог."""
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            try:
                result = func(*args, **kwargs)
            except Exception as error:
                log.append(f"{func.__name__}: ошибка, {error}")
                raise
            log.append(f"{func.__name__}: {result}")
            return result
        return wrapper
    return decorator

log = []

@journaled(log)
def open_bay(number):
    if number > 9:
        raise ValueError(f"нет отсека {number}")
    return f"открыт {number}"

open_bay(4)
try:
    open_bay(12)
except ValueError:
    pass
print("\n".join(log))
```

```text output
open_bay: открыт 4
open_bay: ошибка, нет отсека 12
```

```quiz py-q-623
Зачем в `except` стоит `raise` без ничего?
- [x] Записать ошибку и пропустить её дальше, а не спрятать
- [ ] Чтобы повторить вызов
- [ ] Чтобы закончить программу
> Журнал не должен менять поведение функции.
```

## Что запомнить

- Декоратор выполняется при объявлении, обёртка — при каждом вызове.
- Верни `wrapper` из декоратора и результат из `wrapper`.
- `@name(настройка)` требует ещё одного слоя.
- `@cache` запоминает ответы, но только там, где они не меняются.
- В декоратор уносят то, что вокруг дела, а не само дело.
