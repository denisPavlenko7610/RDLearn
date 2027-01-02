# Insert, RemoveAt и RemoveAll у List<T> в C#

`Insert`, `RemoveAt` и `RemoveAll` — методы `List<T>` для изменения списка по индексу или условию: они вставляют элемент, удаляют один элемент на заданной позиции или удаляют все элементы, подходящие под проверку.

## Когда применять

Используй `Insert`, когда новый элемент должен оказаться не в конце, а в конкретном месте списка. Если элемент нужно только добавить в конец, проще вызвать `Add`. `RemoveAt` подходит, когда ты уже знаешь индекс элемента. `RemoveAll` удобен, когда нужно убрать все элементы по одному правилу, например все детали с истёкшим сроком проверки.

## Пример

```csharp
using System;
using System.Collections.Generic;

List<string> repairs = new() { "Датчик", "Привод", "Камера" };

repairs.Insert(0, "Антенна");
Console.WriteLine($"После вставки: {string.Join(", ", repairs)}");

string removedPart = repairs[2];
repairs.RemoveAt(2);
Console.WriteLine($"Удалено по индексу: {removedPart}");

int removedCount = repairs.RemoveAll(part => part.StartsWith("Д", StringComparison.Ordinal));
Console.WriteLine($"Удалено по условию: {removedCount}");
Console.WriteLine($"Остались: {string.Join(", ", repairs)}");
```

Ожидаемый вывод:

```text
После вставки: Антенна, Датчик, Привод, Камера
Удалено по индексу: Привод
Удалено по условию: 1
Остались: Антенна, Камера
```

`Insert` принимает индекс от `0` до `Count` включительно: индекс `Count` добавляет элемент в конец. `RemoveAt` принимает только существующий индекс — от `0` до `Count - 1`. При вставке или удалении элементы после позиции сдвигаются, поэтому такие операции меняют сам список.

`RemoveAll` проверяет элементы с помощью условия и возвращает количество удалённых элементов. Оставшиеся элементы сохраняют прежний порядок. Если совпадений нет, метод возвращает `0` и список остаётся без изменений.

## Типичные ошибки

Не передавай в `RemoveAt` значение `Count`: такого индекса в списке нет. Проверяй границы перед удалением, особенно если индекс вычислен из пользовательского ввода. `Insert`, наоборот, разрешает `Count`, но не индекс больше него или отрицательный индекс. Оба метода сообщают о недопустимом индексе исключением `ArgumentOutOfRangeException`.

Не удаляй элементы из списка внутри `foreach`: изменение коллекции во время обхода может привести к исключению. Для отбора по условию используй `RemoveAll`, а если нужно удалить только один конкретный элемент — проверь результат `Remove` или найди индекс до вызова `RemoveAt`.

## Версия

Пример рассчитан на .NET 10 и использует обычный `List<T>` из `System.Collections.Generic`.

## Источники

- [List<T>.Insert](https://learn.microsoft.com/dotnet/api/system.collections.generic.list-1.insert?view=net-10.0)
- [List<T>.RemoveAt](https://learn.microsoft.com/dotnet/api/system.collections.generic.list-1.removeat?view=net-10.0)
- [List<T>.RemoveAll](https://learn.microsoft.com/dotnet/api/system.collections.generic.list-1.removeall?view=net-10.0)