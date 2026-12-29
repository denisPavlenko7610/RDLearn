# Проект: обработка заказов

Ты соберёшь жизненный цикл заказа, хранение, отмену и отчёт, не нарушая инвариантов.

## Архив Горизонта

Склад принимал заказы, отменял отправленные и терял их из отчёта.

## Договорённости

- Заказ: `New → Paid → Shipped`, отмена только до отправки.
- Хранилище знает, что делать с неизвестным номером.
- Отчёт только читает.

```csharp run
using System.Collections.Generic;

var shop = new Shop();
shop.Create(1);
shop.Create(2);
Console.WriteLine(shop.Pay(1));
Console.WriteLine(shop.Ship(1));
Console.WriteLine(shop.Cancel(1));
Console.WriteLine(shop.Cancel(2));
Console.WriteLine(shop.Cancel(9));
Console.WriteLine(shop.Report());

enum Status
{
    New,
    Paid,
    Shipped,
    Cancelled
}

class Shop
{
    private readonly Dictionary<int, Status> orders = new();

    public void Create(int id) => orders.Add(id, Status.New);

    public string Pay(int id) => Move(id, Status.New, Status.Paid);
    public string Ship(int id) => Move(id, Status.Paid, Status.Shipped);

    public string Cancel(int id)
    {
        if (!orders.TryGetValue(id, out var status))
            return $"{id}: нет заказа";
        if (status == Status.Shipped)
            return $"{id}: уже отправлен";
        orders[id] = Status.Cancelled;
        return $"{id}: отменён";
    }

    public string Report()
    {
        var counts = new SortedDictionary<string, int>(StringComparer.Ordinal);
        foreach (var status in orders.Values)
            counts[status.ToString()] = counts.GetValueOrDefault(status.ToString()) + 1;
        var parts = new List<string>();
        foreach (var (name, count) in counts)
            parts.Add($"{name}={count}");
        return string.Join(", ", parts);
    }

    private string Move(int id, Status from, Status to)
    {
        if (!orders.TryGetValue(id, out var status) || status != from)
            return $"{id}: отказ";
        orders[id] = to;
        return $"{id}: {to}";
    }
}
```

```text output
1: Paid
1: Shipped
1: уже отправлен
2: отменён
9: нет заказа
Cancelled=1, Shipped=1
```

Каждый переход проверяется в одном месте, поэтому отправленный заказ нельзя отменить.

```quiz dp-q-451
Где удобно проверять допустимость перехода?
- [x] В объекте, который владеет статусом
- [ ] В коде отчёта
- [ ] В каждом вызывающем месте
> Тогда правило нельзя обойти.
```

```quiz dp-q-452
Что должен делать отчёт?
- [x] Только читать
- [ ] Менять статусы
- [ ] Удалять отменённые
> Запрос не меняет состояние.
```

## Что запомнить

- Инварианты в одном месте.
- Неизвестный номер — часть контракта.
- Отчёт ничего не меняет.
