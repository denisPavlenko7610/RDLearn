# Strategy

Ты научишься менять алгоритм, не меняя того, кто им пользуется.

## Архив Горизонта

Расчёт доставки оброс условиями: челнок, дрон, курьер и ещё самовывоз.

## Интерфейс алгоритма

```csharp run
var order = new Order(new Shuttle());
Console.WriteLine(order.Cost(4));
order.Delivery = new Pickup();
Console.WriteLine(order.Cost(4));

interface IDelivery
{
    int Cost(int weight);
}

class Shuttle : IDelivery
{
    public int Cost(int weight) => 100 + weight * 10;
}

class Pickup : IDelivery
{
    public int Cost(int weight) => 0;
}

class Order(IDelivery delivery)
{
    public IDelivery Delivery { get; set; } = delivery;

    public int Cost(int weight)
    {
        if (weight < 0)
            throw new ArgumentOutOfRangeException(nameof(weight));
        return Delivery.Cost(weight);
    }
}
```

```text output
140
0
```

`Order` не меняется, когда добавляют новый способ.

## Стратегия как функция

Для алгоритма из одного метода хватит делегата.

```csharp run
Func<int, int> shuttle = weight => 100 + weight * 10;
Func<int, int> drone = weight => 50 + weight * 30;
foreach (var strategy in new[] { shuttle, drone })
    Console.WriteLine(strategy(4));
```

```text output
140
170
```

```quiz dp-q-291
Что меняется при смене стратегии?
- [x] Алгоритм, а не код клиента
- [ ] Клиент и алгоритм
- [ ] Только имя переменной
> Клиент знает лишь интерфейс.
```

```text
Order → IDelivery ← Shuttle, Pickup
```

## Компромисс

Два неизменных варианта проще записать `switch`. Стратегия оправдана, когда варианты появляются или выбираются во время работы.

```quiz dp-q-292
Когда делегата достаточно вместо интерфейса?
- [x] Когда стратегия — один метод без состояния
- [ ] Когда у неё много методов
- [ ] Когда нужна иерархия
> Функция проще класса.
```

## Что запомнить

- Алгоритм передают снаружи.
- Делегат — тоже стратегия.
- Не выноси то, что не меняется.
