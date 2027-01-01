# Свойства в C#

Свойство даёт контролируемый доступ к данным объекта: `get` читает значение, а `set` задаёт его или проверяет перед записью. Автоматическое свойство `{ get; set; }` хранит значение без явно объявленного поля.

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

В `InspectionComplete` внешний код может читать значение, но не менять его: у `set` указан `private`. Свойство можно изменить из метода того же класса, как `CompleteInspection`.

## Проверить новое значение

При присваивании `battery.Charge = 105` блок `set` получает число `105` через ключевое слово `value`. `Math.Clamp` сохраняет значение в поле `charge` в диапазоне от `0` до `100`.

## Если доступ к свойству закрыт

`CS0272` означает, что вызывающий код не может использовать закрытый `set`. Измени значение через метод класса или открой сеттер только тогда, когда это соответствует правилам типа.

## Если сеттер вызывает свойство снова

Не присваивай свойству его же значение внутри собственного `set`: `set => Charge = value;` вызовет сеттер снова и приведёт к `StackOverflowException`. Записывай в backing field, например `charge = value;`.
