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

```walk
try:
    value = 10 / 0
    print("посчитал")
finally:
    print("уборка")
print("дальше")
---
Вошли в `try`
> 1
Ошибка: третья строка пропущена
> 2
Уборка выполняется в любом случае
> 4-5
Ошибку никто не поймал, она летит дальше. Последней строки не будет
> 6
```

```predict py-q-659
Что выведет программа?
---
def go():
    try:
        return "ответ"
    finally:
        print("уборка")

print(go())
= уборка
= ответ
> Сначала уборка, и только потом ответ отдают наружу.
```

```predict py-q-660
Что выведет программа?
---
for n in [1, 2, 3]:
    try:
        if n == 2:
            continue
        print(n)
    finally:
        print("-")
= 1
= -
= -
= 3
= -
> `continue` и `break` тоже не проскочат мимо `finally`. Поэтому чёрточек три.
```

Все четыре части вместе идут в таком порядке.

```python run
def load(raw):
    try:
        value = int(raw)
    except ValueError:
        print("плохо")
    else:
        print("хорошо:", value)
    finally:
        print("закрыл")

load("5")
load("x")
```

```text output
хорошо: 5
закрыл
плохо
закрыл
```

```pairs
Соедини блок с тем, когда он выполнится.
try = всегда, до первой ошибки
except = если случилась ошибка названного вида
else = если ошибки не было
finally = в любом случае, последним
> `except` и `else` вместе не сработают никогда.
```

```quiz py-q-661
Файл открывают через `with`. Нужен ли ещё `finally`?
- [x] Нет, `with` уже закроет файл сам
- [ ] Да
- [ ] Только для записи
> `finally` пишут, когда готового менеджера нет.
```

```bug
Если `connect` не удался, падает и уборка: `NameError`. Где ошибка?
---
try:
    link = connect()  <-
    send(link)
finally:
    link.close()
> Захват не удался, и имени `link` нет. `link = connect()` ставят **до** `try`.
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

Без `from` Python тоже покажет обе ошибки, но напишет «при обработке одной случилась другая». С `from` связь честная: вторая возникла **из-за** первой.

```python run crash
def load(raw):
    try:
        return int(raw)
    except ValueError as error:
        raise RuntimeError("смена 14 не загружена") from error

load("x")
```

```text
Traceback (most recent call last):
  File "main.py", line 3, in load
    return int(raw)
ValueError: invalid literal for int() with base 10: 'x'

The above exception was the direct cause of the following exception:

Traceback (most recent call last):
  File "main.py", line 7, in <module>
    load("x")
RuntimeError: смена 14 не загружена
```

```quiz py-q-662
В каком порядке это читать?
- [ ] Только нижнюю
- [x] Нижняя говорит, что не получилось, верхняя — почему
- [ ] Только верхнюю
> Обе важны. Человеку показывают нижнюю, в журнал пишут всё.
```

```fill py-q-663
Внутренняя причина только запутает читателя. Как её скрыть?
---
try:
    int("x")
except ValueError:
    raise RuntimeError("нужен номер смены") from [[None|error|False]]
> `from None` убирает первую ошибку из вывода. Делай так, только если причина и правда ничего не добавит.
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

## Дописать подробность

Иногда менять вид ошибки не нужно, хочется лишь добавить, на каких данных всё случилось. Для этого есть `add_note`.

```python run
rows = ["12", "7", "семь"]

def total(rows):
    result = 0
    for number, row in enumerate(rows, start=1):
        try:
            result += int(row)
        except ValueError as error:
            error.add_note(f"строка {number} отчёта")
            raise
    return result

try:
    total(rows)
except ValueError as error:
    print(type(error).__name__)
    print(error.__notes__)
```

```text output
ValueError
['строка 3 отчёта']
```

В сообщении о падении заметка напечатается последней строкой.

```quiz py-q-664
Чем `raise` лучше, чем `raise error`?
- [x] Он пробрасывает ту же ошибку и не добавляет лишнего места в след
- [ ] Ничем
- [ ] Быстрее
> И короче. Работает только внутри `except`.
```

## Несколько ошибок сразу

Проверяя анкету, лучше показать все ошибки, а не первую. Их собирают в группу.

```python run
def check(form):
    errors = []
    if not form.get("name"):
        errors.append(ValueError("нет имени"))
    if form.get("shift", 0) < 1:
        errors.append(ValueError("смена от 1"))
    if errors:
        raise ExceptionGroup("анкета не принята", errors)

try:
    check({"shift": 0})
except* ValueError as group:
    print(len(group.exceptions))
    for error in group.exceptions:
        print("-", error)
```

```text output
2
- нет имени
- смена от 1
```

`except*` со звёздочкой разбирает группу. Сам ты её встретишь чаще всего при одновременной работе: там могут упасть сразу несколько задач.

```quiz py-q-665
Когда группа не нужна?
- [ ] Всегда нужна
- [ ] Когда ошибок больше двух
- [x] Когда хватит вернуть обычный список проблем
> Для анкеты часто проще функция, которая возвращает список текстов.
```

## Откат

Начали менять — случилась ошибка — верни как было. Это и есть откат.

```python run
stock = {"фильтр": 5, "лампа": 2}

def move(order):
    before = dict(stock)
    try:
        for name, count in order.items():
            if stock[name] < count:
                raise ValueError(f"{name}: не хватает")
            stock[name] -= count
    except Exception:
        stock.clear()
        stock.update(before)
        raise

try:
    move({"фильтр": 3, "лампа": 9})
except ValueError as error:
    print(error)
print(stock)
```

```text output
лампа: не хватает
{'фильтр': 5, 'лампа': 2}
```

```quiz py-q-666
Почему здесь `except Exception`, хотя обычно так не делают?
- [ ] Так короче
- [ ] Это ошибка урока
- [x] Вернуть данные нужно при любой ошибке, и она пробрасывается дальше
> Широкий `except` честен, если заканчивается `raise`.
```

```quiz py-q-667
Чем не подошёл бы `finally`?
- [ ] Подошёл бы
- [x] Он сработал бы и при успехе и отменил бы удачный заказ
- [ ] Он не видит `stock`
> Уборка — в `finally`, отмена — в `except`.
```

## Почему не загрузилась смена

Соберём загрузку, в которой понятно и что не вышло, и почему.

```python run
import json

class ShiftError(Exception):
    pass

files = {
    "14.json": '{"crew": ["Рен", "Мира"]}',
    "15.json": '{"crew": ["Рен",}',
    "16.json": '{"team": []}',
}

def load_shift(number):
    name = f"{number}.json"
    try:
        crew = json.loads(files[name])["crew"]
    except KeyError as error:
        raise ShiftError(f"смена {number}: нет {error}") from error
    except json.JSONDecodeError as error:
        raise ShiftError(f"смена {number}: файл испорчен") from error
    return crew

for number in [14, 15, 16, 17]:
    try:
        print(number, load_shift(number))
    except ShiftError as error:
        print(error, "|", type(error.__cause__).__name__)
```

```text output
14 ['Рен', 'Мира']
смена 15: файл испорчен | JSONDecodeError
смена 16: нет 'crew' | KeyError
смена 17: нет '17.json' | KeyError
```

```quiz py-q-668
Чем этот отчёт лучше фразы «не удалось загрузить смену»?
- [x] Видно, какая смена и что именно с ней не так
- [ ] Он длиннее
- [ ] Ничем
> А полная причина лежит в `__cause__` и попадёт в журнал.
```

## Что запомнить

- Порядок: `try`, `except`, `else`, `finally`. Уборка идёт последней, даже после `return`.
- Захват ресурса пиши до `try`.
- `raise Новая(...) from error` связывает причину и следствие, `from None` прячет причину.
- `error.add_note(...)` дописывает подробность.
- Откат делают в `except`, а потом `raise`.
