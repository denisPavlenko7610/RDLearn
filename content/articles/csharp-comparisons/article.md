# Сравнения в C#

Операторы сравнения проверяют отношения между значениями и возвращают `bool`: `true` или `false`. Используй результат, чтобы проверить границу или объединить несколько проверок.

```csharp
using System;

int charge = 50;
bool connected = true;
double measured = 0.1 + 0.2;
string expected = "Ready";
string actual = "ready";

Console.WriteLine(charge == 50);
Console.WriteLine(charge != 0);
Console.WriteLine(charge >= 50 && connected);
Console.WriteLine(charge >= 50 || !connected);
Console.WriteLine(Math.Abs(measured - 0.3) < 0.000001);
Console.WriteLine(string.Equals(expected, actual, StringComparison.OrdinalIgnoreCase));
```

Ожидаемый вывод:

```text
True
True
True
True
True
True
```

## Сравнить с границей

`==` проверяет равенство, `!=` — неравенство, а `<`, `>`, `<=` и `>=` сравнивают величины. Операторы `<=` и `>=` включают саму границу.

## Объединить проверки

`&&` означает «и», `||` — «или», а `!` меняет логическое значение на противоположное. Результат каждого сравнения можно сохранить в `bool` или использовать в условии.

## Сравнить дробные числа и строки

Из-за двоичного представления `double` не проверяй вычисленный результат на точное равенство: сравни разницу с небольшим допуском через `Math.Abs`. Для сравнения строк без учёта регистра укажи `StringComparison.OrdinalIgnoreCase`.

## Если сравнение не компилируется

`if (charge = 50)` вызывает `CS0029`: присваивание возвращает число, а условию нужен `bool`. Чтобы проверить равенство, напиши `if (charge == 50)`.
