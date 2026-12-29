# Значимые и ссылочные типы

После `b = a` иногда получаются две независимые копии, а иногда два имени одного объекта. От этого зависит, что сломается при следующей правке.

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

```compare csharp
int[] original = { 10 };
int[] alias = original;
alias[0] = 20;
=== python
original = [10]
alias = original
alias[0] = 20
> При копировании ссылки C# обе переменные указывают на один массив. Изменение через `alias` видно и через `original`.
=== javascript
const original = [10];
const alias = original;
alias[0] = 20;
> При копировании ссылки C# обе переменные указывают на один массив. Изменение через `alias` видно и через `original`.
=== typescript
const original: number[] = [10];
const alias = original;
alias[0] = 20;
> При копировании ссылки C# обе переменные указывают на один массив. Изменение через `alias` видно и через `original`.
=== java
int[] original = {10};
int[] alias = original;
alias[0] = 20;
> При копировании ссылки C# обе переменные указывают на один массив. Изменение через `alias` видно и через `original`.
=== cpp
std::array<int, 1> original{10};
auto& alias = original;
alias[0] = 20;
> В C++ для общего массива здесь нужна ссылка `auto&`. В C# обычное присваивание массива уже копирует ссылку.
=== c
int original[] = {10};
int *alias = original;
alias[0] = 20;
> В C указатель указывает на первый элемент. В C# переменная хранит ссылку на весь объект массива.
=== php
$original = (object)["value" => 10];
$alias = $original;
$alias->value = 20;
> В PHP пример использует объект: изменение его свойства видно через обе переменные. Массивы PHP при обычном присваивании ведут себя иначе.
=== go
original := []int{10}
alias := original
alias[0] = 20
> В Go два среза здесь обращаются к одному массиву. При присваивании массива Go копирует его целиком.
=== kotlin
val original = intArrayOf(10)
val alias = original
alias[0] = 20
> При копировании ссылки C# обе переменные указывают на один массив. Изменение через `alias` видно и через `original`.
=== swift
final class Buffer { var value = 10 }
let original = Buffer()
let alias = original
alias.value = 20
> В Swift для общего изменяемого объекта здесь используется класс. Массив Swift имеет семантику значения.
=== rust
let mut original = [10];
let alias = &mut original;
alias[0] = 20;
> В Rust временная изменяемая ссылка ограничивает доступ к исходному массиву. Ссылки C# на массив могут использоваться через обе переменные.
```

## Что запомнить

- Значимый тип при присваивании копируется целиком.
- Ссылочный тип копирует ссылку, объект остаётся один.
- Отдельный массив даёт `Clone()`.
