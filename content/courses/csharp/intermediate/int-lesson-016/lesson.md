# HashSet: операции над множествами

`HashSet<T>` убирает повторы и быстро отвечает, есть ли элемент. Ещё он умеет сравнивать целые наборы.

## Архив Горизонта

Ночью по списку на смене восемь роботов, а отозвалось семь, причём один из них лишний. Кай хочет знать, кого нет и кто пришёл без приглашения.

## Общие, лишние, все вместе

```csharp run
using System.Collections.Generic;

var expected = new HashSet<string> { "A7", "B2", "C3" };
var online = new HashSet<string> { "B2", "C3", "X9" };

var missing = new HashSet<string>(expected);
missing.ExceptWith(online);
Console.WriteLine(string.Join(",", missing));

var both = new HashSet<string>(expected);
both.IntersectWith(online);
Console.WriteLine(both.Count);

var all = new HashSet<string>(expected);
all.UnionWith(online);
Console.WriteLine(all.Count);
```

```text output
A7
2
4
```

`ExceptWith` вычитает, `IntersectWith` оставляет общее, `UnionWith` объединяет. Все три меняют то множество, у которого вызваны, поэтому сначала сделана копия.

```quiz csi-q-031
Что останется в `a` после `a.ExceptWith(a)`?
- [x] Ничего: множество станет пустым
- [ ] Всё, что было
- [ ] Программа упадёт
> Из множества вычли все его элементы. Исходные данные при этом потеряны: операция меняет множество на месте.
```

## Вопрос без изменений

```csharp run
using System.Collections.Generic;

var needed = new HashSet<string> { "read", "write" };
var granted = new HashSet<string> { "read", "write", "admin" };

Console.WriteLine(needed.IsSubsetOf(granted));
Console.WriteLine(needed.Overlaps(new[] { "delete", "read" }));
Console.WriteLine(needed.SetEquals(new[] { "write", "read", "read" }));
```

```text output
True
True
True
```

Эти методы только отвечают. Порядок и повторы для множества не имеют значения.

## Своё правило одинаковости

```csharp run
using System.Collections.Generic;

var codes = new HashSet<string>(StringComparer.OrdinalIgnoreCase) { "A7" };
Console.WriteLine(codes.Contains("a7"));
Console.WriteLine(codes.Add("a7"));
```

```text output
True
False
```

Правило передают при создании. Дальше о нём помнит само множество, и нигде не нужен `ToLower()`.

```predict csi-q-032
Что выведет программа?
---
using System.Collections.Generic;
var set = new HashSet<int> { 1, 2, 3 };
set.IntersectWith(new[] { 3, 4 });
set.UnionWith(new[] { 3, 5 });
Console.WriteLine(set.Count);
= 2
> После пересечения осталась тройка, объединение добавило только пятёрку.
```

## Что запомнить

- `…With` меняет множество, `Is…`, `Overlaps` и `SetEquals` только отвечают.
- Нужны исходные данные — сначала скопируй.
- Правило сравнения задают в конструкторе.
