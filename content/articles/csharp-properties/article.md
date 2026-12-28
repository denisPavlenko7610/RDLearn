# Свойства в C#

Свойство — член класса, через который код читает или меняет данные. Поле хранит значение напрямую, а `get` и `set` свойства могут управлять чтением и записью. Короткая запись `{ get; set; }` создаёт автоматическое свойство: компилятор добавляет для него скрытое поле.

Например, свойство заряда может ограничивать допустимое значение, а признак проверки — разрешать запись только самому классу.

```csharp
using System;

var battery = new Battery();
battery.Charge = 72;
Console.WriteLine(battery.Charge);

battery.Charge = 105;
Console.WriteLine(battery.Charge);

battery.CompleteInspection();
Console.WriteLine(battery.InspectionComplete);

class Battery
{
    private int charge;

    public int Charge
    {
        get => charge;
        set => charge = Math.Clamp(value, 0, 100);
    }

    public bool InspectionComplete { get; private set; }

    public void CompleteInspection() => InspectionComplete = true;
}
```

Ожидаемый вывод:

```text
72
100
True
```

## Ограничить запись

В `InspectionComplete` внешний код может читать значение, но не присвоить его: у `set` модификатор `private`. Изменить свойство можно из метода того же класса, как это делает `CompleteInspection`.

## Проверить новое значение

При присваивании `battery.Charge = 105` запускается `set`, а слово `value` содержит `105`. Здесь `Math.Clamp` удерживает заряд в диапазоне от 0 до 100. Для такой логики свойство использует поле `charge` как хранилище.

## Если свойство вызывает себя

Не присваивай свойству его же значение внутри собственного `set`: `set => Charge = value;` снова вызовет тот же `set` и приведёт к `StackOverflowException`. Записывай данные в поле, например `charge = value;`, а если нужна проверка — выполни её до записи.

## Версия

Пример проверен на .NET 10.