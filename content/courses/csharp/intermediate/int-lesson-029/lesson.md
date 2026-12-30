# LINQ: Join и связь двух таблиц

Данные хранят раздельно: роботы в одной таблице, поломки в другой, между ними номер. Соединение собирает их обратно.

## Архив Горизонта

В журнале поломок стоят одни номера, а имена роботов лежат в другом шкафу. Иона бегает между ними с карандашом.

## Пара по номеру

```csharp run
using System.Linq;

var robots = new[] { new Robot(1, "A7"), new Robot(2, "B2"), new Robot(3, "C3") };
var faults = new[] { new Fault(1, "wheel"), new Fault(1, "lamp"), new Fault(3, "arm"), new Fault(9, "door") };

var rows = robots.Join(
    faults,
    robot => robot.Id,
    fault => fault.RobotId,
    (robot, fault) => $"{robot.Name}: {fault.Part}");

foreach (string row in rows) Console.WriteLine(row);

record Robot(int Id, string Name);
record Fault(int RobotId, string Part);
```

```text output
A7: wheel
A7: lamp
C3: arm
```

Четыре аргумента: второй список, ключ первого, ключ второго и что сделать с парой. У `A7` две поломки — две строки. Робот `B2` без поломок и поломка с номером 9 в результат не попали.

```quiz csi-q-057
В первом списке у ключа 5 две записи, во втором три. Сколько строк даст `Join` для этого ключа?
- [ ] 3
- [ ] 5
- [x] 6
> Каждая запись первого соединяется с каждой подходящей из второго: 2 × 3.
```

## Оставить всех

Когда нужны и роботы без поломок, поломки сначала раскладывают по словарю, а потом идут по роботам.

```csharp run
using System.Collections.Generic;
using System.Linq;

var robots = new[] { new Robot(1, "A7"), new Robot(2, "B2") };
var faults = new[] { new Fault(1, "wheel"), new Fault(1, "lamp") };

Dictionary<int, int> counts = faults
    .GroupBy(fault => fault.RobotId)
    .ToDictionary(group => group.Key, group => group.Count());

foreach (Robot robot in robots)
    Console.WriteLine($"{robot.Name}: {counts.GetValueOrDefault(robot.Id)}");

record Robot(int Id, string Name);
record Fault(int RobotId, string Part);
```

```text output
A7: 2
B2: 0
```

В базах данных это называют **левым соединением**. В LINQ для него есть и готовый `GroupJoin`, но в браузерной среде курса он недоступен.

```predict csi-q-058
Что выведет программа?
---
using System.Linq;
int[] a = { 1, 2, 3 };
int[] b = { 2, 3, 3 };
Console.WriteLine(a.Join(b, x => x, y => y, (x, y) => x).Count());
= 3
> Двойка нашла одну пару, тройка — две, единица ни одной.
```

```work
Куда делись покупатели
Отчёт показал меньше людей, чем есть. Обычный `Join` выбросил всех, у кого ещё не было заказов. Поэтому перед соединением спрашивают: «А если пары нет?» С .NET 10 для ответа «всё равно оставить» есть готовый `LeftJoin`.
```

## Что запомнить

- `Join` оставляет только записи, у которых есть пара.
- Повторы ключа умножают строки.
- Чтобы сохранить всех, иди по главному списку и смотри в словарь.
