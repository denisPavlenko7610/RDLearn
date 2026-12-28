# Модификаторы доступа в C#

Модификаторы доступа определяют, откуда можно обращаться к типу или его члену. Они помогают скрыть внутреннее состояние объекта и оставить снаружи только безопасные операции. Например, заряд робота можно хранить в закрытом поле, а менять его через открытый метод.

## Кому виден член типа

- `public` — доступен из любого кода, которому виден содержащий тип.
- `private` — доступен внутри объявившего его класса или структуры.
- `protected` — доступен внутри объявившего типа и его наследников.
- `internal` — доступен в пределах той же сборки, то есть собранного проекта.

У членов класса и структуры уровень доступа по умолчанию `private`. У класса или структуры верхнего уровня, объявленных прямо в пространстве имён, по умолчанию `internal`. Явно указывай уровень доступа, когда это помогает понять намерение кода.

## Пример

Класс `Robot` хранит заряд в `private`-поле, а изменение и вывод предоставляет через `public`-методы. `protected`-метод доступен наследнику `ServiceRobot`, а `internal`-константу можно использовать из другого кода той же сборки. Пример рассчитан на .NET 10.

```csharp
using System;

Robot robot = new("Байт");
robot.Charge(25);
robot.PrintStatus();

ServiceRobot serviceRobot = new("Рен");
serviceRobot.RestoreCharge();
serviceRobot.PrintStatus();

Console.WriteLine($"Заряд по умолчанию: {Robot.DefaultCharge} %");

class Robot
{
    private int _charge = 20;

    internal const int DefaultCharge = 100;

    public string Name { get; }

    public Robot(string name)
    {
        Name = name;
    }

    public void Charge(int amount)
    {
        if (amount < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(amount));
        }

        _charge = Math.Min(DefaultCharge, _charge + amount);
    }

    public void PrintStatus()
    {
        Console.WriteLine($"{Name}: {_charge} %");
    }

    protected void SetCharge(int value)
    {
        _charge = value;
    }
}

class ServiceRobot : Robot
{
    public ServiceRobot(string name) : base(name)
    {
    }

    public void RestoreCharge()
    {
        SetCharge(DefaultCharge);
    }
}
```

Ожидаемый вывод:

```text
Байт: 45 %
Рен: 100 %
Заряд по умолчанию: 100 %
```

Внешний код не может присвоить `_charge` напрямую, но может попросить робота выполнить разрешённое действие через `Charge`. Наследник использует `protected`-метод для восстановления заряда. `internal` ограничивает доступ сборкой, а не отдельным файлом. Даже `public`-член недоступен снаружи, если сам содержащий его тип недоступен.

## Типичные ошибки

- Оставлять поле открытым, когда его нужно менять только через методы: закрытое поле позволяет классу контролировать допустимые изменения.
- Путать `protected` с `internal`: первое связано с наследованием, второе — с принадлежностью к сборке.
- Считать, что `public` всегда означает доступ из любого места: доступность содержащего типа тоже ограничивает обращение.

## Версия

Пример рассчитан на .NET 10.

## Источники

- [Модификаторы доступа — руководство по C#](https://learn.microsoft.com/dotnet/csharp/programming-guide/classes-and-structs/access-modifiers)