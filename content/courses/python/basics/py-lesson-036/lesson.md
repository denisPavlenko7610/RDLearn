# Обработка ошибок

Научим программу переживать плохие данные и отвечать понятно, а не падать.

## Архив Горизонта

Датчик прислал вместо числа слово «ошибка». Отчёт за всю ночь оборвался на этой строке.

## try и except

```python run
for raw in ["12", "ошибка"]:
    try:
        print(int(raw) * 2)
    except ValueError:
        print("не число:", raw)
```

```text output
24
не число: ошибка
```

Ошибка во время выполнения называется **исключением**. `try` отмечает код, где оно возможно. `except ValueError` говорит, что делать именно с этим видом. Если исключения не было, блок `except` пропускается.

Остаток блока `try` после места ошибки не выполняется.

```quiz py-q-192
В try три строки, исключение возникло во второй. Что будет с третьей?
- [x] Она не выполнится
- [ ] Она выполнится после except
- [ ] Она выполнится перед except
> Управление сразу переходит в подходящий except.
```

```walk
try:
    number = int("ошибка")
    print(number * 2)
except ValueError:
    print("не число")
print("идём дальше")
---
Вошли в `try`
> 1
`int` не справился: возникло исключение. Третья строка пропущена
> 2
Вид подошёл, выполняем ответ
> 4-5
Программа жива
> 6
```

```predict py-q-641
Что выведет программа?
---
try:
    print("раз")
    int("x")
    print("два")
except ValueError:
    print("три")
print("четыре")
= раз
= три
= четыре
> «Два» пропало: всё после места ошибки в `try` не выполняется.
```

```predict py-q-642
Что выведет программа?
---
try:
    print(int("7"))
except ValueError:
    print("плохо")
print("готово")
= 7
= готово
> Ошибки не было, блок `except` пропущен.
```

```pairs
Соедини строку с ошибкой, которую она вызовет.
int("семь") = ValueError
{"a": 1}["b"] = KeyError
[1, 2][5] = IndexError
"2" + 2 = TypeError
10 / 0 = ZeroDivisionError
> `ValueError` — тип верный, а значение негодное. `TypeError` — сам тип не подходит.
```

```python run crash
print("2" + 2)
```

Последняя строка сообщения всегда начинается с вида ошибки. Именно его пишут после `except`.

```quiz py-q-643
Как узнать, какой вид ошибки ловить?
- [x] Сломать нарочно и прочитать последнюю строку сообщения
- [ ] Угадать
- [ ] Поймать все сразу
> Ещё вид ошибки называет документация функции.
```

## Разные ошибки — разные ответы

```python run
def load(name, files):
    try:
        return int(files[name])
    except KeyError:
        return "нет файла"
    except ValueError:
        return "плохой формат"

files = {"a.txt": "7", "b.txt": "семь"}
for name in ["a.txt", "b.txt", "c.txt"]:
    print(load(name, files))
```

```text output
7
плохой формат
нет файла
```

Блоков `except` может быть несколько, выполняется первый подходящий. Так «файла нет» и «в файле мусор» получают разные ответы. С настоящими файлами отсутствие даёт `FileNotFoundError`.

Голый `except:` и `except Exception:` без причины ловят и твои опечатки: программа молчит, а ошибка остаётся. Называй конкретный вид.

Один ответ на несколько видов записывают в скобках, а подробности берут через `as`.

```python run
def parse(raw):
    try:
        return 100 / int(raw)
    except (ValueError, ZeroDivisionError) as error:
        return f"пропуск: {type(error).__name__}"

for raw in ["4", "x", "0"]:
    print(parse(raw))
```

```text output
25.0
пропуск: ValueError
пропуск: ZeroDivisionError
```

```predict py-q-644
Что выведет программа?
---
def ask(data, key):
    try:
        return data[key]
    except LookupError:
        return "нет такого"

print(ask({"a": 1}, "b"))
print(ask([1, 2], 9))
= нет такого
= нет такого
> `LookupError` — общий предок для `KeyError` и `IndexError`. `except` ловит и наследников.
```

```bug
Ответ «неверное число» не появится никогда. Где ошибка?
---
try:
    value = int("x")
except Exception:  <-
    print("что-то не так")
except ValueError:
    print("неверное число")
> Общий вид стоит первым и забирает всё. Точные виды пишут выше общих.
```

```python run
def total(prices):
    try:
        return sum(prics)
    except Exception:
        return 0

print(total([10, 20]))
```

```text output
0
```

Опечатка в имени дала `NameError`, а широкий `except` превратил её в тихий ноль. Такую ошибку ищут неделями.

```quiz py-q-645
Чем плох `except: pass`?
- [ ] Так нельзя написать
- [x] Ошибка случилась, а никто о ней не узнает
- [ ] Работает медленно
> Если глушишь, напиши рядом, почему это нормально.
```

## else — только если всё получилось

```python run
try:
    value = int("5")
except ValueError:
    print("плохо")
else:
    print("можно считать:", value + 1)
```

```text output
можно считать: 6
```

Код в `else` выполняется, когда в `try` не было исключения. Так в `try` остаётся только то, что действительно может сломаться.

```fill py-q-193
Поймай ошибку превращения строки в число.
---
try:
    count = int(text)
except [[ValueError|KeyError|IndexError]]:
    count = 0
> int("abc") вызывает ValueError: значение не подходит.
```

```compare python
try:
    value = int(raw)
except ValueError:
    value = 0
=== javascript typescript
let value = Number(raw);
if (Number.isNaN(value)) value = 0;
> Number не бросает исключение, а возвращает NaN; для своих ошибок есть try/catch.
=== java
try { value = Integer.parseInt(raw); }
catch (NumberFormatException e) { value = 0; }
> Вместо except пишут catch с типом в скобках.
=== csharp
if (!int.TryParse(raw, out value)) value = 0;
> Для разбора есть TryParse без исключения; try/catch тоже есть.
=== c cpp
try { value = std::stoi(raw); }
catch (const std::invalid_argument&) { value = 0; }
> В C исключений нет: проверяют результат strtol.
=== php
$value = filter_var($raw, FILTER_VALIDATE_INT);
if ($value === false) { $value = 0; }
> Функция возвращает false вместо исключения.
=== go
value, err := strconv.Atoi(raw)
if err != nil { value = 0 }
> Ошибка — обычное возвращаемое значение.
=== kotlin
val value = raw.toIntOrNull() ?: 0
> toIntOrNull даёт null вместо исключения.
=== swift
let value = Int(raw) ?? 0
> Int(raw) возвращает опциональное значение.
=== rust
let value: i32 = raw.parse().unwrap_or(0);
> parse возвращает Result, исключений нет.
```

## Найди ошибку

```python run crash
try:
    values = [1, 2]
    print(values[5])
except ValueError:
    print("пойман")
```

Возникает `IndexError`, а ловится `ValueError`. Назови в `except` тот вид, который действительно возникает.

```work
except: pass
Самые дорогие две строки в Python. Ошибка была, следа нет, и программа неделю делает вид, что работает. Ловят только то, что умеют исправить, и всегда по имени. Остальное пусть долетит до журнала.
```

## Маленький try

В `try` клади только ту строку, которая может сломаться. Тогда не поймаешь чужого.

```python run
def cost(raw, prices):
    try:
        count = int(raw)
    except ValueError:
        return "количество не число"
    return count * prices["болт"]

print(cost("3", {"болт": 5}))
print(cost("три", {"болт": 5}))
```

```text output
15
количество не число
```

Если в `prices` не окажется болта, `KeyError` честно покажет себя, а не спрячется под чужим ответом.

```fill py-q-646
Код после удачного разбора хочется отделить. Что вставить?
---
try:
    count = int("5")
except ValueError:
    print("не число")
[[else|finally|except]]:
    print(count * 2)
> `else` выполнится, только если ошибки не было.
```

## Спросить или попробовать

Можно сначала проверить, а можно попробовать и поймать. В Python чаще пробуют.

```python run
prices = {"болт": 5}

if "гайка" in prices:
    print(prices["гайка"])
else:
    print("нет цены")

try:
    print(prices["гайка"])
except KeyError:
    print("нет цены")

print(prices.get("гайка", "нет цены"))
```

```text output
нет цены
нет цены
нет цены
```

```quiz py-q-647
Почему для файлов «попробовать» надёжнее, чем «спросить»?
- [x] Между проверкой и открытием файл могут удалить
- [ ] `exists` часто ошибается
- [ ] Так меньше строк
> Проверка устаревает сразу. А попытка либо удалась, либо нет.
```

```predict py-q-648
Что выведет программа?
---
def to_int(text, default=0):
    try:
        return int(text)
    except (ValueError, TypeError):
        return default

print(to_int("42"), to_int("x"), to_int(None, -1))
= 42 0 -1
> `int(None)` — это уже `TypeError`, поэтому в скобках оба вида.
```

## Повторить попытку

Связь пропадает и возвращается. Попробуем несколько раз, но не бесконечно.

```python run
answers = iter([None, None, "21"])

def ask_sensor():
    answer = next(answers)
    if answer is None:
        raise ConnectionError("нет ответа")
    return int(answer)

def read(attempts=3):
    for attempt in range(1, attempts + 1):
        try:
            return ask_sensor()
        except ConnectionError as error:
            print(f"попытка {attempt}: {error}")
    return None

print("ответ:", read())
```

```text output
попытка 1: нет ответа
попытка 2: нет ответа
ответ: 21
```

```quiz py-q-649
Почему здесь ловят `ConnectionError`, а не `Exception`?
- [ ] `Exception` не ловит обрыв
- [x] Повторять есть смысл только при обрыве связи
- [ ] Так короче
> Опечатку в коде не исправит и сотая попытка.
```

```order
Собери повтор с ограничением.
1. for attempt in range(3):
2.     try:
3.         data = load()
4.     except ConnectionError:
5.         continue
6.     break
> Удалось — выходим через `break`, нет — на следующий круг.
```

## Отчёт за ночь

Одна плохая строка больше не обрывает отчёт. Плохие считаем и показываем отдельно.

```python run
night = ["21", "22", "ошибка", "", "19", "нет связи"]

values = []
broken = []
for number, raw in enumerate(night, start=1):
    try:
        value = int(raw)
    except ValueError:
        broken.append(f"{number}: {raw!r}")
    else:
        values.append(value)

if values:
    print(f"среднее {sum(values) / len(values):.1f} по {len(values)} замерам")
if broken:
    print("не разобраны", ", ".join(broken))
```

```text output
среднее 20.7 по 3 замерам
не разобраны 3: 'ошибка', 4: '', 6: 'нет связи'
```

```quiz py-q-650
Зачем показывать плохие строки, если отчёт и так посчитался?
- [ ] Чтобы отчёт был длиннее
- [ ] Без этого программа упадёт
- [x] Чтобы увидеть, что датчик ломается, и не верить среднему вслепую
> Пережить ошибку и скрыть ошибку — разные вещи.
```

## Что запомнить

- Несколько видов пишут в скобках: `except (ValueError, TypeError) as error`.
- Точные виды — выше общих. `except` ловит и наследников.
- В `try` держи одну опасную строку, остальное — в `else`.
- Широкий `except` прячет твои же опечатки.
- Повторяй только то, что может исправиться само, и не бесконечно.
