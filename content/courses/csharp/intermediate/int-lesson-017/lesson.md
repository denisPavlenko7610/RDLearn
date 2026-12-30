# Queue: обход и кратчайший путь

Очередь обслуживает в порядке прихода. Этого достаточно, чтобы найти кратчайший путь там, где много развилок.

## Архив Горизонта

Между станциями затопило переходы. Рен помнит старую дорогу, но её больше нет, и нужно найти самый короткий обход.

## Волна от начала

Начинаем с одной точки. Берём её из очереди, добавляем соседей. Сначала обработаются все точки в одном шаге от старта, потом в двух и так далее.

```csharp run
using System.Collections.Generic;

var roads = new Dictionary<string, string[]>
{
    ["Depot"] = new[] { "North", "South" },
    ["North"] = new[] { "Harbor" },
    ["South"] = new[] { "Harbor", "Garden" },
    ["Harbor"] = new[] { "Tower" },
    ["Garden"] = new string[0],
    ["Tower"] = new string[0]
};

var distance = new Dictionary<string, int> { ["Depot"] = 0 };
var queue = new Queue<string>();
queue.Enqueue("Depot");

while (queue.Count > 0)
{
    string place = queue.Dequeue();
    foreach (string next in roads[place])
    {
        if (distance.TryAdd(next, distance[place] + 1)) queue.Enqueue(next);
    }
}

Console.WriteLine(distance["Harbor"]);
Console.WriteLine(distance["Tower"]);
```

```text output
2
3
```

Такой обход называют **поиском в ширину**. Первое найденное расстояние и есть самое короткое: более длинные пути приходят позже.

```quiz csi-q-033
Дороги образуют кольцо, а проверку «уже были здесь» убрали. Что случится?
- [ ] Путь станет длиннее
- [x] Точки будут попадать в очередь снова и снова, цикл не закончится
- [ ] Очередь сама уберёт повторы
> В примере от этого защищает `TryAdd`: второй раз точка не добавляется.
```

## Восстановить дорогу

Чтобы узнать сам путь, запоминают, откуда пришли в каждую точку, а потом идут от конца к началу.

```csharp run
using System.Collections.Generic;

var cameFrom = new Dictionary<string, string>
{
    ["North"] = "Depot", ["Harbor"] = "North", ["Tower"] = "Harbor"
};

var path = new List<string> { "Tower" };
while (cameFrom.TryGetValue(path[path.Count - 1], out string previous)) path.Add(previous);
path.Reverse();
Console.WriteLine(string.Join(" > ", path));
```

```text output
Depot > North > Harbor > Tower
```

```predict csi-q-034
Что выведет программа?
---
using System.Collections.Generic;
var queue = new Queue<int>();
queue.Enqueue(1);
queue.Enqueue(2);
queue.Enqueue(queue.Dequeue() + 10);
Console.WriteLine(queue.Dequeue());
Console.WriteLine(queue.Dequeue());
= 2
= 11
> Единица вышла первой, а результат встал в конец, за двойку.
```

```work
Очередь должна знать предел
Обход по карте из интернета или по друзьям друзей растёт очень быстро. Поэтому рядом с очередью держат множество посещённых и предел глубины. Без первого программа ходит кругами, без второго съедает память.
```

## Что запомнить

- Очередь обходит карту слоями: сначала ближние точки.
- Посещённые точки запоминают, иначе кольцо не отпустит.
- Путь восстанавливают с конца по записям «откуда пришли».
