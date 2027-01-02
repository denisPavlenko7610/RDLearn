# Неизменяемые коллекции в C#

`ImmutableList<T>` — список из пространства имён `System.Collections.Immutable`, содержимое которого нельзя изменить на месте. Методы вроде `Add` возвращают новую версию списка, а исходная коллекция остаётся прежней.

## Пример

```csharp
using System;
using System.Collections.Immutable;

ImmutableList<string> repairs = ImmutableList.Create("Датчик", "Привод");

repairs.Add("Камера");
Console.WriteLine($"Без сохранения результата: {string.Join(", ", repairs)}");

ImmutableList<string> updatedRepairs = repairs.Add("Камера");
Console.WriteLine($"С сохранением результата: {string.Join(", ", updatedRepairs)}");
```

Ожидаемый вывод:

```text
Без сохранения результата: Датчик, Привод
С сохранением результата: Датчик, Привод, Камера
```

Первый вызов `Add` вернул новый список, но программа не сохранила возвращённое значение — поэтому `repairs` не изменился. Во втором вызове результат записан в `updatedRepairs`, и эта переменная указывает на список с камерой. Можно также присвоить результат обратно исходной переменной: `repairs = repairs.Add("Камера")`.

## Что важно помнить

Неизменяемость относится к содержимому коллекции: её нельзя менять через `Add`, `Remove` или индексатор. Вместо этого нужно использовать возвращаемое методом значение. Если цепочка изменений длинная, сохраняй результат каждого вызова или объединяй вызовы в выражение.

## Версия

Пример рассчитан на .NET 11 и использует `ImmutableList<T>` из `System.Collections.Immutable`.

## Источник

- [Класс ImmutableList<T>](https://learn.microsoft.com/dotnet/api/system.collections.immutable.immutablelist-1?view=net-10.0)