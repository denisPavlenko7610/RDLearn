# IReadOnlyList<T> в C#

`IReadOnlyList<T>` описывает список, элементы которого можно читать через `Count`, индексатор и перебор, но нельзя добавлять или удалять через эту ссылку. Это полезно, когда свойство класса должно показать список вызывающему коду, не предоставляя ему методы изменения коллекции.

## Пример

```csharp
using System;
using System.Collections.Generic;

var hangar = new Hangar();
IReadOnlyList<string> repairs = hangar.Repairs;

Console.WriteLine($"Количество: {repairs.Count}");
Console.WriteLine($"Первый модуль: {repairs[0]}");

hangar.AddRepair("Камера");
Console.WriteLine($"После обслуживания: {string.Join(", ", repairs)}");

sealed class Hangar
{
    private readonly List<string> _repairs = new() { "Датчик", "Привод" };

    public IReadOnlyList<string> Repairs => _repairs;

    public void AddRepair(string repair) => _repairs.Add(repair);
}
```

Ожидаемый вывод:

```text
Количество: 2
Первый модуль: Датчик
После обслуживания: Датчик, Привод, Камера
```

Свойство `Repairs` отдаёт список через `IReadOnlyList<string>`, поэтому вызывающий код может узнать число элементов, прочитать их по индексу или перебрать список, но не может вызвать через эту ссылку `Add` или `Remove`. При этом `Hangar` хранит обычный `List<string>` и может менять его своим методом. Ссылка `repairs` указывает на тот же список, поэтому видит добавленную камеру.

## Что важно помнить

`IReadOnlyList<T>` ограничивает операции, доступные через тип ссылки, но не делает исходную коллекцию неизменяемой и не создаёт копию. Если владелец списка его изменит, содержимое доступного списка тоже изменится. Для гарантированного неизменяемого значения нужно отдельно выбрать и создать подходящее неизменяемое представление.

## Версия

Пример рассчитан на .NET 11 и использует `IReadOnlyList<T>` из `System.Collections.Generic`.

## Источник

- [Интерфейс IReadOnlyList<T>](https://learn.microsoft.com/dotnet/api/system.collections.generic.ireadonlylist-1?view=net-10.0)