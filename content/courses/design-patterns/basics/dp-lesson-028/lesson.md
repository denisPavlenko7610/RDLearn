# State

Ты научишься менять поведение объекта вместе с его состоянием.

## Архив Горизонта

Отменённый заказ всё равно оплачивали: проверки состояния были разбросаны по методам.

## Проверки повсюду

```csharp
if (status == "new") { /* оплата */ }
else if (status == "cancelled") { /* отказ */ }
// то же самое в Ship, Cancel, Refund
```

## Состояние как объект

```csharp run
var order = new Order();
Console.WriteLine(order.Pay());
Console.WriteLine(order.Cancel());
Console.WriteLine(order.Pay());

interface IState
{
    string Name { get; }
    IState Pay();
    IState Cancel();
}

class New : IState
{
    public string Name => "новый";
    public IState Pay() => new Paid();
    public IState Cancel() => new Cancelled();
}

class Paid : IState
{
    public string Name => "оплачен";
    public IState Pay() => throw new InvalidOperationException("уже оплачен");
    public IState Cancel() => new Cancelled();
}

class Cancelled : IState
{
    public string Name => "отменён";
    public IState Pay() => throw new InvalidOperationException("заказ отменён");
    public IState Cancel() => this;
}

class Order
{
    private IState state = new New();

    public string Pay() => Change(() => state.Pay());
    public string Cancel() => Change(() => state.Cancel());

    private string Change(Func<IState> next)
    {
        try
        {
            state = next();
            return state.Name;
        }
        catch (InvalidOperationException error)
        {
            return $"отказ: {error.Message}";
        }
    }
}
```

```text output
оплачен
отменён
отказ: заказ отменён
```

Каждое состояние само знает, какие переходы разрешены.

```quiz dp-q-281
Где описаны переходы из состояния?
- [x] В самом объекте состояния
- [ ] В каждом вызывающем коде
- [ ] В конфигурации компилятора
> Недопустимое действие отклоняется на месте.
```

```text
New → Paid → Cancelled
New → Cancelled
```

## Компромисс

Для трёх состояний и двух действий достаточно перечисления и `switch`-выражения. Классы окупаются, когда у состояний разное поведение.

```quiz dp-q-282
Когда хватит enum и switch?
- [x] Когда состояний мало и поведение простое
- [ ] Когда переходов десятки
- [ ] Когда поведение сильно различается
> Не усложняй раньше времени.
```

## Что запомнить

- Переходы живут в состояниях.
- Запрещённое действие отклоняется явно.
- Простые случаи — `switch`.
