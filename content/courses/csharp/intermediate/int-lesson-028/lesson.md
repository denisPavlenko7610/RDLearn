# LINQ: составные группы и Aggregate

Одна группа — один признак, это уже знакомо. Дальше нужны группы по двум признакам, отбор самих групп и итог, для которого нет готового метода.

## Архив Горизонта

Кай получает журнал на четыреста строк и хочет увидеть, где и что ломается чаще всего. Одиночные случаи его не интересуют.

## Ключ из двух частей

```csharp run
using System.Linq;

var faults = new[]
{
    new Fault("North", "lamp", 5), new Fault("North", "lamp", 7),
    new Fault("South", "lamp", 4), new Fault("North", "door", 20)
};

var report = faults
    .GroupBy(fault => (fault.Station, fault.Part))
    .Select(group => (group.Key.Station, group.Key.Part, Count: group.Count(), Minutes: group.Sum(f => f.Minutes)))
    .OrderByDescending(row => row.Minutes);

foreach (var row in report) Console.WriteLine($"{row.Station}/{row.Part}: {row.Count} faults, {row.Minutes} min");

record Fault(string Station, string Part, int Minutes);
```

```text output
North/door: 1 faults, 20 min
North/lamp: 2 faults, 12 min
South/lamp: 1 faults, 4 min
```

Кортеж сравнивается по содержимому, поэтому годится ключом группы.

## Отбор до групп и после

```csharp run
using System.Linq;

int[] minutes = { 5, 50, 7, 60, 8, 55 };

var groups = minutes
    .Where(value => value > 5)
    .GroupBy(value => value >= 30 ? "long" : "short")
    .Where(group => group.Count() > 2);

foreach (var group in groups) Console.WriteLine($"{group.Key}: {group.Count()}");
```

```text output
long: 3
```

Первый `Where` отбирает элементы, второй — готовые группы.

```quiz csi-q-055
Нужны станции, где больше трёх поломок дольше часа. Как расположить условия?
- [x] «Дольше часа» до `GroupBy`, «больше трёх» после
- [ ] Оба до `GroupBy`
- [ ] Оба после `GroupBy`, порядок неважен
> Длительность — свойство поломки, количество — свойство группы.
```

## Свой итог

`Aggregate` проходит по элементам и накапливает результат: начальное значение, потом правило «накопленное и следующий».

```csharp run
using System.Linq;

int[] changes = { 30, -50, 20, 10 };

int charge = changes.Aggregate(40, (current, change) => Math.Clamp(current + change, 0, 100));
Console.WriteLine(charge);
```

```text output
50
```

`Sum` здесь не подходит: заряд не опускается ниже нуля, и порядок изменений важен.

```predict csi-q-056
Что выведет программа?
---
using System.Linq;
string[] parts = { "a", "b", "c" };
Console.WriteLine(parts.Aggregate("", (text, part) => part + text));
= cba
> Каждая новая буква встаёт впереди накопленного текста.
```

```work
Отчёт считает база
Сгруппировать миллион строк в памяти C# можно, но сначала их надо привезти. Тот же `GroupBy` в запросе к базе вернёт двенадцать готовых строк. Правило: группировку больших данных оставляют тому, кто их хранит.
```

## Что запомнить

- Ключом группы может быть кортеж.
- `Where` до `GroupBy` отбирает элементы, после — группы.
- `Aggregate` нужен там, где обычных итогов мало. Если цикл понятнее, пиши цикл.
