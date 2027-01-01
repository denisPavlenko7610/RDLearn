# Проект: обработка заказов

Последний проект курса: заказ от создания до доставки. Каждая часть уже знакома, осталось соединить их так, чтобы правила нельзя было обойти.

## Архив Горизонта

Склад отменил отправленный заказ, вернул деньги, а груз уже летел. В отчёте этот заказ не попал ни в одну графу.

## Договорённости

- `New → Paid → Shipped`, отмена возможна только до отправки;
- при отмене оплаченного заказа деньги возвращают;
- неизвестный номер — ожидаемый отказ, а не авария;
- сумма отчёта сходится: каждый заказ учтён ровно один раз.

## Заказ защищает себя

```csharp run
var order = new Order(1, 300);
Console.WriteLine(order.Ship());
Console.WriteLine(order.Pay());
Console.WriteLine(order.Ship());
Console.WriteLine(order.Cancel());
Console.WriteLine($"{order.Status}, вернуть {order.Refund}");

enum Status { New, Paid, Shipped, Cancelled }

class Order(int id, int sum)
{
    public int Id => id;
    public int Sum => sum;
    public Status Status { get; private set; }
    public int Refund { get; private set; }

    public bool Pay() => Move(Status.New, Status.Paid);
    public bool Ship() => Move(Status.Paid, Status.Shipped);

    public bool Cancel()
    {
        if (Status is Status.Shipped or Status.Cancelled) return false;
        if (Status == Status.Paid) Refund = sum;
        Status = Status.Cancelled;
        return true;
    }

    private bool Move(Status from, Status to)
    {
        if (Status != from) return false;
        Status = to;
        return true;
    }
}
```

```text output
False
True
True
False
Shipped, вернуть 0
```

Статус меняется только методами заказа: `private set` закрывает остальные пути. Возврат денег записан там же, где отмена, поэтому забыть о нём нельзя.

```quiz dp-q-453
Повторный вызов `Cancel` у отменённого оплаченного заказа. Что произойдёт?
- [x] Вернётся `false`, и второй возврат не назначится
- [ ] Возврат станет вдвое больше
- [ ] Заказ снова станет новым
> Повтор команды — обычное дело: пользователь нажал дважды, сеть повторила запрос. Второй вызов не должен ничего портить.
```

## Служба и хранилище

```diagram
Экран <actor> | кнопки «Оплатить», «Отправить»
OrderService | находит заказ
  Do(id, action)

Order | правила переходов
  Pay()
  Ship()
IOrders <interface> | хранилище
  Find(id)

MemoryOrders | словарь
---
Экран -> OrderService: Do(1, Pay)
OrderService -> Order: action
OrderService -> IOrders: Find(1)
MemoryOrders => IOrders
---
1. Экран > OrderService: Экран просит оплатить заказ 1.
2. OrderService > IOrders: Служба находит его в хранилище.
3. OrderService > Order: И вызывает `Pay`. Можно ли оплатить, решает сам заказ.
4. Экран > OrderService: Экран получает «1: Paid» или понятный отказ.
> У каждого одна забота: экран показывает, служба находит, заказ защищает свои правила.
```

```csharp run
using System.Collections.Generic;

var service = new OrderService(new MemoryOrders());
service.Create(1, 300);
service.Create(2, 200);
Console.WriteLine(service.Do(1, order => order.Pay()));
Console.WriteLine(service.Do(2, order => order.Ship()));
Console.WriteLine(service.Do(9, order => order.Pay()));

class Order(int id, int sum)
{
    public int Id => id;
    public int Sum => sum;
    public string Status { get; private set; } = "New";
    public bool Pay() { if (Status != "New") return false; Status = "Paid"; return true; }
    public bool Ship() { if (Status != "Paid") return false; Status = "Shipped"; return true; }
}

interface IOrders
{
    Order? Find(int id);
    void Add(Order order);
}

class MemoryOrders : IOrders
{
    private readonly Dictionary<int, Order> items = new();
    public Order? Find(int id) => items.GetValueOrDefault(id);
    public void Add(Order order) => items.Add(order.Id, order);
}

class OrderService(IOrders orders)
{
    public void Create(int id, int sum) => orders.Add(new Order(id, sum));

    public string Do(int id, Func<Order, bool> action)
    {
        var order = orders.Find(id);
        if (order is null) return $"{id}: нет такого заказа";
        return action(order) ? $"{id}: {order.Status}" : $"{id}: нельзя, сейчас {order.Status}";
    }
}
```

```text output
1: Paid
2: нельзя, сейчас New
9: нет такого заказа
```

Служба находит заказ, вызывает его метод и объясняет отказ. Правил переходов в ней нет.

```pairs
Соедини решение в проекте и знакомую идею.
статус меняют только методы заказа = инвариант класса
Find возвращает null = договор репозитория
отчёт только читает = запрос из CQRS
служба не создаёт хранилище = внедрение зависимости
> Полный паттерн State здесь не понадобился: переходов мало, хватило одного метода `Move`.
```

```quiz dp-q-454
Отчёт складывает заказы по статусам. Как проверить, что ни один не потерян?
- [x] Сумма по всем графам равна общему числу заказов
- [ ] В отчёте нет пустых строк
- [ ] Все графы больше нуля
> Это инвариант отчёта. Его проверяют в тесте на любых данных, даже не зная заранее каждую графу.
```

## Проверка суммы возврата

Тестовый заказ на 300 уже оплачен и отменён до отправки. Экран читает сумму возврата. До обновления страницы и после него клиент ожидает 300. Достаточно ли этого, чтобы исключить двойное перечисление денег?

```compare aspnet
return Results.Ok(order.Refund);
=== express
return res.json(order.refund);
> Маршрут только читает сохранённое значение. Повторная отмена при открытии страницы изменила бы смысл запроса.
=== fastapi
return order.refund
> Одинаковая сумма на экране не доказывает однократность перевода. В тестовой модели стоит отдельно посчитать обращения к операции возврата.
=== django
return JsonResponse({"value": order.refund})
> Сравни с отменой неоплаченного заказа. Для него ожидается нулевой возврат при том же статусе отмены.
=== spring
return ResponseEntity.ok(order.refund());
> Если внешний платёжный сервис заменён тестовым объектом, проверь число вызовов и сумму каждого вызова отдельно.
```

```work
Два клика по кнопке «Оплатить»
Самый частый сбой в заказах: человек нажал дважды, и заказов стало два. Поэтому клиент присылает ключ операции, а сервер по нему узнаёт повтор. Второй частый случай: последний товар купили двое. Остаток уменьшают одной командой в базе с условием, а не читают и потом записывают.
```

## Что запомнить

- Правила переходов живут в самом заказе.
- Служба соединяет хранилище и заказ, но правил не дублирует.
- Повторная команда не должна ничего ломать.
