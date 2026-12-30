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

## Что запомнить

- `except` называет конкретный вид исключения.
- Разные причины получают разные ответы.
- `else` выполняется только без ошибок.
