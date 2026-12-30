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

```diagram
New <step> | заказ создан
Paid <step> | оплачен
Shipped <step> | отправлен

Cancelled <step> | отменён
---
New -> Paid: pay
Paid -> Shipped: ship
New -> Cancelled: cancel
Paid -> Cancelled: cancel
---
1. New > Paid: Новый заказ можно оплатить.
2. Paid > Shipped: Оплаченный можно отправить.
3. Paid > Cancelled: Или отменить с возвратом денег.
4. Shipped: Из отправленного стрелок нет: отменить его уже нельзя.
> Состояние всегда одно, и видны все разрешённые переходы.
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

```diagram
Drone | дрон | Context
  Battery
  Tick()
IDroneState <interface> | чем занят сейчас | State
  Tick(drone)

Patrol | тратит заряд
Charging | набирает заряд
---
Drone -> IDroneState: state
Patrol => IDroneState
Charging => IDroneState
Patrol ..> Charging: заряд 0
Charging ..> Patrol: заряд 2
---
1. Drone > IDroneState: Каждую секунду дрон спрашивает текущее состояние.
2. IDroneState > Patrol: В патруле заряд падает.
3. Patrol > Charging: Заряд кончился, и `Patrol` возвращает следующее состояние.
4. Charging > Patrol: Зарядившись, дрон возвращается в патруль. Ни одного `if` в самом дроне.
> Состояния сами решают, кто следующий. В этом отличие от Strategy.
```

`Drone` не содержит ни одной проверки состояния. Так пишут поведение врагов в играх: патруль, погоня, атака.

```quiz dp-q-284
State и Strategy выглядят одинаково: объект хранит интерфейс. В чём разница?
- [x] Состояния знают о переходах и сменяют друг друга, стратегию выбирают снаружи
- [ ] Стратегия не может хранить данные
- [ ] В State всегда ровно два класса
> Алгоритм доставки не превращается сам в другой алгоритм, а заказ становится оплаченным сам по себе, от события.
```

```compare unity
animator.SetBool("Running", speed > 0.1f);
=== unreal
StateTree->SendStateTreeEvent(RunTag);
> State Tree собирают в редакторе, код только присылает события.
=== godot
$AnimationTree["parameters/playback"].travel("run")
> Дерево анимаций само найдёт путь между состояниями.
=== roblox
humanoid.StateChanged:Connect(function(old, new) print(old, new) end)
> Состояния тела уже есть, за ними остаётся следить.
```

```work
Заказ отменён и доставлен
Такие строки находят в базе, где состояние записано тремя галочками. Поэтому переходы проверяет и код, и сама база: `UPDATE … WHERE status = 'paid'`. Если строк обновилось ноль, кто-то успел раньше. А диаграмму состояний рисуют вместе с заказчиком: половина споров заканчивается у доски.
```

## Что запомнить

- Одно состояние вместо набора флагов.
- Перечисляют разрешённые переходы, остальное запрещено.
- Классы состояний нужны, когда поведения много.
