# Таблицы CSV

Цель — читать и записывать поля с запятыми и кавычками.

## Архив Горизонта

Кай сверяет накладную Тимура. В накладной есть коробка «чай, мята». После ручного разбиения название заняло два столбца.

## Запятая внутри названия

```python run
import csv
from io import StringIO

stream = StringIO('name,count\n"чай, мята",2')
for row in csv.DictReader(stream):
    print(row["name"], int(row["count"]))
```

```text output
чай, мята 2
```

CSV хранит строки таблицы. В выбранном варианте запятая разделяет поля, а кавычки защищают запятую внутри поля. Внутренние кавычки удваиваются. DictReader берёт имена столбцов из заголовка и возвращает значения как строки. StringIO ведёт себя как текстовый поток в памяти. При работе с реальным файлом открывай его с newline="" и явной кодировкой.

```quiz py-q-169
Почему split(",") не годится для таких строк?
- [x] Запятая может быть внутри кавычек
- [ ] Он всегда удаляет заголовок
- [ ] CSV не содержит чисел
> Парсер должен учитывать кавычки и границы поля.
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

```fill py-q-170
Выбери пропущенную часть.
---
reader = csv.[[DictReader|writer]](stream)
> Используй csv.reader или DictReader, чтобы прочитать два поля вместо трёх.
```

## Найди ошибку

```python run
line = '"чай, мята",2'
print(len(line.split(",")))
```

```text output
3
```

Используй csv.reader или DictReader, чтобы прочитать два поля вместо трёх.

```work
Excel и точка с запятой
Файл из русского Excel разделяет столбцы точкой с запятой, числа пишет через запятую, а в начале прячет невидимый знак. Спасают `delimiter=";"` и `encoding="utf-8-sig"`. Узнают об этом обычно на первом же настоящем файле.
```

## Что запомнить

- Парсер должен учитывать кавычки и границы поля.
