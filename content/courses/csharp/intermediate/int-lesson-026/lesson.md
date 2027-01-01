# LINQ: SelectMany и цепочки запросов

Данные часто вложены: станции, в них смены, в сменах люди. LINQ умеет развернуть их в одну ленту.

## Архив Горизонта

На каждой станции свой список неисправностей. Иона хочет одну общую таблицу, но не хочет потерять, чья неисправность чья.

## Список списков

```csharp run
using System.Linq;

var stations = new[]
{
    new Station("North", new[] { "lamp", "door" }),
    new Station("South", new string[0]),
    new Station("Harbor", new[] { "pump" })
};

foreach (string fault in stations.SelectMany(station => station.Faults))
    Console.WriteLine(fault);

record Station(string Name, string[] Faults);
```

```text output
lamp
door
pump
```

`Select` дал бы три массива. `SelectMany` заглядывает в каждый и отдаёт элементы подряд. Пустой массив ничего не добавил.

## Не потерять источник

```csharp run
using System.Linq;

var stations = new[]
{
    new Station("North", new[] { "lamp", "door" }),
    new Station("Harbor", new[] { "pump" })
};

var rows = stations.SelectMany(
    station => station.Faults,
    (station, fault) => $"{station.Name}: {fault}");

Console.WriteLine(string.Join("\n", rows));

record Station(string Name, string[] Faults);
```

```text output
North: lamp
North: door
Harbor: pump
```

Вторая лямбда получает и станцию, и элемент из неё.

```quiz csi-q-051
Есть `string[] lines`. Что вернёт `lines.Select(line => line.Split(' '))`?
- [ ] Все слова подряд
- [x] Последовательность массивов: по массиву на строку
- [ ] Одну длинную строку
> Все слова подряд даст `SelectMany`.
```

## Запрос другими словами

Ту же цепочку можно записать запросом. Два `from` — это `SelectMany`, `let` даёт имя промежуточному значению.

```csharp run
using System.Linq;

string[] lines = { "A7 40", "B2 90", "C3 75" };

var strong = from line in lines
             let parts = line.Split(' ')
             let charge = int.Parse(parts[1])
             where charge > 50
             orderby charge descending
             select $"{parts[0]} ({charge})";

Console.WriteLine(string.Join(", ", strong));
```

```text output
B2 (90), C3 (75)
```

Обе записи превращаются в одни и те же вызовы. Короткие запросы обычно пишут методами, а с `let` и несколькими `from` удобнее запрос.

## Метод экземпляра или расширение

Методы LINQ, например `SelectMany`, — методы расширения. Если у типа есть подходящий метод экземпляра с тем же именем, C# выбирает его. `string` уже содержит `Contains(char)`, а `IEnumerable<char>` получает LINQ-расширение `Contains`:

```csharp run
using System.Linq;

string callSign = "A-17";
Console.WriteLine(callSign.Contains('1'));
Console.WriteLine(callSign.AsEnumerable().Contains('1'));
```

```text output
True
True
```

Первый вызов использует метод `string`, второй — метод расширения LINQ после преобразования строки к `IEnumerable<char>`. Подробнее — в статье «Методы расширения в C#».

```predict csi-q-052
Что выведет программа?
---
using System.Linq;
string[] lines = { "a b", "c", "d e f" };
Console.WriteLine(lines.Select(l => l.Split(' ')).Count());
Console.WriteLine(lines.SelectMany(l => l.Split(' ')).Count());
= 3
= 6
> Первый считает массивы, второй — слова во всех массивах.
```

```compare csharp
int[][] rows = { new[] { 1, 2 }, new[] { 3 } };
int[] flat = rows.SelectMany(row => row).ToArray();
=== python
rows = [[1, 2], [3]]
flat = [n for row in rows for n in row]
> C# `SelectMany` разворачивает все вложенные последовательности в один поток элементов. После `ToArray` получается массив 1, 2, 3.
=== javascript
const rows = [[1, 2], [3]];
const flat = rows.flatMap(row => row);
> C# `SelectMany` разворачивает все вложенные последовательности в один поток элементов. После `ToArray` получается массив 1, 2, 3.
=== typescript
const rows: number[][] = [[1, 2], [3]];
const flat = rows.flatMap(row => row);
> C# `SelectMany` разворачивает все вложенные последовательности в один поток элементов. После `ToArray` получается массив 1, 2, 3.
=== java
int[][] rows = {{1, 2}, {3}};
int[] flat = java.util.Arrays.stream(rows).flatMapToInt(java.util.Arrays::stream).toArray();
> C# `SelectMany` разворачивает все вложенные последовательности в один поток элементов. После `ToArray` получается массив 1, 2, 3.
=== cpp
std::vector<std::vector<int>> rows{{1, 2}, {3}};
auto flat = rows | std::views::join;
> C++ создаёт ленивое представление. В C# `ToArray` перечисляет `SelectMany` и сохраняет результат.
=== c
int first[] = {1, 2}, second[] = {3};
int flat[3];
memcpy(flat, first, sizeof first);
memcpy(flat + 2, second, sizeof second);
> C здесь выделяет размер результата заранее. C# `SelectMany` перечисляет строки и их элементы.
=== php
$rows = [[1, 2], [3]];
$flat = array_merge(...$rows);
> C# `SelectMany` разворачивает все вложенные последовательности в один поток элементов. После `ToArray` получается массив 1, 2, 3.
=== go
rows := [][]int{{1, 2}, {3}}
var flat []int
for _, row := range rows { flat = append(flat, row...) }
> C# `SelectMany` разворачивает все вложенные последовательности в один поток элементов. После `ToArray` получается массив 1, 2, 3.
=== kotlin
val rows = listOf(listOf(1, 2), listOf(3))
val flat = rows.flatMap { it }
> C# `SelectMany` разворачивает все вложенные последовательности в один поток элементов. После `ToArray` получается массив 1, 2, 3.
=== swift
let rows = [[1, 2], [3]]
let flat = rows.flatMap { $0 }
> C# `SelectMany` разворачивает все вложенные последовательности в один поток элементов. После `ToArray` получается массив 1, 2, 3.
=== rust
let rows = [vec![1, 2], vec![3]];
let flat: Vec<i32> = rows.into_iter().flatten().collect();
> C# `SelectMany` разворачивает все вложенные последовательности в один поток элементов. После `ToArray` получается массив 1, 2, 3.
```

```work
Один запрос на три экрана не читают
Цепочку длиннее пяти шагов режут на переменные с именами: `paidOrders`, `items`, `total`. Скорость та же, потому что ничего ещё не выполнилось. Зато в отладчике видно, на каком шаге пропали данные.
```

## Что запомнить

- `SelectMany` разворачивает вложенные списки в один.
- Вторая лямбда сохраняет связь с источником.
- `let` убирает повторные вычисления в запросе.
