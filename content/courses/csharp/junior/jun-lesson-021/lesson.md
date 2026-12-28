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

## Что запомнить

- `Add…` возвращает новое значение, старое не меняется.
- `TotalMinutes` — вся длительность, `Minutes` — только остаток.
- Формат даты из строки называют явно.
