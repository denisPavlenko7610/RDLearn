# State: поведение зависит от состояния

Отменённый заказ нельзя оплатить, а доставленный — отменить. Пусть за этим следит сам заказ, а не каждый, кто его трогает.

## Архив Горизонта

Заказ был отменён, оплачен и доставлен одновременно. Три флага `bool` разрешали и такое.

## Флаги допускают невозможное

```csharp run
bool paid = true, shipped = true, cancelled = true;
int combinations = 1 << 3;
Console.WriteLine($"сочетаний {combinations}, а настоящих состояний 4");
Console.WriteLine(paid && shipped && cancelled ? "и такое бывает" : "порядок");
```

```text output
сочетаний 8, а настоящих состояний 4
и такое бывает
```

Одно перечисление вместо трёх флагов убирает невозможные сочетания. Осталось описать переходы: из какого состояния в какое можно попасть.

```text
New ──Pay──► Paid ──Ship──► Shipped
 │             │
 └──Cancel──►Cancelled◄──Cancel──┘
```

## Таблица переходов

Для небольшого числа состояний хватает `switch`:

```csharp run
var state = OrderState.New;
foreach (string action in new[] { "pay", "ship", "cancel" })
{
    var next = Next(state, action);
    Console.WriteLine(next is null ? $"{state}: нельзя {action}" : $"{state} -> {next}");
    state = next ?? state;
}

static OrderState? Next(OrderState state, string action) => (state, action) switch
{
    (OrderState.New, "pay") => OrderState.Paid,
    (OrderState.New, "cancel") => OrderState.Cancelled,
    (OrderState.Paid, "ship") => OrderState.Shipped,
    (OrderState.Paid, "cancel") => OrderState.Cancelled,
    _ => null
};

enum OrderState { New, Paid, Shipped, Cancelled }
```

```text output
New -> Paid
Paid -> Shipped
Shipped: нельзя cancel
```

Разрешённое перечислено, а всё остальное запрещено последней строкой. Новое состояние по умолчанию не умеет ничего.

```quiz dp-q-283
Почему лучше перечислить разрешённые переходы, а не запрещённые?
- [x] Забытый переход окажется запрещён, и это заметят сразу
- [ ] Так `switch` работает быстрее
- [ ] Запрещённые переходы нельзя записать в C#
> Забытый запрет пропустил бы неверный переход молча. Безопаснее ошибиться в сторону отказа.
```

## Состояния как объекты

Когда в каждом состоянии много разного поведения, `switch` повторяется в каждом методе. Паттерн State превращает состояние в объект со своими методами.

```csharp run
var drone = new Drone();
for (int second = 1; second <= 4; second++)
    drone.Tick();

interface IDroneState
{
    IDroneState Tick(Drone drone);
}

class Drone
{
    public int Battery { get; set; } = 2;
    private IDroneState state = new Patrol();
    public void Tick()
    {
        state = state.Tick(this);
        Console.WriteLine($"{state.GetType().Name}, заряд {Battery}");
    }
}

class Patrol : IDroneState
{
    public IDroneState Tick(Drone drone) => --drone.Battery > 0 ? this : new Charging();
}

class Charging : IDroneState
{
    public IDroneState Tick(Drone drone) => ++drone.Battery < 2 ? this : new Patrol();
}
```

```text output
Patrol, заряд 1
Charging, заряд 0
Charging, заряд 1
Patrol, заряд 2
```

```text
Drone ──► IDroneState ◄── Patrol ──► Charging
                      ◄── Charging ──► Patrol
```

`Drone` не содержит ни одной проверки состояния. Так пишут поведение врагов в играх: патруль, погоня, атака.

```quiz dp-q-284
State и Strategy выглядят одинаково: объект хранит интерфейс. В чём разница?
- [x] Состояния знают о переходах и сменяют друг друга, стратегию выбирают снаружи
- [ ] Стратегия не может хранить данные
- [ ] В State всегда ровно два класса
> Алгоритм доставки не превращается сам в другой алгоритм, а заказ становится оплаченным сам по себе, от события.
```

## Что запомнить

- Одно состояние вместо набора флагов.
- Перечисляют разрешённые переходы, остальное запрещено.
- Классы состояний нужны, когда поведения много.
