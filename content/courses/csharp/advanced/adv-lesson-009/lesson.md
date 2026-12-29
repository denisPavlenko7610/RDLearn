# Упаковка: скрытые аллокации

В коде одни числа, а сборщик мусора работает без остановки. Числа кто-то складывает в коробки.

## Архив Горизонта

Счётчик телеметрии стоил неожиданно много памяти, хотя в коде были одни числа.

## Что такое упаковка

Значимый тип, приведённый к `object` или интерфейсу, копируется в новый объект в куче.

```csharp run
int number = 5;
object boxed = number;
number = 9;
Console.WriteLine(boxed);
```

```text output
5
```

Коробка хранит копию на момент упаковки. Изменение `number` на неё не влияет.

```quiz csa-q-091
Что хранит boxed после изменения number?
- [x] Прежнее значение
- [ ] Новое значение
- [ ] Ссылку на переменную
> Упаковка копирует значение.
```

## Как увидеть скрытую упаковку

```csharp
long first = GC.GetAllocatedBytesForCurrentThread();
object last = 0;
for (int i = 0; i < 1000; i++)
    last = i;
long boxed = GC.GetAllocatedBytesForCurrentThread() - first;
Console.WriteLine(boxed > 0);
Console.WriteLine(last);
```

На настольном .NET эта программа выведет `True` и `999`.

Счётчик аллокаций показывает расход без догадок. Точное число байт зависит от платформы, поэтому в программе проверяют только факт.

## Generic вместо object

```csharp run
using System.Collections.Generic;

var numbers = new List<int> { 1, 2, 3 };
int total = 0;
foreach (int value in numbers)
    total += value;
Console.WriteLine(total);
```

```text output
6
```

`List<int>` хранит числа без упаковки, а `ArrayList` или `List<object>` упаковывал бы каждое. Обобщения сохраняют тип значения до конца.

```quiz csa-q-092
Где происходит упаковка?
- [ ] List<int>.Add(1)
- [x] List<object>.Add(1)
- [ ] int[] items = { 1 }
> Число приводится к object.
```

## Частые места

Интерфейсная переменная для структуры, метод с параметром `object`, старые необобщённые коллекции, `params object[]`. Не каждая упаковка важна: заметна она там, где вызовы идут тысячами.

```predict csa-q-093
Две коробки с одним числом. Что напечатает программа?
---
object a = 5;
object b = 5;
Console.WriteLine($"{a == b} {a.Equals(b)}");
= False True
> `==` для `object` сравнивает ссылки, а коробок две. `Equals` вызывается у числа и сравнивает значения.
```

## Что запомнить

- Упаковка копирует значение в кучу.
- Обобщения помогают её избежать.
- Влияние проверяют измерением.
