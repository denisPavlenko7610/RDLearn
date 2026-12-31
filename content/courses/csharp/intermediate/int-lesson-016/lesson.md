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

## Правило сравнения внутри квадратных скобок

Коды пришли из двух систем. Одна пишет буквы в верхнем регистре, другая в нижнем. Сколько разных кодов попадёт в каждый набор?

```csharp run
using System.Collections.Generic;

HashSet<string> exact = ["A7", "a7", "B2"];
HashSet<string> stations = [with(StringComparer.OrdinalIgnoreCase), "A7", "a7", "B2"];
Console.WriteLine(exact.Count);
Console.WriteLine(stations.Count);
```

```text output
3
2
```

С C# 15 конструкция `with(...)` в начале выражения коллекции передаёт аргументы при её создании. В этом примере правило сравнения действует уже при добавлении первого кода. Само правило в набор не попадает. Укажи тип `HashSet<string>` слева явно. По одним скобкам компилятор не определит, нужен список, массив или множество.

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

```compare csharp
var intersection = new HashSet<int> { 1, 2 };
intersection.IntersectWith(new[] { 2, 3 });
bool contains = intersection.SetEquals(new[] { 2 });
=== python
intersection = {1, 2}.intersection({2, 3})
contains = intersection == {2}
> В C# `IntersectWith` меняет левое множество. В нём остаются только элементы, которые присутствовали в обоих множествах.
=== javascript
const right = new Set([2, 3]);
const intersection = new Set([1, 2].filter(n => right.has(n)));
const contains = intersection.size === 1 && intersection.has(2);
> В C# `IntersectWith` меняет левое множество. В нём остаются только элементы, которые присутствовали в обоих множествах.
=== typescript
const right = new Set<number>([2, 3]);
const intersection = new Set([1, 2].filter(n => right.has(n)));
const contains = intersection.size === 1 && intersection.has(2);
> В C# `IntersectWith` меняет левое множество. В нём остаются только элементы, которые присутствовали в обоих множествах.
=== java
var intersection = new java.util.HashSet<>(java.util.Set.of(1, 2));
intersection.retainAll(java.util.Set.of(2, 3));
boolean contains = intersection.equals(java.util.Set.of(2));
> В C# `IntersectWith` меняет левое множество. В нём остаются только элементы, которые присутствовали в обоих множествах.
=== cpp
std::set<int> left{1, 2}, right{2, 3}, intersection;
std::set_intersection(left.begin(), left.end(), right.begin(), right.end(),
    std::inserter(intersection, intersection.end()));
bool contains = intersection == std::set<int>{2};
> В C# `IntersectWith` меняет левое множество. В нём остаются только элементы, которые присутствовали в обоих множествах.
=== c
int left[4] = {0, 1, 1, 0}, right[4] = {0, 0, 1, 1};
int contains = (left[2] && right[2]) && !(left[1] && right[1]) && !(left[3] && right[3]);
> C кодирует множества флагами для маленького диапазона. `HashSet<int>` в C# работает с произвольными целыми ключами.
=== php
$intersection = array_intersect([1, 2], [2, 3]);
$contains = array_values($intersection) === [2];
> В C# `IntersectWith` меняет левое множество. В нём остаются только элементы, которые присутствовали в обоих множествах.
=== go
left := map[int]bool{1: true, 2: true}
right := map[int]bool{2: true, 3: true}
intersection := map[int]bool{}
for n := range left { if right[n] { intersection[n] = true } }
contains := len(intersection) == 1 && intersection[2]
> В C# `IntersectWith` меняет левое множество. В нём остаются только элементы, которые присутствовали в обоих множествах.
=== kotlin
val intersection = setOf(1, 2).intersect(setOf(2, 3))
val contains = intersection == setOf(2)
> В C# `IntersectWith` меняет левое множество. В нём остаются только элементы, которые присутствовали в обоих множествах.
=== swift
let intersection = Set([1, 2]).intersection([2, 3])
let contains = intersection == Set([2])
> В C# `IntersectWith` меняет левое множество. В нём остаются только элементы, которые присутствовали в обоих множествах.
=== rust
use std::collections::HashSet;
let left = HashSet::from([1, 2]);
let right = HashSet::from([2, 3]);
let intersection: HashSet<_> = left.intersection(&right).copied().collect();
let contains = intersection == HashSet::from([2]);
> В C# `IntersectWith` меняет левое множество. В нём остаются только элементы, которые присутствовали в обоих множествах.
```

```work
Кого пригласить, кого убрать
Списки доступа обновляют множествами: было, стало, разница. `ExceptWith` в одну сторону говорит, кому выдать, в другую, у кого забрать. Двойной цикл делает то же самое, но на десяти тысячах сотрудников уходит пить чай.
```

## Что запомнить

- `…With` меняет множество, `Is…`, `Overlaps` и `SetEquals` только отвечают.
- Нужны исходные данные — сначала скопируй.
- Правило сравнения задают в конструкторе.
