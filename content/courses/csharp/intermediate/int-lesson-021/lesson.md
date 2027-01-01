# Делегаты: Action, Func и свой тип

Методы можно хранить в переменных, как числа. Тогда программа выбирает, что сделать, без длинного `switch`.

## Архив Горизонта

Пульт сети понимает двенадцать команд, и каждая новая удлиняет один и тот же `switch`. Две смены правили его одновременно, и команда «свет» пропала.

## Действие как значение

```csharp run
Func<int, int, int> plan = Math.Max;
Console.WriteLine(plan(3, 8));

plan = Add;
Console.WriteLine(plan(3, 8));

Action<string> report = Console.WriteLine;
report("done");

static int Add(int a, int b) => a + b;
```

```text output
8
11
done
```

Тип, который хранит метод, называют **делегатом**. У `Func` последний тип в скобках — результат. `Action` ничего не возвращает. После имени метода скобок нет: он передан, а не вызван.

## Таблица команд

```csharp run
using System.Collections.Generic;

var commands = new Dictionary<string, Func<int, int>>
{
    ["double"] = value => value * 2,
    ["half"] = value => value / 2,
    ["reset"] = _ => 0
};

int charge = 30;
foreach (string name in new[] { "double", "half", "half", "sing" })
{
    if (commands.TryGetValue(name, out var command)) charge = command(charge);
    else Console.WriteLine($"unknown: {name}");
}
Console.WriteLine(charge);
```

```text output
unknown: sing
15
```

Чтобы добавить команду, достаточно строки в словаре.

## Предикат для Find и Where

`List<T>.Find` ожидает делегат `Predicate<T>`, а `Where` — `Func<T, bool>`. Лямбда подходит обоим методам: ожидаемый тип задаёт место вызова. Уже созданный делегат имеет фиксированный тип, поэтому `Predicate<T>` нельзя напрямую передать в `Where`, даже если сигнатуры совпадают.

```csharp run
using System.Collections.Generic;
using System.Linq;

var readings = new List<int> { 12, 19, 24, 31 };
Predicate<int> findPredicate = value => value >= 20;
Func<int, bool> wherePredicate = value => value >= 20;

Console.WriteLine(readings.Find(value => value >= 20));
Console.WriteLine(readings.Find(findPredicate));
Console.WriteLine(string.Join(", ", readings.Where(value => value >= 20)));
Console.WriteLine(string.Join(", ", readings.Where(wherePredicate)));
```

```text output
24
24
24, 31
24, 31
```

```quiz csi-q-041
В чём разница между `Run(Check)` и `Run(Check())`?
- [ ] Её нет
- [x] Первый передаёт сам метод, второй вызывает его сразу и передаёт результат
- [ ] Второй быстрее
> Круглые скобки — это вызов. Без них имя метода становится значением.
```

## Свой тип делегата и несколько действий

```csharp run
Alert alert = (station, level) => Console.WriteLine($"{station}: {level}");
alert += (station, level) => Console.WriteLine($"log {station}");

alert("North", 3);

delegate void Alert(string station, int level);
```

```text output
North: 3
log North
```

`delegate` даёт сигнатуре имя, когда `Action<string, int>` непонятен. `+=` складывает действия: вызов выполнит их по очереди.

```predict csi-q-042
Что выведет программа?
---
Func<int> get = () => 1;
get += () => 2;
Console.WriteLine(get());
= 2
> Выполнились оба, но результат возвращает только последний. Поэтому складывают обычно `Action`.
```

```compare csharp
Func<int, int> adjust = n => n + 2;
int value = adjust(5);
=== python
from collections.abc import Callable
adjust: Callable[[int], int] = lambda n: n + 2
value = adjust(5)
> Тип `Func<int, int>` задаёт один параметр и результат типа `int`. Вызов через переменную даёт 7.
=== javascript
const adjust = n => n + 2;
const value = adjust(5);
> Тип `Func<int, int>` задаёт один параметр и результат типа `int`. Вызов через переменную даёт 7.
=== typescript
const adjust: (n: number) => number = n => n + 2;
const value = adjust(5);
> Тип `Func<int, int>` задаёт один параметр и результат типа `int`. Вызов через переменную даёт 7.
=== java
java.util.function.IntUnaryOperator adjust = n -> n + 2;
int value = adjust.applyAsInt(5);
> Тип `Func<int, int>` задаёт один параметр и результат типа `int`. Вызов через переменную даёт 7.
=== cpp
std::function<int(int)> adjust = [](int n) { return n + 2; };
int value = adjust(5);
> Тип `Func<int, int>` задаёт один параметр и результат типа `int`. Вызов через переменную даёт 7.
=== c
int add_two(int n) { return n + 2; }
int (*adjust)(int) = add_two;
int value = adjust(5);
> Указатель C хранит адрес функции. Делегат C# также может ссылаться на метод экземпляра.
=== php
$adjust = fn(int $n): int => $n + 2;
$value = $adjust(5);
> Тип `Func<int, int>` задаёт один параметр и результат типа `int`. Вызов через переменную даёт 7.
=== go
var adjust func(int) int = func(n int) int { return n + 2 }
value := adjust(5)
> Тип `Func<int, int>` задаёт один параметр и результат типа `int`. Вызов через переменную даёт 7.
=== kotlin
val adjust: (Int) -> Int = { n -> n + 2 }
val value = adjust(5)
> Тип `Func<int, int>` задаёт один параметр и результат типа `int`. Вызов через переменную даёт 7.
=== swift
let adjust: (Int) -> Int = { n in n + 2 }
let value = adjust(5)
> Тип `Func<int, int>` задаёт один параметр и результат типа `int`. Вызов через переменную даёт 7.
=== rust
let adjust: fn(i32) -> i32 = |n| n + 2;
let value = adjust(5);
> Функциональный указатель Rust здесь принимает лямбду без захвата. Делегат C# может хранить и лямбду с захватом.
```

```work
Таблица вместо лестницы
Команды чат-бота, кнопки меню, форматы файлов: лестницу `if` меняют на словарь «имя → действие». Новая команда теперь одна строка. Бонус: из ключей словаря справка по командам печатается сама и не устаревает.
```

## Что запомнить

- Имя метода без скобок — значение, со скобками — вызов.
- `Func` возвращает результат, `Action` нет.
- Словарь делегатов заменяет растущий `switch`.
