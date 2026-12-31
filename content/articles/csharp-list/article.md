# Список List<T> в C#

`List<T>` — изменяемая коллекция элементов типа `T`. В отличие от массива, список можно увеличивать и уменьшать во время работы программы. Список хранит значения в порядке добавления и допускает повторяющиеся элементы.

## Когда применять

- Используй `List<T>`, когда число элементов может меняться.
- Выбирай массив, если размер фиксирован и изменения количества элементов не нужны.
- Указывай тип элементов в угловых скобках, например `List<int>` для целых чисел или `List<string>` для строк.

## Добавление, удаление и количество

Создай список через `new List<T>()`. Метод `Add` добавляет значение в конец списка. Метод `Remove` ищет равное значение, удаляет только первое совпадение и возвращает `true`, если элемент найден и удалён; если совпадения нет, возвращает `false`. Свойство `Count` показывает текущее количество элементов, а не ёмкость внутреннего хранилища.

## Пример

Программа добавляет показания, удаляет существующее и отсутствующее значения и выводит текущий размер списка. Она рассчитана на .NET 11.

```csharp
using System;
using System.Collections.Generic;

List<int> readings = new List<int>();
readings.Add(12);
readings.Add(9);
readings.Add(15);

bool removedNine = readings.Remove(9);
bool removedMissing = readings.Remove(99);

Console.WriteLine($"Удалено 9: {removedNine}");
Console.WriteLine($"Удалено 99: {removedMissing}");
Console.WriteLine($"Элементов: {readings.Count}");
Console.WriteLine($"Первое показание: {readings[0]}");
```

Ожидаемый вывод:

```text
Удалено 9: True
Удалено 99: False
Элементов: 2
Первое показание: 12
```

## Типичные ошибки

- Использовать `Length` вместо `Count`: у `List<T>` для числа элементов применяется `Count`.
- Считать, что `Remove` удаляет все одинаковые значения: он удаляет только первое совпадение.
- Игнорировать результат `Remove`, если важно узнать, был ли элемент найден.
- Обращаться к элементу списка по индексу, не проверив, что `Count` больше этого индекса; индексация начинается с нуля.

## Версия

Пример проверен на .NET 11. `List<T>` находится в пространстве имён `System.Collections.Generic`.

## Источники

- [Класс List<T> (.NET 10)](https://learn.microsoft.com/dotnet/api/system.collections.generic.list-1?view=net-10.0)
- [Метод List<T>.Add (.NET 10)](https://learn.microsoft.com/dotnet/api/system.collections.generic.list-1.add?view=net-10.0)
- [Метод List<T>.Remove (.NET 10)](https://learn.microsoft.com/dotnet/api/system.collections.generic.list-1.remove?view=net-10.0)
