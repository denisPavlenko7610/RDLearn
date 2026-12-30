# finally и цепочки ошибок

Гарантируем уборку после себя и не потеряем настоящую причину отказа.

## Архив Горизонта

Отчёт говорит только «не удалось загрузить смену». Почему не удалось, знал тот код, который эту причину выбросил.

## finally выполняется всегда

```python run
def read(value):
    try:
        print("открыл")
        return 10 / value
    finally:
        print("закрыл")

print(read(2))
try:
    read(0)
except ZeroDivisionError:
    print("деление на ноль")
```

```text output
открыл
закрыл
5.0
открыл
закрыл
деление на ноль
```

Блок `finally` выполняется после обычного конца, после `return` и при исключении. Ошибку он не ловит: после него она летит дальше. Поэтому в `finally` освобождают ресурсы, а решают, что делать с ошибкой, в `except`.

```quiz py-q-196
В try стоит return. Выполнится ли finally?
- [x] Да, до того как функция вернёт управление
- [ ] Нет, return выходит сразу
- [ ] Только при исключении
> finally выполняется при любом выходе из try.
```

## raise from сохраняет причину

```python run
class LoadError(Exception):
    pass

def load(raw):
    try:
        return int(raw)
    except ValueError as error:
        raise LoadError("смена не загружена") from error

try:
    load("x")
except LoadError as error:
    print(error)
    print(type(error.__cause__).__name__)
```

```text output
смена не загружена
ValueError
```

Низкоуровневую ошибку часто переводят в понятную для своей программы. `from error` прикрепляет исходную как причину: она лежит в `__cause__` и видна в traceback — списке вызовов, который Python печатает при падении.

Просто `raise` без аргумента внутри `except` пробрасывает ту же ошибку дальше, например после записи в журнал.

```order py-q-197
Расставь, что происходит при ошибке в load.
1. int вызывает ValueError
2. except ловит её
3. raise LoadError from error
4. вызывающий код получает LoadError с причиной
> Новая ошибка несёт старую внутри.
```

```compare python
raise LoadError("нет") from error
=== javascript typescript
throw new LoadError("нет", { cause: error });
> Причину передают в поле cause.
=== java
throw new LoadException("нет", error);
> Причину передают в конструктор.
=== csharp
throw new LoadException("нет", error);
> Причина видна в InnerException.
=== c cpp
std::throw_with_nested(LoadError("нет"));
> Вложенные исключения есть в C++11; в C передают коды.
=== php
throw new LoadError("нет", 0, $error);
> Третий аргумент — предыдущая ошибка.
=== go
return fmt.Errorf("нет: %w", err)
> %w оборачивает ошибку, errors.Is умеет её найти.
=== kotlin
throw LoadException("нет", error)
> Причина доступна как cause.
=== swift
throw LoadError.failed(underlying: error)
> Причину кладут в значение своей ошибки.
=== rust
Err(LoadError::Parse(error))
> Причину хранят внутри варианта ошибки.
```

## Найди ошибку

```python run
def check():
    try:
        raise ValueError("сбой")
    finally:
        return "всё хорошо"

print(check())
```

```text output
всё хорошо
```

`return` внутри `finally` молча проглатывает исключение. Убери его оттуда: уборка не должна менять результат. Начиная с Python 3.14 интерпретатор сам предупреждает об этом: `SyntaxWarning`.

```work
Причина через строчку
В следе ошибки есть фраза «The above exception was the direct cause». Ниже твоя ошибка, выше настоящая. Читают снизу вверх. Без `from` следующий дежурный увидит только «не удалось», и поиск начнётся с нуля.
```

## Что запомнить

- `finally` — для уборки, она выполняется всегда.
- `raise ... from error` сохраняет причину.
- `return` в `finally` прячет ошибки.
