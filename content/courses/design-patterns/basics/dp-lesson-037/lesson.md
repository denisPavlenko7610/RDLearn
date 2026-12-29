# Result: ошибка как значение

Ты научишься возвращать ожидаемый отказ, а не бросать исключение.

## Архив Горизонта

Неверный код пропуска вызывал исключение, и его ловили в трёх местах по-разному.

## Тип с двумя исходами

```csharp run
Console.WriteLine(Parse("25").Show());
Console.WriteLine(Parse("abc").Show());

static Result Parse(string text) =>
    int.TryParse(text, out var number) ? Result.Ok(number) : Result.Fail("не число");

record Result(bool IsOk, int Value, string Error)
{
    public static Result Ok(int value) => new(true, value, "");
    public static Result Fail(string error) => new(false, 0, error);
    public string Show() => IsOk ? $"значение {Value}" : $"ошибка: {Error}";
}
```

```text output
значение 25
ошибка: не число
```

Вызывающий видит отказ в типе и не может его случайно пропустить.

## Связывание двух шагов

```csharp run
Console.WriteLine(Parse("30").Then(Check).Show());
Console.WriteLine(Parse("500").Then(Check).Show());
Console.WriteLine(Parse("x").Then(Check).Show());

static Result Parse(string text) =>
    int.TryParse(text, out var number) ? Result.Ok(number) : Result.Fail("не число");

static Result Check(int value) =>
    value <= 100 ? Result.Ok(value) : Result.Fail("слишком много");

record Result(bool IsOk, int Value, string Error)
{
    public static Result Ok(int value) => new(true, value, "");
    public static Result Fail(string error) => new(false, 0, error);
    public Result Then(Func<int, Result> next) => IsOk ? next(Value) : this;
    public string Show() => IsOk ? $"значение {Value}" : $"ошибка: {Error}";
}
```

```text output
значение 30
ошибка: слишком много
ошибка: не число
```

Первая ошибка проходит до конца: следующий шаг не выполняется.

```quiz dp-q-371
Что происходит со вторым шагом после ошибки первого?
- [x] Он не выполняется
- [ ] Выполняется с нулём
- [ ] Заменяет ошибку
> Ошибка проходит дальше без изменений.
```

## Компромисс

Исключения остаются для неожиданных сбоев: нет диска, сломан код. Result хорош для отказов, которые ждут.

```quiz dp-q-372
Для какой ситуации подходит Result?
- [x] Пользователь ввёл неверные данные
- [ ] Закончилась память
- [ ] Обращение к null из-за ошибки в коде
> Ожидаемый исход — часть контракта.
```

## Что запомнить

- Отказ виден в типе.
- Ошибка не теряется по пути.
- Исключения для неожиданного.
