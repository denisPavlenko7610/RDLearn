# Значения и ссылки

Ты научишься предсказывать, что изменится после обычного `=`.

## Архив Горизонта

Станций в сети теперь несколько, и настройки одной вдруг поменялись вслед за другой. Мира просит сначала понять, что именно копирует знак `=`.

## Одна запись или две

```csharp run
int first = 5;
int second = first;
second = 9;
Console.WriteLine(first);

int[] north = { 5 };
int[] south = north;
south[0] = 9;
Console.WriteLine(north[0]);
```

```text output
5
9
```

`int` хранит само число, поэтому `second` получил копию. Массив живёт отдельно, а переменная хранит ссылку на него. `south = north` копирует ссылку: массив остаётся один.

Типы первого вида называют значимыми (`int`, `bool`, `double`, `struct`), второго — ссылочными (`class`, массивы, `List<T>`).

## Новая ссылка

Присваивание другой ссылки не трогает старый объект.

```csharp run
int[] a = { 1 };
int[] b = a;
b = new int[] { 2 };
Console.WriteLine(a[0]);
Console.WriteLine(b[0]);
```

```text output
1
2
```

```quiz csi-q-001
Метод получает массив и меняет `items[0]`. Увидит ли это вызывающий код?
- [x] Да
- [ ] Нет
- [ ] Только если метод вернёт массив
> Метод получил копию ссылки, а массив тот же.
```

```predict csi-q-002
Что выведет программа?
---
int x = 3;
int y = x;
x = x + 1;
Console.WriteLine(y);
= 3
> В `y` лежит своя копия числа.
```

## Сломай и почини

Программа должна поменять только копию. Замени `int[] copy = original;` на `int[] copy = (int[])original.Clone();`.

```csharp run
int[] original = { 10 };
int[] copy = original;
copy[0] = 0;
Console.WriteLine(original[0]);
```

```text output
0
```

## Что запомнить

- Значимый тип при присваивании копируется целиком.
- Ссылочный тип копирует ссылку, объект остаётся один.
- Отдельный массив даёт `Clone()`.

Подробнее: [значимые типы](https://learn.microsoft.com/dotnet/csharp/language-reference/builtin-types/value-types).
