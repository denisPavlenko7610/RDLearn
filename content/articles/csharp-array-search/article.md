# Поиск в массиве в C#

`Array.IndexOf` находит значение и возвращает индекс первого совпадения, а если значения нет — `-1`. `Array.Find` ищет первый элемент по условию и возвращает само значение; если совпадений нет, результатом будет значение по умолчанию для типа элемента.

```csharp
using System;

string[] modules = { "Датчик", "Привод", "Камера" };
int moduleIndex = Array.IndexOf(modules, "Привод");
int missingModuleIndex = Array.IndexOf(modules, "Антенна");

int[] charges = { 0, 42, 75 };
int chargeAbove40 = Array.Find(charges, charge => charge > 40);
int chargeAbove100 = Array.Find(charges, charge => charge > 100);

Console.WriteLine($"Индекс привода: {moduleIndex}");
Console.WriteLine($"Индекс антенны: {missingModuleIndex}");
Console.WriteLine($"Заряд выше 40: {chargeAbove40}");
Console.WriteLine($"Заряд выше 100: {chargeAbove100}");
```

Ожидаемый вывод:

```text
Индекс привода: 1
Индекс антенны: -1
Заряд выше 40: 42
Заряд выше 100: 0
```

## Найти значение или индекс

`Array.IndexOf` удобен, когда нужно узнать, где находится конкретное значение. Индекс начинается с нуля, а `-1` означает, что совпадения нет. Если одно значение встречается несколько раз, метод возвращает индекс первого совпадения.

## Найти элемент по условию

`Array.Find` принимает условие и возвращает первый подходящий элемент, а не его индекс. Для `int` значение по умолчанию — `0`, поэтому в примере поиск заряда выше `100` вернул `0`. Но ноль есть и в самом массиве: по одному результату `Array.Find` нельзя понять, нашёлся ли элемент со значением `0` или совпадений не было. Если важно отличать эти случаи, используй `Array.FindIndex`: он возвращает индекс, а при отсутствии совпадения — `-1`.

## Источники

- [Метод Array.IndexOf](https://learn.microsoft.com/dotnet/api/system.array.indexof?view=net-11.0)
- [Метод Array.Find](https://learn.microsoft.com/dotnet/api/system.array.find?view=net-11.0)
- [Метод Array.FindIndex](https://learn.microsoft.com/dotnet/api/system.array.findindex?view=net-11.0)