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

## Что запомнить

- Ключом сортировки может быть результат любого расчёта.
- Сначала порядок, потом `Skip` и `Take`.
- `TakeWhile` останавливается, `Where` продолжает.
