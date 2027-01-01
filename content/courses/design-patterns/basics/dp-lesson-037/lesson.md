# Result: ошибка как значение

Неверный код пропуска — не авария, а обычный вторник. Вернём отказ как результат и не дадим о нём забыть.

## Архив Горизонта

Неверный код вызывал исключение. Его ловили в трёх местах, и в одном пустой `catch` открывал шлюз.

## Два исхода в одном типе

```csharp run
foreach (string code in new[] { "7421", "12" })
{
    var result = CheckCode(code);
    Console.WriteLine(result.IsOk ? $"вход разрешён: {result.Value}" : $"отказ: {result.Error}");
}

static Result<int> CheckCode(string text)
{
    if (text.Length != 4) return Result<int>.Fail("нужно 4 цифры");
    return int.TryParse(text, out int code)
        ? Result<int>.Ok(code)
        : Result<int>.Fail("только цифры");
}

class Result<T>
{
    private readonly T? value;
    public bool IsOk { get; }
    public string Error { get; }
    public T Value => IsOk ? value! : throw new InvalidOperationException($"нет значения: {Error}");

    private Result(bool isOk, T? value, string error) => (IsOk, this.value, Error) = (isOk, value, error);
    public static Result<T> Ok(T value) => new(true, value, "");
    public static Result<T> Fail(string error) => new(false, default, error);
}
```

```text output
вход разрешён: 7421
отказ: нужно 4 цифры
```

По типу `Result<int>` видно, что отказ возможен. Закрытый конструктор не даёт создать «и успех, и ошибку сразу», а `Value` при отказе бросает исключение: взять несуществующее значение молча не выйдет.

```pairs
Соедини ситуацию и способ сообщить о ней.
пользователь ввёл неверный код = Result с причиной
заказа с таким номером нет = null или Try-метод
программист передал отрицательный размер = исключение об аргументе
> Ожидаемое возвращают, а нарушение договора и аварию бросают. `Try`-методу причина отказа не нужна, `Result` её хранит.
```

## Цепочка шагов

Несколько шагов подряд, каждый может отказать. Без помощи это лестница из `if`. Метод `Then` выполняет следующий шаг, только если предыдущий удался:

```csharp run
foreach (string text in new[] { "20", "x", "-5" })
    Console.WriteLine(Parse(text).Then(Positive).Then(v => Result.Ok(v * 2)));

static Result Parse(string text) =>
    int.TryParse(text, out int v) ? Result.Ok(v) : Result.Fail("не число");

static Result Positive(int v) => v > 0 ? Result.Ok(v) : Result.Fail("не больше нуля");

record Result(int Value, string? Error)
{
    public static Result Ok(int value) => new(value, null);
    public static Result Fail(string error) => new(0, error);
    public Result Then(Func<int, Result> next) => Error is null ? next(Value) : this;
    public override string ToString() => Error ?? Value.ToString();
}
```

```text output
40
не число
не больше нуля
```

```diagram
Parse <step> | «20» в число
Positive <step> | больше нуля?
× 2 <step> | удвоить

Fail <data> | первая ошибка
Ok <data> | 40
---
Parse -> Positive: Ok
Positive -> × 2: Ok
Parse ..> Fail: не число
Positive ..> Fail: не больше нуля
× 2 ..> Ok
---
1. Parse > Positive: «20» прочиталось, значение идёт дальше.
2. Positive > × 2: Оно больше нуля, снова дальше.
3. × 2 > Ok: Ответ 40.
4. Parse > Fail: А «x» сходит с пути на первом шаге: следующие шаги не вызываются.
> По верхнему пути идёт значение, вниз уходит первая ошибка.
```

```predict dp-q-373
Шагов три, второй отказал. Что напечатает программа?
---
string? error = null;
int runs = 0;
foreach (string step in new[] { "адрес", "оплата!", "доставка" })
{
    if (error is not null) continue;
    runs++;
    if (step.EndsWith('!')) error = step;
}
Console.WriteLine($"{runs} {error}");
= 2 оплата!
> После отказа оставшиеся шаги пропускаются, а причина доходит до конца.
```

## Чего Result не умеет

```bug
Отказ потерян. На какой строке?
---
Result<int> Reserve(int seats)
{
    CheckLimit(seats); <-
    return Result<int>.Ok(seats);
}
> `CheckLimit` вернул `Result`, но его никто не посмотрел. Исключение так не потеряешь, а значение — легко. Поэтому результат всегда присваивают и проверяют.
```

```quiz dp-q-374
Стоит ли заменить на `Result` все исключения в программе?
- [x] Нет: аварии пришлось бы передавать руками через каждый метод
- [ ] Да: исключения устарели
- [ ] Да: тогда программа никогда не упадёт
> Исключение само поднимается до места, где его умеют обработать. Для обрыва сети посреди глубокого вызова это удобнее.
```

## Ошибка проверки превращается в ответ

Сначала передай код 1234, затем строку 12. Успешный ответ содержит число, а короткий код даёт статус 400. Проверь, в какой ветви разрешено читать значение.

```compare aspnet
var result = CheckCode("1234");
return result.IsOk ? Results.Ok(result.Value) : Results.BadRequest(result.Error);
=== express
const result = checkCode("1234");
if (!result.isOk) return res.status(400).json(result.error);
return res.json(result.value);
> Ранний выход не даёт обработчику продолжить работу с ошибочным результатом.
=== fastapi
result = check_code("1234")
if not result.is_ok:
    raise HTTPException(status_code=400, detail=result.error)
return result.value
> Функция check_code возвращает значение ошибки. Исключение HTTPException появляется только при формировании ответа.
=== django
result = check_code("1234")
if not result.is_ok:
    return JsonResponse({"error": result.error}, status=400)
return JsonResponse({"value": result.value})
> Клиент получает поле error при отказе. В тесте проверь статус и отсутствие поля value.
=== spring
var result = checkCode("1234");
if (!result.isOk()) return ResponseEntity.badRequest().body(result.error());
return ResponseEntity.ok(result.value());
> Успех и отказ несут данные разных типов. Обработчик может объявить возвращаемый тип ResponseEntity<?>.
```

```work
Договор на всю команду
Хуже всего проект, где половина методов бросает исключения, а половина возвращает `Result`. Договариваются просто: ожидаемый отказ, вроде «мест нет», это значение, а поломка базы это исключение. На границе, в контроллере, `Result` один раз превращают в код ответа.
```

## Что запомнить

- Ожидаемый отказ — значение с причиной, авария — исключение.
- Цепочка останавливается на первой ошибке.
- Возвращённый результат нельзя выбросить, не посмотрев.
