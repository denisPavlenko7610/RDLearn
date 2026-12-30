# GroupBy: цена и альтернатива

Чтобы узнать сумму, не обязательно складывать в память всё, что суммируют.

## Архив Горизонта

Сводка по секторам хранила все события, хотя нужны были только суммы.

## GroupBy хранит элементы

```csharp run
using System.Linq;

var events = new[] { ("A", 3), ("B", 1), ("A", 2) };
foreach (var group in events.GroupBy(e => e.Item1))
    Console.WriteLine($"{group.Key}: {group.Sum(e => e.Item2)}");
```

```text output
A: 5
B: 1
```

`GroupBy` читает весь источник и держит элементы каждой группы, прежде чем отдать первую. Порядок групп — по первому появлению ключа.

```quiz csa-q-201
Что делает GroupBy до выдачи первой группы?
- [x] Читает все элементы
- [ ] Читает только первые два
- [ ] Ничего не читает и потом тоже
> Иначе неизвестно, что ещё попадёт в группу.
```

## Один проход с накоплением

```csharp run
using System.Collections.Generic;

var events = new[] { ("A", 3), ("B", 1), ("A", 2) };
var totals = new SortedDictionary<string, int>();
foreach (var (sector, value) in events)
    totals[sector] = totals.GetValueOrDefault(sector) + value;
foreach (var pair in totals)
    Console.WriteLine($"{pair.Key}: {pair.Value}");
```

```text output
A: 5
B: 1
```

Здесь в памяти только по одному числу на сектор. Такой проход подходит и для потока, который целиком в память не помещается.

```quiz csa-q-202
Что хранить, если нужна только сумма по ключу?
- [x] Накопленное число для каждого ключа
- [ ] Все элементы каждой группы
- [ ] Только последний элемент
> Элементы после сложения не нужны.
```

Начиная с .NET 9 то же умеет LINQ: `AggregateBy` накапливает по ключу и не хранит элементы, а `CountBy` считает их.

```csharp run
using System.Linq;

var events = new[] { ("A", 3), ("B", 1), ("A", 2) };
foreach (var (sector, total) in events.AggregateBy(e => e.Item1, 0, (sum, e) => sum + e.Item2))
    Console.WriteLine($"{sector}: {total}");
Console.WriteLine(string.Join(" ", events.CountBy(e => e.Item1)));
```

```text output
A: 5
B: 1
[A, 2] [B, 1]
```

```pairs csa-q-203
Соедини вопрос к данным и инструмент.
какие события были в каждом секторе = GroupBy
какая сумма в каждом секторе = AggregateBy или словарь
сколько событий в каждом секторе = CountBy
> Группа нужна, только когда нужны сами элементы.
```

## Когда LINQ лучше

`GroupBy` короче и понятнее, когда данных немного или нужны сами элементы группы. Выбор делают по размеру и по тому, что нужно на выходе.

```work
CountBy и AggregateBy
Чтобы посчитать, сколько заказов у города, группы целиком не нужны. С .NET 9 есть `CountBy` и `AggregateBy`: один проход и только итоги в памяти. На собеседовании приятно назвать, а в отчётах экономит гигабайты.
```

## Что запомнить

- `GroupBy` держит элементы групп.
- Для сумм хватает словаря.
- Читаемость — тоже критерий.
