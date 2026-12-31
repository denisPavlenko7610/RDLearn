# Проверка данных: исключение или результат

Человек ошибся в форме — это обычное дело, а не авария. Для ожидаемых ошибок удобнее вернуть результат.

## Архив Горизонта

Новая станция заполняет заявку. Программа ругается на имя. Имя исправили — ругается на код. Исправили код — на мощность. На четвёртый раз станция перестала отвечать.

## Все ошибки сразу

```csharp run
using System.Collections.Generic;

foreach (string error in Check("", "N", 500)) Console.WriteLine(error);
Console.WriteLine(Check("North", "N1", 40).Count);

static List<string> Check(string name, string code, int power)
{
    var errors = new List<string>();
    if (string.IsNullOrWhiteSpace(name)) errors.Add("name is empty");
    if (code.Length != 2) errors.Add("code must have 2 characters");
    if (power is < 1 or > 100) errors.Add("power must be 1..100");
    return errors;
}
```

```text output
name is empty
code must have 2 characters
power must be 1..100
0
```

Исключение остановилось бы на первой ошибке. Список показывает все.

## Результат: значение или причина

```csharp run
Show(ParsePower("40"));
Show(ParsePower("forty"));
Show(ParsePower("400"));

static void Show(Result<int> result) =>
    Console.WriteLine(result.Ok ? $"power {result.Value}" : $"error: {result.Error}");

static Result<int> ParsePower(string text)
{
    if (!int.TryParse(text, out int value)) return Result<int>.Fail("not a number");
    if (value is < 1 or > 100) return Result<int>.Fail("out of range");
    return Result<int>.Success(value);
}

class Result<T>
{
    public bool Ok { get; private init; }
    public T Value { get; private init; }
    public string Error { get; private init; }

    public static Result<T> Success(T value) => new Result<T> { Ok = true, Value = value };
    public static Result<T> Fail(string error) => new Result<T> { Error = error };
}
```

```text output
power 40
error: not a number
error: out of range
```

Тип ответа сам напоминает, что может не получиться. `TryParse` устроен по той же идее, только без причины.

```quiz csi-q-069
В каком случае исключение подходит лучше результата?
- [ ] Пользователь ввёл букву вместо числа
- [x] Программа вызвала метод с `null`, хотя договор это запрещает
- [ ] Робота с таким номером нет в каталоге
> Нарушенный договор — ошибка в коде. Опечатка и пустой поиск — обычные случаи.
```

## Объединение типов результата

У предыдущего результата есть и `Value`, и `Error`. Легко забыть про `Ok` и принять нулевое значение за успешно прочитанное число. С C# 15 можно перечислить варианты в **объединении** (`union`). Каждый вариант хранит только свои данные.

```csharp run
Console.WriteLine(Describe(Read("0")));
Console.WriteLine(Describe(Read("?")));

static Reading Read(string text)
{
    if (int.TryParse(text, out int number)) return new Measured(number);
    return new InvalidInput(text);
}

static string Describe(Reading result) => result switch
{
    Measured value => $"reading: {value.Number}",
    InvalidInput error => $"invalid: {error.Text}"
};

record Measured(int Number);
record InvalidInput(string Text);
union Reading(Measured, InvalidInput);
```

```text output
reading: 0
invalid: ?
```

Метод обещает вернуть `Reading`, но в обеих ветках создаёт другие объекты. C# сам преобразует каждый перечисленный тип в объединение. Внутри ветки `Measured` доступно число, а внутри `InvalidInput` — исходный текст. Проверка диапазона здесь не нужна, ноль допустим.

Когда выбрать `union` вместо `closed`? Если типы уже существуют и у них нет общего базового класса, их можно объединить без правок в самих типах. Закрытая иерархия удобна, когда варианты с самого начала разделяют общие свойства или методы.

## Проверка, закреплённая в типе

Если строку проверили, но передали дальше строкой, следующему методу придётся проверять снова. Вместо этого создают тип, который нельзя получить без проверки.

```csharp run
if (StationCode.TryCreate(" n1 ", out StationCode code)) Console.WriteLine(code.Value);
Console.WriteLine(StationCode.TryCreate("north", out _));

class StationCode
{
    public string Value { get; }
    private StationCode(string value) => Value = value;

    public static bool TryCreate(string text, out StationCode code)
    {
        string clean = text.Trim().ToUpper();
        code = clean.Length == 2 ? new StationCode(clean) : null;
        return code != null;
    }
}
```

```text output
N1
False
```

Конструктор закрыт. Метод, который принимает `StationCode`, уже знает: код проверен.

```predict csi-q-070
Что выведет программа?
---
bool ok = int.TryParse("5x", out int value);
Console.WriteLine(ok);
Console.WriteLine(value);
= False
= 0
> При неудаче `TryParse` кладёт в переменную значение по умолчанию.
```

```work
Человеку все ошибки сразу
Форма, которая показывает по одной ошибке за попытку, злит. Ввод человека проверяют целиком и отвечают списком. А внутри программы неверных данных уже не ждут, поэтому там исключение на первой же странности.
```

## Что запомнить

- Ошибки ввода собирают все сразу.
- Ожидаемая неудача — результат, нарушение договора — исключение.
- Проверенное значение можно закрепить отдельным типом.
