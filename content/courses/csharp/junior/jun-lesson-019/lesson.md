# LINQ: сортировка, группировка и агрегаты

`Where` и `Select` отбирают и меняют данные. Для отчёта нужны ещё порядок, группы и итоги.

## Архив Горизонта

Кай хочет видеть нагрузку по районам, самых уставших роботов и среднее за ночь. Иона готовит три таблицы вручную.

## Порядок по двум признакам

```csharp run
using System.Linq;

string[] parts = { "wire", "nut", "bolt", "cog" };

foreach (string part in parts.OrderBy(p => p.Length).ThenBy(p => p))
{
    Console.WriteLine(part);
}

Console.WriteLine(parts.OrderByDescending(p => p.Length).First());
```

```text output
cog
nut
bolt
wire
wire
```

`ThenBy` работает, когда первый признак совпал. Элементы с равным признаком сохраняют исходный порядок, поэтому в последней строке первой оказалась `wire`, а не `bolt`.

## Итоги

```csharp run
using System.Linq;

int[] charges = { 40, 90, 20 };
int total = charges.Sum(charge => charge);

Console.WriteLine(total);
Console.WriteLine((double)total / charges.Length);
Console.WriteLine(charges.Min());
Console.WriteLine(charges.Any(charge => charge < 10));
Console.WriteLine(charges.All(charge => charge > 10));
```

```text output
150
50
20
False
True
```

`Sum` складывает то, что вернула лямбда: для списка роботов это был бы `robot => robot.Charge`. Для среднего в .NET есть готовый `Average`, но в браузерной среде курса он недоступен, поэтому здесь сумма делится на количество.

```quiz csj-q-037
Список пуст. Какой вызов остановит программу исключением?
- [ ] `Sum()`
- [x] `Average()`
- [ ] `Any()`
> Сумма пустого списка — ноль, `Any` отвечает `false`, а среднее от ничего посчитать нельзя.
```

## Группы

`GroupBy` раскладывает элементы по признаку. У группы есть `Key` — сам признак, а внутри лежат подходящие элементы.

```csharp run
using System.Linq;

string[] events = { "north:gate", "east:lamp", "north:door" };

foreach (var group in events.GroupBy(e => e.Split(':')[0]))
{
    Console.WriteLine($"{group.Key}: {group.Count()}");
}
```

```text output
north: 2
east: 1
```

`var` просит компилятор самому вывести тип: полное имя типа группы длинное и ничего не объясняет.

```predict csj-q-038
Что выведет программа?
---
using System.Linq;

int[] numbers = { 1, 2, 3, 4, 5 };
foreach (var group in numbers.GroupBy(n => n % 2))
{
    Console.WriteLine($"{group.Key}: {group.Sum(n => n)}");
}
= 1: 9
= 0: 6
> Первой появилась единица, её остаток 1, поэтому группа нечётных идёт первой: 1 + 3 + 5.
```

## Что запомнить

- `OrderBy` и `ThenBy` задают порядок, `OrderByDescending` — обратный.
- `GroupBy` создаёт группы с признаком в `Key`.
- Перед `Average`, `Min`, `Max` и `First` убедись, что элементы есть.
