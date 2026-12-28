# Индексаторы в C#

Индексатор позволяет обращаться к данным объекта через квадратные скобки, как к элементам массива: например, `week[0]`. Класс сам определяет, что означает индекс, какие типы индексов поддерживаются и можно ли менять значение.

## Индекс по номеру дня

Индексатор объявляется с ключевым словом `this` и параметром в скобках: `this[int index]`. Внутри класса можно задать `get` для чтения и `set` для изменения значения. Проверку границ задаёт автор индексатора: если индекс не подходит, код должен обработать это явно.

## Пример

`WeeklyReadings` хранит семь показаний. Числовой индексатор читает и меняет значение по номеру дня, а строковый позволяет прочитать его по сокращённому названию дня недели. Пример рассчитан на .NET 10.

```csharp
using System;

WeeklyReadings week = new();

for (int index = 0; index < 7; index++)
{
    Console.WriteLine($"День {index + 1}: {week[index]}");
}

int monday = week["Пн"];
Console.WriteLine($"Понедельник: {monday}");

week[0] = 13;
int updatedMonday = week["Пн"];
Console.WriteLine($"После изменения: {updatedMonday}");

class WeeklyReadings
{
    private static readonly string[] DayNames = { "Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс" };
    private readonly int[] _values = new[] { 12, 9, 15, 11, 8, 14, 10 };

    public int this[int index]
    {
        get
        {
            CheckIndex(index);
            return _values[index];
        }
        set
        {
            CheckIndex(index);
            _values[index] = value;
        }
    }

    public int this[string day]
    {
        get
        {
            int index = Array.IndexOf(DayNames, day);
            if (index < 0)
            {
                throw new ArgumentException("Укажи день недели от Пн до Вс.", nameof(day));
            }

            return this[index];
        }
    }

    private static void CheckIndex(int index)
    {
        if (index < 0 || index >= DayNames.Length)
        {
            throw new ArgumentOutOfRangeException(nameof(index));
        }
    }
}
```

Ожидаемый вывод:

```text
День 1: 12
День 2: 9
День 3: 15
День 4: 11
День 5: 8
День 6: 14
День 7: 10
Понедельник: 12
После изменения: 13
```

Запись `week[index]` вызывает числовой индексатор, а `week["Пн"]` — строковый. Для числового варианта `CheckIndex` проверяет диапазон от `0` до `6` до чтения или записи. Если строка не совпала ни с одним названием, строковый индексатор выбрасывает `ArgumentException`.

## Типичные ошибки

- Считать, что любой индексатор автоматически проверяет границы: класс отвечает за собственную проверку и должен определить поведение для неверного индекса.
- Забыть, что числовые индексы в примере начинаются с нуля: `[0]` обозначает первый день, а `[6]` — седьмой.
- Считать, что индексатор обязан принимать только число: у класса могут быть разные индексаторы, например с параметрами `int` и `string`.

## Версия

Пример рассчитан на .NET 10.

## Источники

- [Индексаторы — руководство по C#](https://learn.microsoft.com/dotnet/csharp/programming-guide/indexers/)