# Даты и время

Срок сдачи, ночная смена, возраст записи в журнале: программы всё время считают время. В C# для этого есть готовые типы, и не нужно помнить, сколько дней в феврале.

## Архив Горизонта

Иона выдаёт книги по бумажным карточкам и считает сроки на пальцах. На стыке месяцев пальцы ошибаются.

## Дата, которая умеет считать

`DateOnly` хранит день без времени суток.

```csharp run
DateOnly taken = new DateOnly(2026, 2, 20);
DateOnly due = taken.AddDays(14);

Console.WriteLine(due.ToString("yyyy-MM-dd"));
Console.WriteLine(due.DayOfWeek);
```

```text output
2026-03-06
Friday
```

Конец месяца и високосный год учтены сами:

```text
20.02  ●  взяли книгу
       │  8 дней
28.02  ●  конец февраля
       │  6 дней
06.03  ●  срок возврата
```

`AddDays` не меняет `taken`, а возвращает новую дату. Результат нужно сохранить.

```predict csj-q-041
Что выведет программа?
---
DateOnly start = new DateOnly(2026, 12, 31);
start.AddDays(1);
Console.WriteLine(start.Year);
= 2026
> `AddDays` вернул новую дату, но её никуда не записали. `start` осталась прежней.
```

## Какой тип взять

| Тип | Что хранит | Пример |
|---|---|---|
| `DateOnly` | день | срок возврата книги |
| `TimeOnly` | время суток | смена с 22:00 |
| `DateTime` | день и время | когда пришла заявка |
| `TimeSpan` | длительность | ремонт занял 3 часа |

Первые три отвечают на вопрос «когда», а `TimeSpan` — «сколько».

## Сколько прошло

Разность двух `DateTime` — это уже `TimeSpan`.

```csharp run
DateTime start = new DateTime(2026, 12, 28, 22, 30, 0);
DateTime end = new DateTime(2026, 12, 29, 1, 15, 0);
TimeSpan spent = end - start;

Console.WriteLine($"{spent.Hours} h {spent.Minutes} min");
Console.WriteLine(spent.TotalMinutes);
```

```text output
2 h 45 min
165
```

У длительности есть два похожих набора свойств:

| Свойство | Что значит | Для 2 ч 45 мин |
|---|---|---|
| `Minutes` | только часть «минуты» | 45 |
| `TotalMinutes` | вся длительность в минутах | 165 |

```quiz csj-q-042
Ремонт длился ровно 2 часа. Что покажет `spent.Minutes`?
- [ ] 120
- [x] 0
- [ ] 2
> `Minutes` — остаток минут после целых часов. Все минуты даёт `TotalMinutes`.
```

Даты без времени вычитают через номер дня: `due.DayNumber - today.DayNumber`.

## Дата из строки

Люди и файлы отдают даты текстом. `05.03` в одной стране — пятое марта, в другой — третье мая, поэтому формат называют явно.

```csharp run
using System.Globalization;

string[] records = { "05.03.2026", "31.02.2026" };

foreach (string record in records)
{
    if (DateOnly.TryParseExact(record, "dd.MM.yyyy", CultureInfo.InvariantCulture, DateTimeStyles.None, out DateOnly date))
        Console.WriteLine(date.ToString("yyyy-MM-dd"));
    else
        Console.WriteLine($"Bad date: {record}");
}
```

```text output
2026-03-05
Bad date: 31.02.2026
```

Разбор по частям:

1. `record` — строка, которую читают.
2. `"dd.MM.yyyy"` — день, месяц и год. Большие `MM` — месяц, маленькие `mm` — минуты.
3. `CultureInfo.InvariantCulture` — одинаковые правила на любом компьютере.
4. `out` — сюда попадёт дата, если строка подошла.

## Что сегодня

`DateTime.Now` берёт часы компьютера, и результат каждый день разный. В заданиях «сегодня» задано переменной: так программу можно проверить. В настоящих проектах поступают так же.

```compare csharp
var start = new DateOnly(2024, 2, 28);
int day = start.AddDays(1).Day;
=== python
from datetime import date, timedelta
day = (date(2024, 2, 28) + timedelta(days=1)).day
> Календарный расчёт учитывает високосный год: за 28 февраля 2024 года следует 29 февраля.
=== javascript
const date = new Date(Date.UTC(2024, 1, 28));
date.setUTCDate(date.getUTCDate() + 1);
const day = date.getUTCDate();
> JavaScript `Date` хранит момент времени. Здесь используются методы UTC, а C# `DateOnly` представляет календарную дату без времени.
=== typescript
const date = new Date(Date.UTC(2024, 1, 28));
date.setUTCDate(date.getUTCDate() + 1);
const day: number = date.getUTCDate();
> C# `DateOnly` представляет календарную дату. У JavaScript `Date`, используемого в TypeScript, январю соответствует индекс 0.
=== java
var start = java.time.LocalDate.of(2024, 2, 28);
int day = start.plusDays(1).getDayOfMonth();
> Календарный расчёт учитывает високосный год: за 28 февраля 2024 года следует 29 февраля.
=== cpp
auto start = std::chrono::sys_days{std::chrono::year{2024}/2/28};
auto next = std::chrono::year_month_day{start + std::chrono::days{1}};
unsigned day = unsigned(next.day());
> Календарный расчёт учитывает високосный год: за 28 февраля 2024 года следует 29 февраля.
=== c
struct tm date = {0};
date.tm_year = 2024 - 1900;
date.tm_mon = 1;
date.tm_mday = 28 + 1;
date.tm_isdst = -1;
mktime(&date);
int day = date.tm_mday;
> В C `mktime` нормализует компоненты локальной даты и времени. C# `DateOnly.AddDays` работает с календарной датой напрямую.
=== php
$start = new DateTimeImmutable("2024-02-28", new DateTimeZone("UTC"));
$day = (int)$start->modify("+1 day")->format("j");
> Календарный расчёт учитывает високосный год: за 28 февраля 2024 года следует 29 февраля.
=== go
start := time.Date(2024, time.February, 28, 0, 0, 0, 0, time.UTC)
day := start.AddDate(0, 0, 1).Day()
> Календарный расчёт учитывает високосный год: за 28 февраля 2024 года следует 29 февраля.
=== kotlin
val start = java.time.LocalDate.of(2024, 2, 28)
val day = start.plusDays(1).dayOfMonth
> Календарный расчёт учитывает високосный год: за 28 февраля 2024 года следует 29 февраля.
=== swift
var calendar = Calendar(identifier: .gregorian)
calendar.timeZone = TimeZone(secondsFromGMT: 0)!
let start = calendar.date(from: DateComponents(year: 2024, month: 2, day: 28))!
let next = calendar.date(byAdding: .day, value: 1, to: start)!
let day = calendar.component(.day, from: next)
> Календарный расчёт учитывает високосный год: за 28 февраля 2024 года следует 29 февраля.
=== rust
use chrono::{Datelike, NaiveDate};
let start = NaiveDate::from_ymd_opt(2024, 2, 28).unwrap();
let day = start.succ_opt().unwrap().day();
> Rust использует внешнюю библиотеку `chrono`. В C# `DateOnly` входит в стандартную библиотеку.
```

```work
Хранят в UTC, показывают по-местному
Сервер в одном поясе, пользователь в другом, а два раза в год ещё и переводят часы. Поэтому момент события записывают в UTC, а в местное время переводят на экране. День рождения наоборот моментом не является: для него берут `DateOnly`, иначе у соседа по карте он съедет на день.
--- csharp
DateTimeOffset createdAt = DateTimeOffset.UtcNow;
DateOnly birthday = new(1995, 4, 12);
```

## Что запомнить

- `Add…` возвращает новое значение, старое не меняется.
- `TotalMinutes` — вся длительность, `Minutes` — только остаток.
- Формат даты из строки называют явно.
