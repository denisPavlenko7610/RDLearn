# Таблица вместо цикла

**pandas** это библиотека Python для таблиц. Открыл файл одной строкой, и дальше спрашиваешь у таблицы целиком, а не у каждой строки по очереди.

## Архив Горизонта

Городских роботов считали по старинке: дежурный шёл по ангару и загибал пальцы. Пальцев десять, роботов тоже десять. Когда купят одиннадцатого, дежурному обещали новую методику.

## Файл стал таблицей

```pandas run
import pandas as pd

robots = pd.read_csv("robots.csv")
print(robots.head(3))
```

```text output
  robot     kind  year  battery  hours district
0  Р-01  грузчик  2027       89   7379     Сады
1  Р-02  уборщик  2029       43   4217    Центр
2  Р-03   курьер  2030       85   7765    Центр
```

- `pd` это общепринятое короткое имя pandas. Так пишут все, и ты пиши.
- **`read_csv`** читает файл, где значения разделены запятыми.
- **DataFrame** это сама таблица. `head(3)` показывает три первые строки, без числа пять.
- Слева у строк стоят номера. Это **индекс**, он не из файла: pandas добавил его сам.

```walk
import pandas as pd
robots = pd.read_csv("robots.csv")
print(robots.shape)
print(robots["battery"].mean())
---
Подключаем библиотеку под коротким именем.
> 1
Файл лежит рядом с программой, поэтому хватает имени.
> 2
`shape` отвечает парой: сколько строк и сколько столбцов.
> 3
Берём один столбец и просим его среднее. Цикл не нужен: столбец умеет считать сам.
> 4
```

## Первое знакомство

С незнакомым файлом здороваются тремя вопросами: сколько, какие столбцы, что внутри.

```pandas run
import pandas as pd

robots = pd.read_csv("robots.csv")
print(robots.shape)
print(list(robots.columns))
print(robots.dtypes)
```

```text output
(10, 6)
['robot', 'kind', 'year', 'battery', 'hours', 'district']
robot         str
kind          str
year        int64
battery     int64
hours       int64
district      str
dtype: object
```

У каждого столбца один **тип**: `str` текст, `int64` целые числа, `float64` дробные. Если в столбце с ценами вдруг `str`, значит, туда попал мусор.

```quiz da-q-011
`robots.shape` ответил `(10, 6)`. Что это значит?
- [x] 10 строк и 6 столбцов
- [ ] 10 столбцов и 6 строк
- [ ] 10 заполненных и 6 пустых клеток
> Сначала всегда строки, потом столбцы. Порядок пригодится и в NumPy.
```

```fill da-q-012
Нужны пять последних строк таблицы.
---
print(robots.[[tail()|last(5)|head(-5)]])
> `head` смотрит в начало, `tail` в конец. Без числа обе показывают пять строк.
```

```compare python
import csv

with open("robots.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
total = sum(int(row["battery"]) for row in rows)
print(total / len(rows))
=== csharp
var average = File.ReadLines("robots.csv").Skip(1)
    .Select(line => int.Parse(line.Split(',')[3]))
    .Average();
> LINQ идёт по строкам. Номер столбца `3` приходится помнить самому.
=== javascript
const rows = text.trim().split('\n').slice(1).map(line => line.split(','));
const average = rows.reduce((sum, row) => sum + Number(row[3]), 0) / rows.length;
> Всё руками: разрезать, превратить в числа, сложить.
=== typescript
const rows: string[][] = text.trim().split('\n').slice(1).map(line => line.split(','));
const average = rows.reduce((sum, row) => sum + Number(row[3]), 0) / rows.length;
> Как в JavaScript: типы не знают, что в файле лежит число.
=== java
double average = Files.readAllLines(Path.of("robots.csv")).stream().skip(1)
    .mapToInt(line -> Integer.parseInt(line.split(",")[3])).average().orElse(0);
> Поток строк, как в LINQ.
=== kotlin
val average = File("robots.csv").readLines().drop(1)
    .map { it.split(",")[3].toInt() }.average()
> Коротко, но всё ещё построчно. Есть и своя библиотека таблиц, Kotlin DataFrame.
=== swift
let table = try DataFrame(contentsOfCSVFile: url)
let average = table["battery", Int.self].mean()
> TabularData от Apple. Название `DataFrame` пришло из мира анализа данных.
=== go
rows, _ := csv.NewReader(file).ReadAll()
total := 0
for _, row := range rows[1:] {
    value, _ := strconv.Atoi(row[3])
    total += value
}
> Только цикл, зато видно каждый шаг.
=== rust
let table = CsvReadOptions::default().try_into_reader_with_file_path(Some("robots.csv".into()))?.finish()?;
let average = table.column("battery")?.i64()?.mean();
> Библиотека Polars. Она есть и для Python, пишут её на Rust.
=== cpp
std::getline(file, line);
while (std::getline(file, line)) total += std::stoi(split(line, ',')[3]);
> Готовой таблицы в стандарте нет, `split` тоже пишешь сам.
=== php
$rows = array_map('str_getcsv', array_slice(file('robots.csv'), 1));
$average = array_sum(array_column($rows, 3)) / count($rows);
> `array_column` достаёт столбец по номеру.
=== c
while (fgets(line, sizeof line, file)) {
    int battery;
    if (sscanf(line, "%*[^,],%*[^,],%*[^,],%d", &battery) == 1) { total += battery; count++; }
}
> Четвёртое поле достаём образцом `sscanf`. Пустые клетки такой код уже не переживёт.
```

```work
Где в этом живут аналитики
Чаще всего pandas открывают в **блокноте Jupyter**: код разбит на клетки, под каждой виден результат. Тот же код пишут и обычным файлом, когда расчёт нужно запускать каждую ночь. Здесь в уроках всё как в файле: чтобы увидеть таблицу, её печатают через `print`. Поставить у себя: `pip install pandas matplotlib`.
```

## Что запомнить

- `pd.read_csv` превращает файл в DataFrame.
- Знакомство: `shape`, `columns`, `dtypes`, `head()`.
- Столбец считает сам: `mean()`, `sum()`, `max()`.
