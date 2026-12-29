# List: поиск, сортировка и удаление

У списка есть готовые методы для обычных задач. Они короче цикла и не ломаются от удаления во время обхода.

## Архив Горизонта

Очередь на ремонт выросла. Рену нужно пропустить вперёд самых разряженных и вычеркнуть тех, кто уже починился сам.

## Найти по условию

Условие передают лямбдой, как в LINQ.

```csharp run
using System.Collections.Generic;

List<int> charges = new List<int> { 60, 15, 80, 5 };

Console.WriteLine(charges.Find(charge => charge < 20));
Console.WriteLine(charges.FindIndex(charge => charge < 20));
Console.WriteLine(charges.Exists(charge => charge > 90));
```

```text output
15
1
False
```

`Find` возвращает первый подходящий элемент. Если такого нет, вернётся значение по умолчанию: для `int` это `0`. Поэтому при сомнениях используй `FindIndex` и проверяй `-1`.

```quiz csj-q-023
`numbers.Find(x => x > 100)` вернул `0`. Что это значит?
- [ ] В списке точно есть ноль
- [x] Скорее всего, ничего не нашлось
- [ ] Произошла ошибка
> Ноль — значение по умолчанию для `int`. Он не больше ста, значит, найден не был.
```

## Удалить всё лишнее

```csharp run
using System.Collections.Generic;

List<string> queue = new List<string> { "A7", "B2", "A9" };
int removed = queue.RemoveAll(robot => robot.StartsWith("A"));

Console.WriteLine(removed);
Console.WriteLine(string.Join(" ", queue));
```

```text output
2
B2
```

`RemoveAll` сам обходит список и возвращает число удалённых.

## Упорядочить

`Sort()` меняет сам список. Чтобы задать порядок, передай сравнение двух элементов: отрицательный ответ ставит первый элемент раньше.

```csharp run
using System.Collections.Generic;

List<string> parts = new List<string> { "wire", "nut", "bracket" };

parts.Sort();
Console.WriteLine(string.Join(" ", parts));

parts.Sort((a, b) => a.Length.CompareTo(b.Length));
Console.WriteLine(string.Join(" ", parts));
```

```text output
bracket nut wire
nut wire bracket
```

```predict csj-q-024
Что выведет программа?
---
using System.Collections.Generic;

List<int> numbers = new List<int> { 3, 1, 2 };
numbers.Sort((a, b) => b.CompareTo(a));
Console.WriteLine(numbers[0]);
= 3
> `b` и `a` поменялись местами, поэтому порядок обратный: от большего к меньшему.
```

```compare csharp
var readings = new List<int> { 3, 1, 2 };
readings.Sort();
=== python
readings = [3, 1, 2]
readings.sort()
> В C# `Sort()` меняет порядок существующего списка. Первый элемент после сортировки — 1.
=== javascript
const readings = [3, 1, 2];
readings.sort((a, b) => a - b);
> В JavaScript компаратор задаёт числовой порядок. C# `List<int>.Sort()` выбирает его по типу элементов.
=== typescript
const readings: number[] = [3, 1, 2];
readings.sort((a, b) => a - b);
> В TypeScript для числового порядка здесь нужен компаратор. C# умеет выбрать порядок целых чисел по умолчанию.
=== java
var readings = new java.util.ArrayList<>(java.util.List.of(3, 1, 2));
readings.sort(null);
> В C# `Sort()` меняет порядок существующего списка. Первый элемент после сортировки — 1.
=== cpp
std::vector<int> readings{3, 1, 2};
std::sort(readings.begin(), readings.end());
> В C# `Sort()` меняет порядок существующего списка. Первый элемент после сортировки — 1.
=== c
int compare(const void *left, const void *right) {
    int a = *(const int *)left, b = *(const int *)right;
    return (a > b) - (a < b);
}
int readings[] = {3, 1, 2};
qsort(readings, 3, sizeof readings[0], compare);
> C передаёт размер элемента и функцию сравнения. C# `List<int>` уже знает тип элементов.
=== php
$readings = [3, 1, 2];
sort($readings, SORT_NUMERIC);
> В C# `Sort()` меняет порядок существующего списка. Первый элемент после сортировки — 1.
=== go
readings := []int{3, 1, 2}
sort.Ints(readings)
> В C# `Sort()` меняет порядок существующего списка. Первый элемент после сортировки — 1.
=== kotlin
val readings = mutableListOf(3, 1, 2)
readings.sort()
> В C# `Sort()` меняет порядок существующего списка. Первый элемент после сортировки — 1.
=== swift
var readings = [3, 1, 2]
readings.sort()
> В C# `Sort()` меняет порядок существующего списка. Первый элемент после сортировки — 1.
=== rust
let mut readings = vec![3, 1, 2];
readings.sort();
> В C# `Sort()` меняет порядок существующего списка. Первый элемент после сортировки — 1.
```

```work
Сортировку оставляют тому, кто показывает
Метод, который возвращает список и заодно меняет в нём порядок, удивит всех остальных: они держат тот же самый список. Поэтому наружу отдают `IReadOnlyList`, а сортируют копию через `OrderBy` прямо перед показом. Менять чужие данные без предупреждения — частая причина ошибок, которые не повторяются.
```

## Что запомнить

- `Find`, `FindIndex`, `Exists` ищут по условию.
- `RemoveAll` безопасно удаляет все подходящие элементы.
- `Sort` меняет исходный список, а `OrderBy` из LINQ создаёт новый порядок.
