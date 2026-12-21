# Типы данных

## Цель

После урока ты сможешь выбрать `int`, `double`, `bool` или `string` для простого значения и вывести значения этих типов в консоль.

## Перед началом

Нужно уметь объявлять переменные и выводить их через `Console.WriteLine` из предыдущих уроков. Примеры запускаются в браузерной лаборатории на C#/.NET 10; устанавливать SDK не требуется.

## Теория

Тип переменной определяет, какие значения она хранит. `int` используют для целых чисел (`80`), `double` — для чисел с плавающей точкой (`2.5`); некоторые дроби хранятся приближённо. `bool` задаёт логическое значение `true` или `false`, а `string` — текст. Кавычки превращают записанный текст в строковый литерал: например, `"true"` — это `string`, а `true` — значение типа `bool`. В C# логические литералы пишутся строчными буквами.

При выводе `double` текстовая запись может зависеть от региональных настроек. Чтобы в примере всегда использовать точку, значение форматируют через `ToString(System.Globalization.CultureInfo.InvariantCulture)`. Само значение при этом остаётся числом типа `double`.

## Пример

```csharp
string name = "A7";
int energy = 80;
double voltage = 2.5;
bool online = true;

Console.WriteLine(name);
Console.WriteLine(energy);
Console.WriteLine(voltage.ToString(System.Globalization.CultureInfo.InvariantCulture));
Console.WriteLine(online);
```

Ожидаемый вывод:

```text
A7
80
2.5
True
```

В коде логическое значение записано как `true`, а `Console.WriteLine` отображает его как `True`.

## Типичная ошибка

Строка `bool online = "true";` не компилируется: значение в кавычках имеет тип `string`, а переменной нужен `bool`. Удали кавычки: `bool online = true;`.

## Ограничения проверки

Задания проверяют только стандартный вывод. Важны порядок строк, регистр букв и отсутствие лишнего текста; для дробного числа ожидается точка. В примерах с `double` форматируй вывод через `InvariantCulture`, чтобы результат не зависел от региональных настроек.

## Практика 1 — телеметрия

Объяви `string name = "A7"`, `int energy = 80` и `bool online = true`. Выведи значения по одному на строку в том же порядке и не добавляй другие сообщения.

Начальный код:

```csharp
// Объяви переменные и выведи значения.
```

Ожидаемый вывод:

```text
A7
80
True
```

Подсказка: выбери тип для каждого значения; текст заключи в кавычки, а логический литерал `true` напиши без кавычек.

## Практика 2 — дробный заряд

В начальном коде объявлена переменная `double energy` со значением `5.0`. Вычисли половину значения и выведи ровно `2.5` одной строкой. Не добавляй других сообщений.

Начальный код:

```csharp
double energy = 5.0;
```

Ожидаемый вывод:

```text
2.5
```

Подсказка: раздели `energy` на `2`. Чтобы гарантировать точку в выводе, используй `ToString(System.Globalization.CultureInfo.InvariantCulture)`.

## Итог

`int` хранит целые числа, `double` — дробные, `bool` — `true`/`false`, `string` — текст. Кавычки нужны строкам, но не логическим литералам. Далее ты изучишь арифметические операторы и их порядок.

## Источники

- [Встроенные типы C#](https://learn.microsoft.com/dotnet/csharp/language-reference/builtin-types/built-in-types)
- [Типы с плавающей запятой в C#](https://learn.microsoft.com/dotnet/csharp/language-reference/builtin-types/floating-point-numeric-types)
- [CultureInfo.InvariantCulture (.NET 10)](https://learn.microsoft.com/dotnet/api/system.globalization.cultureinfo.invariantculture?view=net-10.0)
