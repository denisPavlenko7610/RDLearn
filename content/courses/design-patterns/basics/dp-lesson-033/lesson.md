# Repository

Ты научишься отделять работу с набором объектов от способа их хранения.

## Архив Горизонта

SQL-строки расползлись по всему приложению, и проверить поиск заказа без базы было нельзя.

## Контракт хранилища

```csharp run
using System.Collections.Generic;

IOrderRepository repository = new MemoryOrders();
repository.Add(new Order(1, "фильтр"));
Console.WriteLine(repository.Find(1)?.Item);
Console.WriteLine(repository.Find(2) is null);

record Order(int Id, string Item);

interface IOrderRepository
{
    void Add(Order order);
    Order? Find(int id);
}

class MemoryOrders : IOrderRepository
{
    private readonly Dictionary<int, Order> orders = new();

    public void Add(Order order)
    {
        if (!orders.TryAdd(order.Id, order))
            throw new InvalidOperationException("номер уже занят");
    }

    public Order? Find(int id) => orders.GetValueOrDefault(id);
}
```

```text output
фильтр
True
```

Что вернуть, если заказа нет, и что делать с повтором номера — это часть контракта, а не случайность реализации.

```quiz dp-q-331
Что решает контракт репозитория про отсутствующий объект?
- [x] Что вернуть или какое исключение бросить
- [ ] Какой движок базы использовать
- [ ] Как называется таблица
> Вызывающий должен знать это заранее.
```

```text
Сервис → IOrderRepository ← MemoryOrders, SqlOrders
```

## Компромисс

Обёртка поверх EF Core часто повторяет `DbSet` и прячет полезные возможности. Репозиторий нужен, когда он говорит языком задачи, а не языком таблиц.

```quiz dp-q-332
Когда репозиторий поверх ORM лишний?
- [x] Когда он только пересказывает методы ORM
- [ ] Когда он задаёт язык предметной области
- [ ] Когда нужна замена на память в тесте
> Абстракция без смысла стоит кода.
```

## Что запомнить

- Интерфейс в терминах задачи.
- Отсутствие объекта определено контрактом.
- Не оборачивай ORM по привычке.
