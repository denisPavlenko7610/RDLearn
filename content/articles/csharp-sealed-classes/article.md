# Ключевое слово sealed в C#

Ключевое слово `sealed` закрывает дальнейшее расширение выбранного типа или переопределённого метода. Так можно зафиксировать поведение, которое наследники не должны менять: например, патрульный робот сообщает о проверке маршрута, и ночная версия сохраняет этот способ отчёта.

## Запретить переопределение метода

Модификатор `sealed override` ставят на метод, который переопределяет виртуальный метод базы. Класс-наследник по-прежнему может наследоваться от этого типа, но уже не сможет переопределить этот метод ещё раз.

## Запретить наследование класса

Если класс объявлен как `sealed class`, от него нельзя создать производный класс. При этом его можно создавать и использовать как обычный тип.

## Пример

`PatrolRobot` закрывает переопределение `Report()` и дополняет общий отчёт базового робота, а `NightPatrolRobot` наследует это поведение без нового переопределения. `DispatchStation` закрыт для наследования целиком. Пример рассчитан на .NET 10.

```csharp
using System;

Robot[] robots = { new PatrolRobot("Мира"), new NightPatrolRobot("Рен") };

foreach (Robot robot in robots)
{
    Console.WriteLine(robot.Report());
}

DispatchStation station = new();
Console.WriteLine(station.Status);

class Robot(string name)
{
    public virtual string Report() => $"{name}: готов к работе.";
}

class PatrolRobot(string name) : Robot(name)
{
    public sealed override string Report() => $"{base.Report()} Маршрут проверен.";
}

class NightPatrolRobot(string name) : PatrolRobot(name) { }

sealed class DispatchStation
{
    public string Status => "Смена открыта.";
}
```

Ожидаемый вывод:

```text
Мира: готов к работе. Маршрут проверен.
Рен: готов к работе. Маршрут проверен.
Смена открыта.
```

`NightPatrolRobot` наследует реализацию `Report()` из `PatrolRobot`, но не может заменить её. Внутри неё `base.Report()` добавляет стандартный отчёт. Объявление `sealed class DispatchStation` запрещает создавать типы-наследники от `DispatchStation`.

## Типичные ошибки

- Ставить `sealed` на обычный метод: чтобы запретить дальнейшее переопределение, метод должен сам переопределять виртуальный член и объявляться как `sealed override`.
- Считать, что `sealed override` запрещает наследоваться от всего класса: он закрывает только конкретный переопределённый член.
- Пытаться унаследоваться от sealed-класса: выбери незапечатанный базовый тип или используй готовый sealed-класс напрямую.

## Версия

Пример рассчитан на .NET 10.

## Источники

- [sealed — справочник по C#](https://learn.microsoft.com/dotnet/csharp/language-reference/keywords/sealed)