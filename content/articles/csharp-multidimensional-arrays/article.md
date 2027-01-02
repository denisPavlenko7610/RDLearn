# Двумерные массивы в C#

Двумерный массив `int[,]` хранит элементы в прямоугольной сетке: у каждой строки одинаковое число столбцов. Например, карта станции 2×3 содержит две строки и три столбца.

```csharp
using System;

int[,] stationMap =
{
    { 1, 0, 1 },
    { 0, 1, 0 }
};

Console.WriteLine($"Строк: {stationMap.GetLength(0)}");
Console.WriteLine($"Столбцов: {stationMap.GetLength(1)}");
Console.WriteLine($"Всего ячеек: {stationMap.Length}");

for (int row = 0; row < stationMap.GetLength(0); row++)
{
    for (int column = 0; column < stationMap.GetLength(1); column++)
    {
        Console.Write(stationMap[row, column]);
        if (column < stationMap.GetLength(1) - 1)
        {
            Console.Write(' ');
        }
    }

    Console.WriteLine();
}

int[][] sectionRows =
{
    new[] { 1, 0, 1 },
    new[] { 0, 1 }
};

Console.WriteLine($"Рядов в int[][]: {sectionRows.Length}");
Console.WriteLine($"Элементов во втором ряду: {sectionRows[1].Length}");
```

Ожидаемый вывод:

```text
Строк: 2
Столбцов: 3
Всего ячеек: 6
1 0 1
0 1 0
Рядов в int[][]: 2
Элементов во втором ряду: 2
```

`GetLength(0)` возвращает размер первого измерения — число строк, а `GetLength(1)` — число столбцов. Для прямоугольного `int[,]` свойство `Length` считает все элементы сразу: в карте из двух строк по три ячейки их шесть. Чтобы обратиться к ячейке, укажи оба индекса: `stationMap[row, column]`.

## Чем отличается `int[][]`

`int[][]` — это массив массивов: внешний массив хранит ссылки на отдельные строки типа `int[]`. Строки могут иметь разную длину, как `sectionRows` в примере. У `sectionRows.Length` считается число строк, а `sectionRows[1].Length` — число элементов во второй строке; обращение к значению записывается как `sectionRows[row][column]`. Поэтому `int[,]` и `int[][]` — разные типы с разным способом хранения и доступа к элементам.

## Источник

- [Массивы в C#](https://learn.microsoft.com/dotnet/csharp/language-reference/builtin-types/arrays)