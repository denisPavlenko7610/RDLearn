# Перегрузка операторов в C#

Перегрузка оператора задаёт, что означает привычный знак для созданного тобой типа. Например, для координат можно определить сложение через `+`, чтобы записать `first + second`, а не вызывать отдельный метод.

## Оператор создаёт новое значение

Оператор объявляют как `public static`: он не вызывается у одного объекта, а получает оба операнда параметрами. Хотя выражение выглядит как обычное сложение, реализация должна вернуть результат и не менять исходные операнды. Так поведение остаётся предсказуемым, если то же значение используется в другом месте.

Если перегружаешь сравнение `==`, объяви вместе с ним и `!=`. Для согласованности сравнения в типе также переопределяют `Equals` и `GetHashCode`.

## Пример

Структура `Point` представляет координаты. Оператор `+` создаёт новую точку, а `==` и `!=` сравнивают обе координаты. Пример рассчитан на .NET 11.

```csharp
using System;

Point start = new(3, 5);
Point shift = new(2, -1);
Point destination = start + shift;
Point target = new(5, 4);

Console.WriteLine($"Новая точка: ({destination.X}, {destination.Y})");
Console.WriteLine($"Исходная точка: ({start.X}, {start.Y})");
Console.WriteLine($"Совпадает с целью: {destination == target}");
Console.WriteLine($"Отличается от начала: {destination != start}");

readonly struct Point : IEquatable<Point>
{
    public Point(int x, int y)
    {
        X = x;
        Y = y;
    }

    public int X { get; }
    public int Y { get; }

    public static Point operator +(Point left, Point right)
    {
        return new Point(left.X + right.X, left.Y + right.Y);
    }

    public static bool operator ==(Point left, Point right)
    {
        return left.Equals(right);
    }

    public static bool operator !=(Point left, Point right)
    {
        return !left.Equals(right);
    }

    public bool Equals(Point other)
    {
        return X == other.X && Y == other.Y;
    }

    public override bool Equals(object? obj)
    {
        return obj is Point other && Equals(other);
    }

    public override int GetHashCode()
    {
        return HashCode.Combine(X, Y);
    }
}
```

Ожидаемый вывод:

```text
Новая точка: (5, 4)
Исходная точка: (3, 5)
Совпадает с целью: True
Отличается от начала: True
```

При вычислении `start + shift` метод оператора получает две точки и возвращает третью. Поэтому `start` остаётся `(3, 5)`. Сравнения возвращают `true`, когда совпадают обе координаты, и `false` в противном случае.

## Типичные ошибки

- Объявлять пользовательский оператор нестатическим: оператор перегрузки объявляется `public static`.
- Менять один из операндов внутри `operator +`: лучше вернуть новое значение, оставив исходные данные прежними.
- Перегрузить `==`, но забыть `!=`: эти операторы сравнения нужно объявлять вместе и согласовать с `Equals`.
- Сравнивать только одну координату: равенство точек должно учитывать и `X`, и `Y`.

## Версия

Пример рассчитан на .NET 11.

## Источники

- [Перегрузка операторов — справочник по C#](https://learn.microsoft.com/dotnet/csharp/language-reference/operators/operator-overloading)