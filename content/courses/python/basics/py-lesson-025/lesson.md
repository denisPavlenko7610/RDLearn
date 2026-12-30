# Таблицы CSV

Почти любая таблица из Excel, банка или склада приходит файлом **CSV**: строка на запись, запятая между столбцами. Просто, пока запятая не попадётся внутри названия.

## Архив Горизонта

Кай сверяет накладную Тимура. В накладной есть коробка «чай, мята». После ручного разбиения название заняло два столбца.

## Почему не split

Кажется, хватит `split(",")`? Проверим на коробке с чаем.

```python run
line = '"чай, мята",2'
print(line.split(","))
print(len(line.split(",")))
```

```text output
['"чай', ' мята"', '2']
3
```

Вышло три куска вместо двух. Кавычки в CSV защищают запятую внутри поля, а `split` о них не знает. Модуль `csv` знает.

```python run
import csv
from io import StringIO

stream = StringIO('"чай, мята",2\nкакао,5')
for row in csv.reader(stream):
    print(len(row), row)
```

```text output
2 ['чай, мята', '2']
2 ['какао', '5']
```

`StringIO` притворяется открытым файлом, но лежит в памяти: удобно для примеров.

```quiz py-q-169
Почему split(",") не годится для таких строк?
- [x] Запятая может быть внутри кавычек
- [ ] Он всегда удаляет заголовок
- [ ] CSV не содержит чисел
> Парсер должен учитывать кавычки и границы поля.
```

```predict py-q-558
Что выведет программа?
---
import csv
from io import StringIO

rows = list(csv.reader(StringIO('имя,"размер ""XL""",7')))
print(rows[0])
= ['имя', 'размер "XL"', '7']
> Кавычка внутри поля записывается двумя кавычками подряд. Снаружи кавычки — только защита, в значение они не входят.
```

## Столбцы по именам

`DictReader` берёт названия из первой строки и отдаёт каждую запись словарём.

```python run
import csv
from io import StringIO

stream = StringIO('name,count\n"чай, мята",2\nкакао,5')
for row in csv.DictReader(stream):
    print(row["name"], int(row["count"]) + 1)
```

```text output
чай, мята 3
какао 6
```

```fill py-q-170
Выбери пропущенную часть.
---
reader = csv.[[DictReader|writer]](stream)
> Используй csv.reader или DictReader, чтобы прочитать два поля вместо трёх.
```

```compare python
rows = list(csv.reader(stream))
=== javascript typescript
const rows = parse(text); // csv-parse/sync
> Здесь parse — функция внешней библиотеки.
=== java
var rows = CSVFormat.DEFAULT.parse(reader).getRecords();
> Здесь используется Apache Commons CSV.
=== csharp
using var reader = new CsvReader(input, CultureInfo.InvariantCulture);
> Здесь CsvReader — класс CsvHelper.
=== c cpp
/* C/C++: CSV-парсер читает поля с учётом кавычек */
> Парсер из библиотеки должен учитывать разделители внутри кавычек.
=== php
$row = fgetcsv($stream, 0, ",", '"', "");
> fgetcsv читает одну запись.
=== go
rows, err := csv.NewReader(input).ReadAll()
> encoding/csv читает записи и возвращает ошибку отдельно.
=== kotlin
val records = CSVFormat.DEFAULT.parse(reader).records
> На JVM здесь используется Apache Commons CSV.
=== swift
// Используй CSV-библиотеку для Foundation-приложения.
> В Foundation нет специализированного парсера CSV.
=== rust
let mut reader = csv::Reader::from_reader(input);
> Крейт csv даёт итератор записей.
```

```python run crash
import csv
from io import StringIO

stream = StringIO("name,count\nкакао,5")
total = 0
for row in csv.DictReader(stream):
    total += row["count"]
```

В CSV нет чисел: любое поле — **строка**. Превращай сам: `int(row["count"])`.

```quiz py-q-559
Чем `row["count"]` лучше, чем `row[1]`?
- [ ] Быстрее
- [ ] Сразу даёт число
- [x] Столбцы переставят местами — код продолжит работать
> И читать такую строку гораздо легче.
```

```predict py-q-560
Что выведет программа?
---
import csv
from io import StringIO

reader = csv.DictReader(StringIO("name,count\nкакао"))
print(next(reader))
= {'name': 'какао', 'count': None}
> Поля не хватило, и вместо него `None`. `next` берёт одну следующую запись.
```

## Точка с запятой и другие привычки

В странах, где дробную часть отделяют запятой, Excel разделяет столбцы точкой с запятой. Разделитель называют явно.

```python run
import csv
from io import StringIO

stream = StringIO("товар;цена\nкакао;4,50\nчай;3,00")
for row in csv.DictReader(stream, delimiter=";"):
    print(row["товар"], float(row["цена"].replace(",", ".")))
```

```text output
какао 4.5
чай 3.0
```

```quiz py-q-561
Все данные попали в один столбец с именем `товар;цена`. Что не так?
- [x] Не указан `delimiter=";"`
- [ ] Файл сломан
- [ ] Нужен `split`
> Первое, что делают с чужим CSV, — открывают и смотрят глазами на две строки.
```

```pairs
Соедини симптом с причиной.
первый столбец называется "\ufeffname" = Excel добавил метку в начало, нужна encoding="utf-8-sig"
вместо букв каша = другая кодировка, например cp1251
между строками пустые строки = при записи забыли newline=""
всё в одном столбце = другой разделитель
> Метку в начале называют BOM. `utf-8-sig` умеет её убрать.
```

## Записать таблицу

```python run
import csv
from io import StringIO

out = StringIO()
writer = csv.DictWriter(out, fieldnames=["name", "count"], lineterminator="\n")
writer.writeheader()
writer.writerow({"name": "чай, мята", "count": 2})
writer.writerows([{"name": 'размер "XL"', "count": 1}])
print(out.getvalue(), end="")
```

```text output
name,count
"чай, мята",2
"размер ""XL""",1
```

Кавычки `csv` расставил сам, и только там, где они нужны.

Теперь настоящий файл. Для `csv` его открывают с `newline=""`: переносами строк модуль занимается сам.

```python run
import csv
from pathlib import Path

path = Path("stock.csv")
with path.open("w", newline="", encoding="utf-8") as file:
    writer = csv.writer(file)
    writer.writerow(["name", "count"])
    writer.writerow(["чай, мята", 2])

with path.open(newline="", encoding="utf-8") as file:
    print(list(csv.DictReader(file)))
```

```text output
[{'name': 'чай, мята', 'count': '2'}]
```

```python run crash
import csv
from io import StringIO

writer = csv.DictWriter(StringIO(), fieldnames=["name"])
writer.writerow({"name": "чай", "colour": "зелёный"})
```

Лишнего столбца нет в `fieldnames`, и модуль не стал молча терять данные.

```order
Собери запись таблицы.
1. with path.open("w", newline="", encoding="utf-8") as file:
2.     writer = csv.DictWriter(file, fieldnames=["name"])
3.     writer.writeheader()
4.     writer.writerows(items)
> Открыли, назвали столбцы, записали заголовок, потом строки.
```

```bug
Коллега собирает CSV сам. На какой строке данных всё сломается?
---
rows = [
    "какао,5",
    "чай,2",
    "чай, мята,2",  <-
]
print("\n".join(rows))
> Запятая без кавычек разрежет название. Поэтому пишут через `csv.writer`.
```

## Строка с ошибкой

В чужой таблице обязательно найдётся пустое количество или слово вместо числа. Не роняй всю загрузку: запомни номер строки и иди дальше.

```python run
import csv
from io import StringIO

def read_stock(stream):
    good, bad = [], []
    for number, row in enumerate(csv.DictReader(stream), start=2):
        text = (row["count"] or "").strip()
        if text.isdigit():
            good.append((row["name"], int(text)))
        else:
            bad.append(f"строка {number}: количество {row['count']!r}")
    return good, bad

good, bad = read_stock(StringIO("name,count\nкакао,5\nчай,\nсоль,две"))
print(good)
print(bad)
```

```text output
[('какао', 5)]
["строка 3: количество ''", "строка 4: количество 'две'"]
```

```quiz py-q-562
Почему счёт начинается с двух?
- [ ] Так принято в Python
- [ ] Ошибка
- [x] Первая строка файла — заголовок, данные идут со второй
> Человек откроет файл и сразу попадёт на нужную строку.
```

## Накладная Тимура

Кай сверяет две таблицы: что заказали и что приехало.

```python run
import csv
from io import StringIO

ordered = StringIO('name,count\n"чай, мята",2\nкакао,5\nсоль,1')
arrived = StringIO('name,count\nкакао,4\n"чай, мята",2\nперец,3')

def load(stream):
    return {row["name"]: int(row["count"]) for row in csv.DictReader(stream)}

want, got = load(ordered), load(arrived)

out = StringIO()
writer = csv.writer(out, lineterminator="\n")
writer.writerow(["name", "ordered", "arrived", "difference"])
for name in sorted(want.keys() | got.keys()):
    a, b = want.get(name, 0), got.get(name, 0)
    if a != b:
        writer.writerow([name, a, b, b - a])
print(out.getvalue(), end="")
```

```text output
name,ordered,arrived,difference
какао,5,4,-1
перец,0,3,3
соль,1,0,-1
```

Коробка «чай, мята» больше не разваливается и сошлась, поэтому в отчёт не попала.

```quiz py-q-563
Когда вместо `csv` берут `pandas`?
- [x] Когда таблицу нужно считать, группировать и соединять
- [ ] Всегда
- [ ] Когда в файле есть кавычки
> Прочитать и переложить строки хватает `csv`. О `pandas` есть целый курс.
```

```work
Excel и точка с запятой
Файл из русского Excel разделяет столбцы точкой с запятой, числа пишет через запятую, а в начале прячет невидимый знак. Спасают `delimiter=";"` и `encoding="utf-8-sig"`. Узнают об этом обычно на первом же настоящем файле.
```

## Что запомнить

- Не режь CSV через `split`: запятая может быть внутри кавычек.
- `DictReader` даёт словари по заголовку, `DictWriter` записывает их обратно.
- Все поля — строки. Числа превращай сам.
- Файл открывай с `newline=""` и кодировкой. Для файлов из Excel пригодится `utf-8-sig`.
- Разделитель бывает `;`: посмотри на файл глазами.
- Плохую строку назови по номеру, а не роняй всю загрузку.
