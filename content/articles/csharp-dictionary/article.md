# Словарь Dictionary<TKey, TValue> в C#

`Dictionary<TKey, TValue>` хранит пары «ключ — значение» и позволяет искать значение по уникальному ключу, а не по позиции в коллекции.

```csharp
using System;
using System.Collections.Generic;

Dictionary<string, int> scores = new Dictionary<string, int>();
scores.Add("Ada", 95);
scores["Lin"] = 88;

if (scores.TryGetValue("Ada", out int score))
{
    Console.WriteLine($"Результат: {score}");
}

if (!scores.TryGetValue("Mira", out _))
{
    Console.WriteLine("Ключ не найден");
}

Console.WriteLine($"Пар: {scores.Count}");
```

Ожидаемый вывод:

```text
Результат: 95
Ключ не найден
Пар: 2
```

## Найти значение по ключу

`TryGetValue` возвращает `true`, если ключ существует, и записывает найденное значение в `out`-параметр. Если ключа нет, метод возвращает `false`; значение `out` в этом случае не является найденным результатом.

## Добавить или заменить пару

`Add` добавляет новую пару и не принимает уже занятый ключ. Индексатор `scores[key]` добавляет пару при новом ключе или заменяет значение при существующем.

## Если ключ может отсутствовать

Индексатор `scores["Mira"]` выбросит `KeyNotFoundException`, если такой пары нет. Сначала проверь ключ через `TryGetValue` и используй значение только при результате `true`.
