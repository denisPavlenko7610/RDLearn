# Словарь Dictionary<TKey, TValue> в C#

`Dictionary<TKey, TValue>` хранит пары «ключ — значение». Ключ используют для поиска соответствующего значения; ключи в одном словаре должны быть уникальными. Например, `Dictionary<string, int>` может сопоставлять имя участника с его результатом.

## Когда применять

- Используй словарь, когда значение нужно находить по уникальному идентификатору, а не по позиции.
- Выбирай `List<T>` или массив, когда важны порядок и доступ по числовому индексу.
- Указывай отдельно тип ключа `TKey` и тип значения `TValue`.

## Ключи и TryGetValue

Метод `TryGetValue` проверяет наличие ключа и возвращает `bool`: `true`, если значение найдено, и `false`, если ключ отсутствует. При успехе параметр `out` содержит найденное значение; при неуспехе он содержит значение по умолчанию для `TValue`, поэтому его не следует использовать как найденный результат. Такой способ безопаснее индексатора `dictionary[key]`, который выбрасывает `KeyNotFoundException`, если ключа нет. Повторно добавить уже существующий ключ через `Add` нельзя; индексатор можно использовать для добавления или замены значения.

## Пример

Программа находит существующий результат и корректно обрабатывает отсутствующий ключ. Она рассчитана на .NET 10.

```csharp
using System;
using System.Collections.Generic;

Dictionary<string, int> scores = new Dictionary<string, int>();
scores.Add("Ada", 95);
scores["Lin"] = 88;

if (scores.TryGetValue("Ada", out int adaScore))
{
    Console.WriteLine($"Результат Ada: {adaScore}");
}

if (!scores.TryGetValue("Mira", out _))
{
    Console.WriteLine("Участник Mira не найден");
}

Console.WriteLine($"Участников: {scores.Count}");
```

Ожидаемый вывод:

```text
Результат Ada: 95
Участник Mira не найден
Участников: 2
```

## Типичные ошибки

- Искать по ключу, которого может не быть, через индексатор; сначала проверь наличие с `TryGetValue`.
- Считать, что словарь допускает повторяющиеся ключи; каждый ключ уникален.
- Игнорировать результат `TryGetValue` и использовать `out`-значение после неудачного поиска.
- Путать число пар с индексом: свойство `Count` сообщает количество элементов, но словарь не предоставляет позиционный доступ по нему.

## Версия

Пример проверен на .NET 10. `Dictionary<TKey, TValue>` находится в пространстве имён `System.Collections.Generic`.

## Источники

- [Класс Dictionary<TKey, TValue> (.NET 10)](https://learn.microsoft.com/dotnet/api/system.collections.generic.dictionary-2?view=net-10.0)
- [Метод Dictionary<TKey, TValue>.TryGetValue (.NET 10)](https://learn.microsoft.com/dotnet/api/system.collections.generic.dictionary-2.trygetvalue?view=net-10.0)
