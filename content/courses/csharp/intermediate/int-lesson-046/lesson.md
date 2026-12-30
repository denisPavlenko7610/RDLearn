# Одна ответственность класса (SRP)

Большой класс трудно менять не из-за размера. В нём смешаны вещи, которые меняются по разным причинам.

## Архив Горизонта

Класс `Station` читает журнал, считает энергию и печатает отчёт. Кай попросил поменять запятую в отчёте, и после этого перестал сходиться расчёт.

## Одна причина для изменений

Принцип единственной ответственности (SRP) спрашивает: кто может попросить это изменить? Если ответов несколько, внутри несколько ответственностей.

```csharp run
using System.Collections.Generic;
using System.Linq;

string journal = "north 40;south 25;north 10";

List<Usage> usage = JournalParser.Parse(journal);
Dictionary<string, int> totals = EnergyCalculator.ByStation(usage);
Console.WriteLine(TextReport.Create(totals));

record Usage(string Station, int Energy);

static class JournalParser
{
    public static List<Usage> Parse(string text) => text
        .Split(';')
        .Select(line => line.Split(' '))
        .Select(parts => new Usage(parts[0], int.Parse(parts[1])))
        .ToList();
}

static class EnergyCalculator
{
    public static Dictionary<string, int> ByStation(List<Usage> usage) => usage
        .GroupBy(item => item.Station)
        .ToDictionary(group => group.Key, group => group.Sum(item => item.Energy));
}

static class TextReport
{
    public static string Create(Dictionary<string, int> totals) =>
        string.Join("\n", totals.OrderBy(pair => pair.Key).Select(pair => $"{pair.Key}: {pair.Value}"));
}
```

```text output
north: 50
south: 25
```

Изменится формат журнала — правят `JournalParser`. Захотят другой отчёт — `TextReport`. Расчёт при этом не открывают, и проверить его можно без журнала и печати.

```quiz csi-q-091
Какое описание класса намекает на лишнюю ответственность?
- [ ] «Считает расход энергии по станциям»
- [x] «Считает расход, сохраняет его в файл и отправляет письмо»
- [ ] «Разбирает строку журнала»
> Союз «и» в описании — хороший повод присмотреться.
```

## Не раздробить

Если изменение всегда затрагивает пять маленьких классов сразу, их разделили зря. Вместе должно лежать то, что меняется вместе. Метод на три строки, который нужен в одном месте, не обязан становиться классом.

```order
Расположи шаги разделения большого метода.
1. Закрепить поведение тестом
2. Отделить чтение данных от расчёта
3. Отделить расчёт от вывода
4. Проверить расчёт отдельно, без чтения и вывода
> Сначала страховка, потом разрезы. Последний шаг показывает, что граница проведена верно.
```

```predict csi-q-092
Что выведет программа?
---
Console.WriteLine(Format(Total(new[] { 2, 3 })));
Console.WriteLine(Total(new[] { 1 }) + 1);
static int Total(int[] items)
{
    int sum = 0;
    foreach (int item in items) sum += item;
    return sum;
}
static string Format(int total) => $"[{total}]";
= [5]
= 2
> Расчёт возвращает число, поэтому его можно и напечатать, и использовать дальше.
```

```work
Когда хватит делить
Двадцать классов по одному методу читать не легче, чем один на триста строк. Делят по причинам изменений, а не по числу строк. Хороший вопрос перед разрезом: будут ли эти половины хоть раз меняться отдельно?
```

## Что запомнить

- Спроси: кто может попросить это изменить?
- Чтение, расчёт и вывод обычно меняются отдельно.
- То, что меняется вместе, держи вместе.
