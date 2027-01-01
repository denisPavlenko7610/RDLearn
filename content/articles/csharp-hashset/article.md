# Множество HashSet<T> в C#

`HashSet<T>` хранит уникальные значения. Он подходит, когда важно быстро проверить наличие элемента и не допустить повторов, а позиция элемента не имеет значения.

## Когда выбирать множество

- Возьми `HashSet<T>`, если каждый номер или другой элемент должен встретиться не больше одного раза.
- Возьми `List<T>`, если важны порядок добавления или повторы.
- Порядок перебора `HashSet<T>` не гарантирован. Не используй его как способ хранить последовательность.

## Уникальные номера двух смен

Метод `Add` добавляет новое значение и возвращает `true`. Если такое значение уже есть, набор не меняется, а `Add` возвращает `false`. В C# эти значения выводятся как `True` и `False`.

`UnionWith` добавляет в текущий набор все элементы другого набора. `IntersectWith` оставляет в текущем наборе только общие элементы. Оба метода изменяют набор, на котором их вызвали, поэтому ниже исходные номера копируются перед этими операциями.

Для предсказуемого вывода отсортируем элементы отдельно: сама сортировка не означает, что множество хранит их по порядку.

```csharp
using System;
using System.Collections.Generic;
using System.Linq;

var gateBadges = new HashSet<int> { 104, 208, 315 };
bool addedNew = gateBadges.Add(412);
bool addedAgain = gateBadges.Add(208);
var repairBadges = new HashSet<int> { 208, 315, 509 };

var allBadges = new HashSet<int>(gateBadges);
allBadges.UnionWith(repairBadges);

var sharedBadges = new HashSet<int>(gateBadges);
sharedBadges.IntersectWith(repairBadges);

Console.WriteLine($"Added 412: {addedNew}");
Console.WriteLine($"Added 208 again: {addedAgain}");
Console.WriteLine($"At either point: {string.Join(", ", allBadges.OrderBy(number => number))}");
Console.WriteLine($"At both points: {string.Join(", ", sharedBadges.OrderBy(number => number))}");
```

Ожидаемый вывод:

```text
Added 412: True
Added 208 again: False
At either point: 104, 208, 315, 412, 509
At both points: 208, 315
```

`allBadges` содержит номера, которые встретились хотя бы в одной смене. `sharedBadges` — номера, которые есть в обеих. Повторный пропуск `208` не добавил вторую копию в множество.

## Частые ошибки

- Ожидать от множества порядок добавления: порядок перебора не гарантирован.
- Считать, что повторный `Add` добавит ещё один элемент: метод вернёт `false`.
- Ждать, что `UnionWith` или `IntersectWith` вернёт новый набор: методы меняют получателя.
- Использовать множество вместо списка, когда повтор или позиция элемента важны.

## Версия

Примеры проверены на .NET 11. `HashSet<T>` находится в пространстве имён `System.Collections.Generic`.

## Источники

- [HashSet<T> Class](https://learn.microsoft.com/dotnet/api/system.collections.generic.hashset-1)