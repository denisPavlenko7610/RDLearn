# Двумерные массивы

Список показаний помещается в обычный массив. Карта района — это уже строки и столбцы, и для неё есть массив с двумя индексами.

## Архив Горизонта

Роботам нужна карта склада: где проход, а где стена. Рен хранит её на салфетке, и салфетка одна.

## Строка и столбец

```csharp run
int[,] map =
{
    { 0, 1, 0 },
    { 0, 0, 2 }
};

Console.WriteLine(map[0, 1]);
Console.WriteLine(map[1, 2]);
Console.WriteLine($"{map.GetLength(0)} x {map.GetLength(1)}");
```

```text output
1
2
2 x 3
```

Первый индекс — строка, второй — столбец, оба начинаются с нуля. `GetLength(0)` возвращает число строк, `GetLength(1)` — число столбцов.

```quiz csj-q-019
Чему равно `map.Length` для массива 2 × 3?
- [ ] 2
- [ ] 3
- [x] 6
> `Length` считает все элементы. Размер по одному направлению даёт `GetLength`.
```

## Обойти всю карту

```csharp run
int[,] map = { { 5, 1 }, { 2, 4 } };

for (int row = 0; row < map.GetLength(0); row++)
{
    int sum = 0;
    for (int column = 0; column < map.GetLength(1); column++)
    {
        sum += map[row, column];
    }
    Console.WriteLine($"Row {row}: {sum}");
}
```

```text output
Row 0: 6
Row 1: 6
```

Сумма обнуляется для каждой строки, поэтому `sum` создана внутри внешнего цикла.

```predict csj-q-020
Что выведет программа?
---
int[,] grid = new int[2, 3];
grid[1, 0] = 7;
Console.WriteLine(grid[0, 1] + grid[1, 0]);
= 7
> Новый массив заполнен нулями, поэтому прибавился ноль.
```

## Перепутанные границы

Здесь размеры поменяли местами. Запусти, прочитай ошибку и исправь оба условия.

```csharp run crash
int[,] map = { { 1, 2, 3 }, { 4, 5, 6 } };

for (int row = 0; row < map.GetLength(1); row++)
{
    for (int column = 0; column < map.GetLength(0); column++)
    {
        Console.WriteLine(map[row, column]);
    }
}
```

## Что запомнить

- `int[,]` хранит таблицу: `map[строка, столбец]`.
- Размеры дают `GetLength(0)` и `GetLength(1)`.
- На квадратной карте перепутанные размеры незаметны, проверяй и на прямоугольной.
