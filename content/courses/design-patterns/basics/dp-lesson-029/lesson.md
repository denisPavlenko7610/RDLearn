# Strategy: заменяемый алгоритм

Цена доставки считается по-разному, а заказ один. Вынем расчёт наружу, чтобы его можно было менять, как насадку.

## Архив Горизонта

Способ доставки дронами добавили в метод из двухсот строк. Заодно сломали курьеров: их ветка стояла строкой ниже.

## Алгоритм за интерфейсом

```csharp run
var order = new Order(weight: 4);
foreach (IDelivery delivery in new IDelivery[] { new Courier(), new Drone() })
    Console.WriteLine($"{delivery.GetType().Name}: {order.Cost(delivery)}");

interface IDelivery
{
    int Price(int weight);
}

class Courier : IDelivery
{
    public int Price(int weight) => 100 + weight * 20;
}

class Drone : IDelivery
{
    public int Price(int weight) => weight <= 5 ? 150 : throw new InvalidOperationException("слишком тяжело");
}

class Order(int weight)
{
    public int Cost(IDelivery delivery) => delivery.Price(weight);
}
```

```text output
Courier: 180
Drone: 150
```

Strategy: семейство взаимозаменяемых алгоритмов с одним интерфейсом. `Order` не меняется при появлении нового способа, а каждый алгоритм проверяется отдельно.

```diagram
Order | заказ весом 4 кг | Context
  Cost(delivery)
IDelivery <interface> | способ доставки | Strategy
  Price(weight)

Courier | 100 + 20 за кг
Drone | 150, до 5 кг
---
Order -> IDelivery: сколько стоит?
Courier => IDelivery
Drone => IDelivery
---
1. Order > IDelivery: Заказ просит посчитать цену и не знает правил.
2. IDelivery > Courier: Выбран курьер: 100 + 4 × 20 = 180.
3. IDelivery > Drone: Выбран дрон: 150. Код заказа тот же.
> Способ доставки меняют снаружи. Новый способ добавится классом, `Order` останется прежним.
```

## Стратегия-функция

Если у алгоритма один метод и нет данных, класс не обязателен. В C# функция — тоже значение:

```csharp run
using System.Collections.Generic;

var prices = new Dictionary<string, Func<int, int>>
{
    ["курьер"] = weight => 100 + weight * 20,
    ["самовывоз"] = _ => 0,
};
Console.WriteLine(prices["курьер"](4));
Console.WriteLine(prices["самовывоз"](4));
```

```text output
180
0
```

Стратегии-функции ты уже передаёшь постоянно: `OrderBy(x => x.Age)`, `Where(x => x > 0)`, `list.Sort(comparer)`.

```quiz dp-q-293
Когда стратегии всё-таки нужен отдельный класс?
- [x] У неё есть настройки, несколько методов или своё имя в журнале
- [ ] Всегда: делегат не считается паттерном
- [ ] Когда стратегий больше двух
> Класс удобно назвать, настроить через конструктор и проверить. Функция короче, когда всё это не нужно.
```

## Кто выбирает

```bug
Новый способ доставки снова заставляет править `Order`. Какая строка мешает?
---
class Order(int weight)
{
    public int Cost(string kind)
    {
        IDelivery delivery = kind == "drone" ? new Drone() : new Courier(); <-
        return delivery.Price(weight);
    }
}
> Алгоритмы вынесли, а выбор остался внутри. Стратегию получают снаружи, а выбирают там, где знают условия: в настройках, на экране, в фабрике.
```

```fill dp-q-294
Сортировка по расстоянию до станции. Какая стратегия подойдёт?
---
var ships = new List<(string Name, int Distance)> { ("Орион", 90), ("Кай", 15) };
Console.WriteLine(ships.[[MinBy(s => s.Distance)|MinBy(s => s.Name)|Min(s => s.Distance)]].Name);
> `MinBy` вернёт весь элемент с наименьшим расстоянием, а `Min` — только само расстояние, у числа нет `Name`.
```

Два алгоритма, которые не будут меняться, спокойно живут в `if`. Стратегия добавляет косвенность: чтобы понять, что посчитается, нужно найти, кого передали.

## Два тарифа для одной посылки

В заказе груз весом 4 кг. Запроси цену курьера и дрона для одного заказа. Ожидаются 180 и 150. Что изменится при весе 6 кг?

```compare aspnet
return Results.Ok(new[] { order.Cost(courier), order.Cost(drone) });
=== express
return res.json([order.cost(courier), order.cost(drone)]);
> Один заказ принимает две стратегии по очереди. Убедись, что первый расчёт не меняет вес для второго.
=== fastapi
return [order.cost(courier), order.cost(drone)]
> Ограничение в 5 кг принадлежит дрону. Для курьера при весе 6 кг всё ещё можно получить цену 220.
=== django
return JsonResponse({"value": [order.cost(courier), order.cost(drone)]})
> Если второй расчёт завершится исключением, ответ со списком не появится. Для показа доступных тарифов обрабатывай отказ каждой стратегии отдельно.
=== spring
return ResponseEntity.ok(List.of(order.cost(courier), order.cost(drone)));
> Список фиксирует порядок тарифов. При добавлении третьего способа доставки удобнее возвращать вместе с ценой имя тарифа.
```

```work
Настройка вместо кода
Правило доставки хотят менять без новой версии: сегодня «по весу», на праздники «бесплатно». Стратегии регистрируют по именам, а имя приходит из настроек. Одна мелочь спасает ночь: если имя не нашлось, программа говорит об этом на старте, а не на первом заказе.
```

## Что запомнить

- Strategy прячет алгоритм за интерфейсом или делегатом.
- Клиент получает стратегию, а не выбирает её.
- Для одного метода без данных хватает функции.
