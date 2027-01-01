# Арифметические операторы в C#

Арифметические операторы выполняют вычисления над числами: `+` складывает, `-` вычитает, `*` умножает, `/` делит, а `%` возвращает остаток.

```csharp
using System;
using System.Globalization;

int multipliedFirst = 17 + 5 * 2;
int groupedFirst = (17 + 5) * 2;
int wholeQuotient = 17 / 5;
int remainder = 17 % 5;
double fractionalQuotient = 17.0 / 5;

Console.WriteLine(multipliedFirst);
Console.WriteLine(groupedFirst);
Console.WriteLine(wholeQuotient);
Console.WriteLine(remainder);
Console.WriteLine(fractionalQuotient.ToString(CultureInfo.InvariantCulture));
```

Ожидаемый вывод:

```text
27
44
3
2
3.4
```

## Учесть порядок операций

Умножение, деление и остаток выполняются раньше сложения и вычитания. Скобки задают нужный порядок явно: `17 + 5 * 2` равно `27`, а `(17 + 5) * 2` — `44`.

## Получить целое или дробное частное

Если оба операнда `/` имеют тип `int`, дробная часть отбрасывается к нулю: `17 / 5` даёт `3`. Чтобы получить `3.4`, один из операндов должен быть `double`, например `17.0 / 5`.

## Если деление завершается ошибкой

Деление целого числа на ноль вызывает `DivideByZeroException`. Если делитель приходит из данных, проверь, что он не равен нулю, до вычисления.
