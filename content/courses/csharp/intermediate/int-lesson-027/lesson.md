# LINQ: свой порядок и страницы

Алфавит и величина — не единственные порядки. Иногда «срочно» должно стоять раньше «обычно», а длинный список нужно показать по частям.

## Архив Горизонта

Сэм просит табло для кафе: сначала готовые заказы, потом те, что готовятся, и не больше трёх на экран. Программа пока сортирует слова по алфавиту.

## Порядок из своего правила

```csharp run
using System.Linq;

var orders = new[]
{
    new Order("tea", "new"), new Order("cocoa", "ready"), new Order("soup", "cooking"), new Order("bun", "ready")
};
string[] priority = { "ready", "cooking", "new" };

foreach (Order order in orders.OrderBy(o => Array.IndexOf(priority, o.State)).ThenBy(o => o.Name))
    Console.WriteLine($"{order.State} {order.Name}");

record Order(string Name, string State);
```

```text output
ready bun
ready cocoa
cooking soup
new tea
```

Ключ сортировки — любое значение, которое можно посчитать. Здесь это место состояния в списке приоритетов. Неизвестное состояние даст `-1` и окажется первым: учти это или отфильтруй заранее.

## Страница за страницей

```csharp run
using System.Linq;

int[] numbers = Enumerable.Range(1, 8).ToArray();
int size = 3;

for (int page = 0; page * size < numbers.Length; page++)
    Console.WriteLine(string.Join(" ", numbers.Skip(page * size).Take(size)));

Console.WriteLine(numbers.Chunk(size).Count());
```

```text output
1 2 3
4 5 6
7 8
3
```

`Skip` пропускает, `Take` берёт. На последней странице элементов может быть меньше, и это не ошибка. `Chunk` сразу режет всё на части.

```quiz csi-q-053
Страницы берут через `Skip` и `Take`, а порядок не задали. Чем это опасно, если данные меняются?
- [x] Элементы могут повториться или пропасть между страницами
- [ ] `Take` бросит исключение
- [ ] Ничем
> Страница имеет смысл только при постоянном порядке. Поэтому сначала `OrderBy`, лучше по уникальному признаку.
```

## Условие остановки

```csharp run
using System.Linq;

int[] charges = { 90, 70, 20, 80 };
Console.WriteLine(string.Join(" ", charges.TakeWhile(charge => charge > 50)));
Console.WriteLine(string.Join(" ", charges.Where(charge => charge > 50)));
```

```text output
90 70
90 70 80
```

`TakeWhile` останавливается на первом неподходящем элементе, а `Where` проверяет все.

```predict csi-q-054
Что выведет программа?
---
using System.Linq;
int[] items = { 5, 1, 4 };
Console.WriteLine(string.Join(" ", items.Take(2).OrderBy(x => x)));
Console.WriteLine(string.Join(" ", items.OrderBy(x => x).Take(2)));
= 1 5
= 1 4
> В первом случае сортировали только два взятых элемента, во втором взяли два самых маленьких.
```

```compare csharp
int[] readings = { 8, 2, 6, 4 };
int[] page = readings.OrderBy(n => n).Skip(2).Take(2).ToArray();
=== python
page = sorted([8, 2, 6, 4])[2:4]
> В C# сначала устанавливается порядок, затем `Skip` пропускает первые два значения, а `Take` берёт следующие два: 6 и 8.
=== javascript
const page = [8, 2, 6, 4].sort((a, b) => a - b).slice(2, 4);
> В C# сначала устанавливается порядок, затем `Skip` пропускает первые два значения, а `Take` берёт следующие два: 6 и 8.
=== typescript
const page: number[] = [8, 2, 6, 4].sort((a, b) => a - b).slice(2, 4);
> В C# сначала устанавливается порядок, затем `Skip` пропускает первые два значения, а `Take` берёт следующие два: 6 и 8.
=== java
int[] page = java.util.stream.IntStream.of(8, 2, 6, 4).sorted().skip(2).limit(2).toArray();
> В C# сначала устанавливается порядок, затем `Skip` пропускает первые два значения, а `Take` берёт следующие два: 6 и 8.
=== cpp
std::vector<int> readings{8, 2, 6, 4};
std::ranges::sort(readings);
auto page = readings | std::views::drop(2) | std::views::take(2);
> В C++ здесь сортируется исходный вектор, а затем берётся представление страницы. LINQ `OrderBy` не меняет исходный массив.
=== c
int compare(const void *left, const void *right) {
    int a = *(const int *)left, b = *(const int *)right;
    return (a > b) - (a < b);
}
int readings[] = {8, 2, 6, 4};
qsort(readings, 4, sizeof readings[0], compare);
int page[] = {readings[2], readings[3]};
> C сначала сортирует массив на месте, затем копирует выбранные элементы. LINQ строит отдельный результат.
=== php
$readings = [8, 2, 6, 4];
sort($readings, SORT_NUMERIC);
$page = array_slice($readings, 2, 2);
> В C# сначала устанавливается порядок, затем `Skip` пропускает первые два значения, а `Take` берёт следующие два: 6 и 8.
=== go
readings := []int{8, 2, 6, 4}
sort.Ints(readings)
page := readings[2:4]
> В C# сначала устанавливается порядок, затем `Skip` пропускает первые два значения, а `Take` берёт следующие два: 6 и 8.
=== kotlin
val page = listOf(8, 2, 6, 4).sorted().drop(2).take(2)
> В C# сначала устанавливается порядок, затем `Skip` пропускает первые два значения, а `Take` берёт следующие два: 6 и 8.
=== swift
let page = Array([8, 2, 6, 4].sorted().dropFirst(2).prefix(2))
> В C# сначала устанавливается порядок, затем `Skip` пропускает первые два значения, а `Take` берёт следующие два: 6 и 8.
=== rust
let mut readings = [8, 2, 6, 4];
readings.sort();
let page: Vec<i32> = readings.into_iter().skip(2).take(2).collect();
> В C# сначала устанавливается порядок, затем `Skip` пропускает первые два значения, а `Take` берёт следующие два: 6 и 8.
```

```work
Страница, которая прыгает
Листаешь список, а строка со второй страницы оказалась и на третьей: пока ты читал, сверху добавили новую. Большие ленты листают не по номеру страницы, а «дай двадцать после этой». Так работает прокрутка в любой соцсети.
```

## Что запомнить

- Ключом сортировки может быть результат любого расчёта.
- Сначала порядок, потом `Skip` и `Take`.
- `TakeWhile` останавливается, `Where` продолжает.
