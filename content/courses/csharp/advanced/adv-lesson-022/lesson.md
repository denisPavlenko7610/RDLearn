# SelectMany: разворачиваем вложенное

У каждого робота свой список деталей, а складу нужен один общий. Развернём списки в поток.

## Архив Горизонта

У каждого робота был свой список деталей, а склад просил общий.

## Один поток

```csharp run
using System.Linq;

var robots = new[]
{
    (Name: "Кай", Parts: new[] { "фильтр", "кабель" }),
    (Name: "Рен", Parts: new[] { "насос" })
};
foreach (var part in robots.SelectMany(r => r.Parts))
    Console.WriteLine(part);
```

```text output
фильтр
кабель
насос
```

`SelectMany` перечисляет внешний список и по очереди выдаёт элементы каждого внутреннего. Ничего не копируется заранее.

## С сохранением владельца

```csharp run
using System.Linq;

var robots = new[] { (Name: "Кай", Parts: new[] { "фильтр", "кабель" }) };
var rows = robots.SelectMany(r => r.Parts, (r, part) => $"{r.Name}: {part}");
Console.WriteLine(string.Join("; ", rows));
```

```text output
Кай: фильтр; Кай: кабель
```

Второй аргумент получает и внешний, и внутренний элемент.

```quiz csa-q-221
Что делает SelectMany?
- [x] Разворачивает вложенные последовательности в одну
- [ ] Выбирает несколько полей одного объекта
- [ ] Сортирует вложенные списки
> Из списка списков получается один поток.
```

```predict csa-q-223
Сколько элементов даст каждый запрос?
---
using System.Linq;

int[][] grid = { new[] { 1, 2, 3 }, new[] { 4 } };
Console.WriteLine($"{grid.Select(row => row).Count()} {grid.SelectMany(row => row).Count()}");
= 2 4
> `Select` сохраняет число внешних элементов: две строки. `SelectMany` выдаёт содержимое всех строк подряд.
```

## Свой оператор

```csharp run
using System.Collections.Generic;

var grid = new[] { new[] { 1, 2 }, System.Array.Empty<int>(), new[] { 3 } };
Console.WriteLine(string.Join(",", Flatten(grid)));

static IEnumerable<int> Flatten(IEnumerable<int[]> source)
{
    foreach (var row in source)
        foreach (var item in row)
            yield return item;
}
```

```text output
1,2,3
```

Двойной цикл с `yield` делает то же самое и читается так же понятно. Свой метод уместен, когда нужны проверки или подсчёт по пути.

```quiz csa-q-222
Что даст развёртка списка, где один из внутренних пуст?
- [x] Пустой список ничего не добавит
- [ ] Ошибку
- [ ] Пустое значение в результате
> Перебор пустого списка не выдаёт элементов.
```

```work
Имена вместо цепочки
Свои операторы заводят, когда один кусок цепочки повторился в третий раз: `orders.Unpaid()`, `rows.WithoutTests()`. Читается как речь. Если оператор нужен в одном месте, хватит обычной переменной.
```

## Что запомнить

- `SelectMany` лениво разворачивает вложенность.
- Второй селектор сохраняет владельца.
- Пустые списки не мешают.
