# LSP: наследник вместо базового

Ты научишься замечать, когда наследник нарушает ожидания вызывающего кода.

## Архив Горизонта

Замена обычного бака на аварийный сломала расчёт: аварийный молча ничего не принимал.

## Квадрат и прямоугольник

```csharp run
Rectangle shape = new Square();
shape.Width = 4;
shape.Height = 5;
Console.WriteLine(shape.Width * shape.Height);

class Rectangle
{
    public virtual int Width { get; set; }
    public virtual int Height { get; set; }
}

class Square : Rectangle
{
    public override int Width
    {
        set { base.Width = value; base.Height = value; }
    }
    public override int Height
    {
        set { base.Width = value; base.Height = value; }
    }
}
```

```text output
25
```

Код ждал 20, получил 25. Квадрат не может подменить изменяемый прямоугольник: он нарушает договор «ширина и высота независимы».

```quiz dp-q-041
Что требует LSP?
- [x] Наследник работает там, где ждут базовый тип
- [ ] Наследник повторяет код базового класса
- [ ] Наследование должно быть везде
> Вызывающий не должен проверять, кто перед ним.
```

## Общий договор без ложного родства

```csharp run
using System.Collections.Generic;

var shapes = new List<IShape> { new Rect(4, 5), new SquareShape(4) };
foreach (var shape in shapes)
    Console.WriteLine(shape.Area());

interface IShape
{
    int Area();
}

record Rect(int Width, int Height) : IShape
{
    public int Area() => Width * Height;
}

record SquareShape(int Side) : IShape
{
    public int Area() => Side * Side;
}
```

```text output
20
16
```

Общего достаточно для задачи: обе фигуры умеют считать площадь.

```text
IShape ← Rect, SquareShape
```

```quiz dp-q-042
Наследник бросает NotSupportedException на методе базового. Это признак?
- [x] Нарушения LSP
- [ ] Хорошей инкапсуляции
- [ ] Правильного контракта
> Обещанное базовым типом не выполняется.
```

## Компромисс

Интерфейс вместо наследования теряет общий код, зато не обещает лишнего. Неизменяемые объекты убирают большую часть таких проблем.

## Что запомнить

- Договор базового типа выполняется наследником.
- «Является» в жизни не значит «подменяет» в коде.
- Обещай только то, что выполнишь.
