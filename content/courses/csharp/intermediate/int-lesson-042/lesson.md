# Параметризованные тесты

Если тесты отличаются только числами, их объединяют: одно тело и таблица данных.

## Архив Горизонта

Правило ночного тарифа проверяют девять почти одинаковых методов. В шестом Иона нашла опечатку, и теперь никто не верит остальным восьми.

## Таблица случаев

```csharp run
var cases = new[]
{
    new Case("day", 14, 10),
    new Case("late evening", 22, 5),
    new Case("night", 3, 5),
    new Case("morning", 7, 10)
};

int failed = 0;
foreach (Case test in cases)
{
    int actual = Price(test.Hour);
    if (actual == test.Expected) continue;
    failed++;
    Console.WriteLine($"FAIL {test.Name}: expected {test.Expected}, got {actual}");
}
Console.WriteLine($"{cases.Length - failed}/{cases.Length} passed");

static int Price(int hour) => hour is >= 22 or < 6 ? 5 : 10;

record Case(string Name, int Hour, int Expected);
```

```text output
4/4 passed
```

Новый пример — новая строка. У каждого есть имя, иначе из отчёта не понять, какой именно не прошёл.

В xUnit то же самое записывают атрибутами:

```csharp
[Theory]
[InlineData(14, 10)]
[InlineData(3, 5)]
public void Price_DependsOnHour(int hour, int expected) =>
    Assert.Equal(expected, Price(hour));
```

```quiz csi-q-083
В таблице ожидаемое значение считают той же формулой, что и в программе. Чем это плохо?
- [ ] Тест станет медленным
- [x] Ошибка в формуле попадёт в обе стороны, и тест её не заметит
- [ ] Ничем, так надёжнее
> Ожидаемое пишут готовым числом, которое проверено независимо.
```

## Свойство вместо примера

Иногда верного ответа под рукой нет, но известно, каким он должен быть. Тогда проверяют свойство на многих данных.

```csharp run
int broken = 0;
for (int i = 0; i < 200; i++)
{
    string text = new string('a', i % 7) + i;
    if (Decode(Encode(text)) != text) broken++;
}
Console.WriteLine($"broken: {broken}");

static string Encode(string text)
{
    char[] letters = text.ToCharArray();
    Array.Reverse(letters);
    return new string(letters);
}

static string Decode(string text) => Encode(text);
```

```text output
broken: 0
```

Свойство простое: после кодирования и раскодирования текст остаётся прежним.

```predict csi-q-084
Что выведет программа?
---
int[][] cases = { new[] { 2, 4 }, new[] { 3, 9 }, new[] { 0, 1 } };
int passed = 0;
foreach (int[] c in cases)
{
    if (c[0] * c[0] == c[1]) passed++;
}
Console.WriteLine($"{passed}/{cases.Length}");
= 2/3
> Последняя строка таблицы ждёт от нуля единицу, а квадрат нуля — ноль.
```

## Что запомнить

- Одинаковые тесты — одно тело и таблица.
- У случая есть имя, у ожидаемого — независимый источник.
- Свойство проверяют там, где готового ответа нет.
