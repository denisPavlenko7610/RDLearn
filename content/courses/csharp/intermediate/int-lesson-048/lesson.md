# Композиция вместо наследования

Наследование говорит «это разновидность», композиция — «в этом есть такая часть». Части проще менять и сочетать.

## Архив Горизонта

В симуляторе были летающий робот и плавающий. Аравинду понадобился тот, кто умеет и то и другое, а у класса в C# только один родитель.

## Умения как части

```csharp run
var scout = new Robot("Scout", new Wings(), new Lamp());
var boat = new Robot("Boat", new Fins(), new Siren());

scout.Act();
boat.Act();

boat.Move = new Wings();
boat.Act();

interface IMove { string Go(); }
interface ISignal { string Send(); }

class Wings : IMove { public string Go() => "flies"; }
class Fins : IMove { public string Go() => "swims"; }
class Lamp : ISignal { public string Send() => "light"; }
class Siren : ISignal { public string Send() => "sound"; }

class Robot
{
    private readonly string name;
    private readonly ISignal signal;
    public IMove Move { get; set; }

    public Robot(string name, IMove move, ISignal signal)
    {
        this.name = name;
        this.signal = signal;
        Move = move;
    }

    public void Act() => Console.WriteLine($"{name} {Move.Go()} with {signal.Send()}");
}
```

```text output
Scout flies with light
Boat swims with sound
Boat flies with sound
```

Два движения и два сигнала дают четыре сочетания, а классов-наследников не понадобилось ни одного. Движение можно заменить у уже созданного робота. Такой приём называют **стратегией**.

```quiz csi-q-095
Есть 4 вида движения и 5 видов сигнала. Сколько классов нужно для всех сочетаний?
- [x] 9 частей при композиции против 20 наследников
- [ ] Одинаково
- [ ] 9 наследников против 20 частей
> Части складываются, наследники перемножаются.
```

## Обёртка добавляет поведение

```csharp run
ISignal signal = new Repeat(new Quiet(new Siren()), 2);
Console.WriteLine(signal.Send());

interface ISignal { string Send(); }

class Siren : ISignal { public string Send() => "SOUND"; }

class Quiet : ISignal
{
    private readonly ISignal inner;
    public Quiet(ISignal inner) => this.inner = inner;
    public string Send() => inner.Send().ToLower();
}

class Repeat : ISignal
{
    private readonly ISignal inner;
    private readonly int times;
    public Repeat(ISignal inner, int times)
    {
        this.inner = inner;
        this.times = times;
    }
    public string Send()
    {
        string text = inner.Send();
        return string.Join(" ", System.Linq.Enumerable.Repeat(text, times));
    }
}
```

```text output
sound sound
```

Обёртка исполняет тот же договор и держит внутри другого исполнителя. Это декоратор: сирена не изменилась, а умеет больше.

## Когда наследование уместно

Если наследник — действительно частный случай и подходит везде, где ждут родителя, наследование проще. Если его берут только ради нескольких готовых методов, лучше взять часть.

## Проверка подстановки

Общий договор `IRectangle` обещает, что ширину и высоту можно менять независимо, а площадь равна их произведению. Один тест проверит этот договор для обеих реализаций:

```csharp run
using System;

var shapes = new IRectangle[] { new Rectangle(), new Square() };
foreach (var shape in shapes)
    CheckResize(shape);

static void CheckResize(IRectangle shape)
{
    shape.Width = 3;
    shape.Height = 4;
    var passed = shape.Area == 12;
    Console.WriteLine(passed
        ? shape.GetType().Name + ": проверка пройдена"
        : shape.GetType().Name + ": договор нарушен, ожидалось 12, получилось " + shape.Area);
}

interface IRectangle
{
    int Width { get; set; }
    int Height { get; set; }
    int Area { get; }
}

class Rectangle : IRectangle
{
    public virtual int Width { get; set; } = 2;
    public virtual int Height { get; set; } = 2;
    public int Area => Width * Height;
}

class Square : Rectangle
{
    public override int Width
    {
        get => base.Width;
        set => base.Width = base.Height = value;
    }

    public override int Height
    {
        get => base.Height;
        set => base.Width = base.Height = value;
    }
}
```

```text output
Rectangle: проверка пройдена
Square: договор нарушен, ожидалось 12, получилось 16
```

`Square` поддерживает равные стороны, но этим нарушает обещание независимого изменения размеров. Поэтому его нельзя безоговорочно подставить вместо изменяемого `Rectangle`; это и есть нарушение принципа подстановки.

```predict csi-q-096
Что выведет программа?
---
INumber n = new Plus(new Twice(new Five()), 1);
Console.WriteLine(n.Get());
interface INumber { int Get(); }
class Five : INumber { public int Get() => 5; }
class Twice : INumber
{
    private readonly INumber inner;
    public Twice(INumber inner) => this.inner = inner;
    public int Get() => inner.Get() * 2;
}
class Plus : INumber
{
    private readonly INumber inner;
    private readonly int add;
    public Plus(INumber inner, int add) { this.inner = inner; this.add = add; }
    public int Get() => inner.Get() + add;
}
= 11
> Внутренняя обёртка удвоила пятёрку, внешняя прибавила один.
```

```work
Собрать врага из настроек
Когда умения это части, нового врага собирает не программист: дизайнер ставит галочки «летает» и «стреляет». С лестницей классов на каждую пару понадобился бы новый класс и новая сборка. Поэтому движки игр устроены из компонентов.
```

## Что запомнить

- Части складываются, наследники перемножаются.
- Стратегия — заменяемая часть, декоратор — обёртка с тем же договором.
- Наследуй, когда это правда разновидность и она сохраняет договор базового типа.
