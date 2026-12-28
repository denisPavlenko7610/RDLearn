# Абстрактные классы

Иногда базовый класс знает, что метод нужен, но не знает, как его выполнить. Тогда метод оставляют без тела и требуют написать его в наследнике.

## Архив Горизонта

Отчёты станции выглядят одинаково: заголовок, содержимое, подпись. Отличается только середина, но каждый раз кто-нибудь забывает подпись.

## Класс с пропуском

```csharp run
Report[] reports = { new EnergyReport(), new RepairReport() };

foreach (Report report in reports) report.Print();

abstract class Report
{
    public void Print()
    {
        Console.WriteLine("== Horizon ==");
        Console.WriteLine(Body());
    }

    protected abstract string Body();
}

class EnergyReport : Report
{
    protected override string Body() => "Energy: 80";
}

class RepairReport : Report
{
    protected override string Body() => "Repairs: 2";
}
```

```text output
== Horizon ==
Energy: 80
== Horizon ==
Repairs: 2
```

`Print` один на всех и сам вызывает `Body` наследника. `abstract` перед методом означает «тела нет, наследник обязан написать». `protected` открывает метод только наследникам.

```csharp run broken
Report report = new Report();

abstract class Report
{
    protected abstract string Body();
}
```

Объект абстрактного класса создать нельзя: в нём есть пропуск. Нужен конкретный наследник.

## Абстрактный класс или интерфейс

| | Абстрактный класс | Интерфейс |
| --- | --- | --- |
| Поля и конструктор | есть | нет |
| Сколько можно подключить | один | сколько угодно |
| Когда нужен | общий код у близких видов | общее умение у разных классов |

```quiz csj-q-031
Робот и дверь умеют отчитываться о состоянии, но больше у них нет ничего общего. Что выбрать?
- [ ] Общий абстрактный класс
- [x] Интерфейс `IStatus`
- [ ] Статический класс
> Общего кода нет, есть только общее умение. Для этого и нужен интерфейс.
```

```predict csj-q-032
Что выведет программа?
---
Shape shape = new Square(3);
Console.WriteLine(shape.Describe());

abstract class Shape
{
    public abstract int Area();
    public string Describe() => $"Area {Area()}";
}

class Square : Shape
{
    private int side;
    public Square(int side) { this.side = side; }
    public override int Area() => side * side;
}
= Area 9
> `Describe` написан в базовом классе, но `Area` вызывается у настоящего объекта.
```

## Что запомнить

- Абстрактный метод не имеет тела и обязателен для наследника.
- Объект абстрактного класса создать нельзя.
- Общий код — абстрактный класс, общее умение — интерфейс.
