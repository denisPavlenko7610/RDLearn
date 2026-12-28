# Полиморфизм в C#

Полиморфизм позволяет обращаться к разным объектам через общий базовый тип, а каждый объект выполняет переопределённый метод по-своему. Например, список фигур может хранить круги и прямоугольники, а вызов `Area()` посчитает площадь с учётом фактического типа каждой фигуры.

## Когда применять

Используй полиморфизм, когда несколько типов должны поддерживать одну операцию, но выполнять её по-разному. Объяви метод базового класса как `abstract` или `virtual`, а в производных классах реализуй его с `override`. Тогда код, работающий с базовым типом, сможет вызвать подходящую реализацию без цепочки проверок конкретных типов.

## Вызов `override` выбирается по объекту

Переменная типа `Shape` может ссылаться на объект `Circle` или `Rectangle`. Если вызывается виртуальный метод, C# выбирает переопределение по фактическому типу объекта во время выполнения, а не только по типу переменной.

## Пример

Список `Shape[]` содержит две фигуры. Их `Area()` вызывается одним циклом, но каждая фигура вычисляет собственную площадь. Вторая часть показывает, что `new` скрывает метод, а не переопределяет его: для переменной базового типа вызывается метод базы. Пример рассчитан на .NET 10.

```csharp
using System;
using System.Globalization;

Shape[] shapes = { new Circle(2), new Rectangle(3, 4) };

foreach (Shape shape in shapes)
{
    string area = shape.Area().ToString("F2", CultureInfo.InvariantCulture);
    Console.WriteLine($"{shape.Name}: {area}");
}

Notification notification = new AlertNotification();
notification.Send();

AlertNotification alert = new AlertNotification();
alert.Send();

abstract class Shape
{
    public abstract string Name { get; }
    public abstract double Area();
}

class Circle(double radius) : Shape
{
    public override string Name => "Круг";
    public override double Area() => Math.PI * radius * radius;
}

class Rectangle(double width, double height) : Shape
{
    public override string Name => "Прямоугольник";
    public override double Area() => width * height;
}

class Notification
{
    public void Send() => Console.WriteLine("Общее сообщение");
}

class AlertNotification : Notification
{
    public new void Send() => Console.WriteLine("Срочное сообщение");
}
```

Ожидаемый вывод:

```text
Круг: 12.57
Прямоугольник: 12.00
Общее сообщение
Срочное сообщение
```

## Типичные ошибки

- Ожидать, что метод с `new` будет выбран по фактическому типу объекта: он скрывает член базы, а вызов зависит от типа выражения.
- Забыть `override` или написать `new`, когда нужна динамическая замена реализации: объяви базовый метод виртуальным и переопредели его.
- Считать, что переменная базового типа не может хранить производный объект: может, если объект совместим с этим типом.

## Версия

Пример рассчитан на .NET 10.

## Источники

- [Полиморфизм — основы объектно-ориентированного программирования в C#](https://learn.microsoft.com/dotnet/csharp/fundamentals/object-oriented/polymorphism)