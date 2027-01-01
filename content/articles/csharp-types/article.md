# Типы и преобразования в C#

Тип определяет, какие значения хранит переменная и какие операции с ними допустимы. `int` хранит целые числа, `double` — числа с дробной частью, `bool` — логическое значение, а `string` — текст.

```csharp
using System;
using System.Globalization;

int count = 7;
double measuredCount = count;
double temperature = -3.8;
int wholeDegrees = (int)temperature;
string input = "42";
bool parsed = int.TryParse(input, out int parsedCount);

Console.WriteLine(measuredCount.ToString(CultureInfo.InvariantCulture));
Console.WriteLine(wholeDegrees);
Console.WriteLine(parsed);
Console.WriteLine(parsedCount);
```

Ожидаемый вывод:

```text
7
-3
True
42
```

## Преобразовать число

Присваивание `double measuredCount = count;` разрешено неявно. Для обратного перехода укажи тип явно: `(int)temperature` отбрасывает дробную часть в направлении к нулю, а не округляет. Для округления используй `Math.Round`.

## Разобрать текст как число

`int.TryParse` возвращает `true`, если строка содержит целое число; при успехе `out`-параметр получает результат. Для текста, который может быть некорректным, проверь возвращаемое значение до использования числа.

## Если преобразование не компилируется

`int value = 3.8;` вызывает `CS0266`, потому что C# не преобразует `double` в `int` автоматически. Если потеря дробной части допустима, напиши `(int)3.8`; иначе сохрани значение как `double`.
