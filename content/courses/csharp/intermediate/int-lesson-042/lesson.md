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

```compare csharp
[Theory]
[InlineData(2, 4)]
[InlineData(3, 6)]
public void Doubles(int input, int expected)
{
    Assert.Equal(expected, input * 2);
}
=== python
import pytest
@pytest.mark.parametrize("value,expected", [(2, 4), (3, 6)])
def test_doubles(value, expected):
    assert value * 2 == expected
> Один тестовый метод проверяет общее правило, а наборы `InlineData` передают ему разные аргументы.
=== javascript
test.each([[2, 4], [3, 6]])("doubles %i", (value, expected) => {
    expect(value * 2).toBe(expected);
});
> В Jest строки таблицы запускаются через `test.each`. В xUnit наборы задают атрибуты `InlineData`.
=== typescript
test.each([[2, 4], [3, 6]])("doubles %i", (value: number, expected: number) => {
    expect(value * 2).toBe(expected);
});
> В Jest строки таблицы запускаются через `test.each`. В xUnit наборы задают атрибуты `InlineData`.
=== java
@org.junit.jupiter.params.ParameterizedTest
@org.junit.jupiter.params.provider.CsvSource({"2, 4", "3, 6"})
void doubles(int value, int expected) {
    org.junit.jupiter.api.Assertions.assertEquals(expected, value * 2);
}
> Один тестовый метод проверяет общее правило, а наборы `InlineData` передают ему разные аргументы.
=== cpp
for (auto [value, expected] : std::array{std::pair{2, 4}, std::pair{3, 6}}) {
    assert(value * 2 == expected);
}
> Цикл здесь выполняет одну проверку для всех строк. xUnit регистрирует строки как отдельные случаи.
=== c
int cases[][2] = {{2, 4}, {3, 6}};
for (int i = 0; i < 2; i++) {
    assert(cases[i][0] * 2 == cases[i][1]);
}
> C здесь вручную обходит таблицу. xUnit подставляет значения в параметры тестового метода.
=== php
#[\PHPUnit\Framework\Attributes\DataProvider('cases')]
public function testDoubles(int $value, int $expected): void {
    self::assertSame($expected, $value * 2);
}
public static function cases(): array { return [[2, 4], [3, 6]]; }
> Один тестовый метод проверяет общее правило, а наборы `InlineData` передают ему разные аргументы.
=== go
func TestDoubles(t *testing.T) {
    for _, row := range [][2]int{{2, 4}, {3, 6}} {
        t.Run(strconv.Itoa(row[0]), func(t *testing.T) {
            if got := row[0] * 2; got != row[1] { t.Errorf("got %d, want %d", got, row[1]) }
        })
    }
}
> Go создаёт подтесты в цикле. xUnit создаёт случаи из атрибутов с входными данными.
=== kotlin
@org.junit.jupiter.params.ParameterizedTest
@org.junit.jupiter.params.provider.CsvSource("2, 4", "3, 6")
fun doubles(value: Int, expected: Int) {
    org.junit.jupiter.api.Assertions.assertEquals(expected, value * 2)
}
> Один тестовый метод проверяет общее правило, а наборы `InlineData` передают ему разные аргументы.
=== swift
import Testing
@Test(arguments: [(2, 4), (3, 6)])
func doubles(value: Int, expected: Int) {
    #expect(value * 2 == expected)
}
> Swift Testing принимает аргументы у `@Test`. xUnit использует атрибут `Theory` и отдельный набор `InlineData` для каждого случая.
=== rust
#[test]
fn doubles() {
    for (value, expected) in [(2, 4), (3, 6)] {
        assert_eq!(value * 2, expected);
    }
}
> Встроенный тест Rust здесь перебирает данные внутри одного теста. xUnit регистрирует отдельный случай для каждого `InlineData`.
```

```work
Таблица от аналитика
Правила скидок часто приходят таблицей. Её почти целиком переносят в `InlineData`, и потом сидят вдвоём над одним экраном. Нашёлся спорный случай, добавили строку. Такой тест понимает и тот, кто не пишет код.
```

## Что запомнить

- Одинаковые тесты — одно тело и таблица.
- У случая есть имя, у ожидаемого — независимый источник.
- Свойство проверяют там, где готового ответа нет.
