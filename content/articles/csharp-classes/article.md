# Классы и экземпляры в C#

Класс описывает новый ссылочный тип с данными и операциями, а экземпляр — отдельный объект этого типа со своим состоянием.

```csharp
using System;

Robot first = new Robot();
Robot second = new Robot();

first.Charge = 12;
second.Charge = 7;
first.AddCharge(3);

Console.WriteLine(first.Charge);
Console.WriteLine(second.Charge);

class Robot
{
    public int Charge;

    public void AddCharge(int amount)
    {
        Charge += amount;
    }
}
```

Ожидаемый вывод:

```text
15
7
```

## Создать экземпляр класса

`new Robot()` создаёт объект описанного класса. Поле `Charge` хранит состояние конкретного экземпляра, поэтому изменение `first.Charge` не меняет `second.Charge`.

## Объединить данные и действие

Метод `AddCharge` работает с полем того же объекта. Класс помогает держать вместе состояние и операции, которые его используют.

## Если тип не найден

`CS0246` означает, что имя типа не распознано. Проверь написание имени и убедись, что объявление класса доступно в том же проекте или подключённом пространстве имён.
