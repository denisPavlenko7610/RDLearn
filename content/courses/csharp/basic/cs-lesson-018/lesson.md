# Исключения: try и catch

Обработай повреждённый пакет так, чтобы ошибка не выключила весь пульт и следующие данные тоже прочитались.

Обработка исключений помогает сообщить о неверном вводе или ошибке чтения файла, не завершая приложение.

## Архив Горизонта

Спутник прислал повреждённую телеметрию, и одно битое значение роняет весь пульт. «Семь лет назад так погас Восточный район, — говорит Кай. — Тогда я решил, что безопаснее всё запретить».

## Разминка

```quiz cs-q-033
После `Robot b = a;` сколько объектов-роботов создано?
- [x] Один
- [ ] Два
- [ ] Ни одного
> Переменная `b` получает ссылку на тот же объект, на который указывает `a`.
```

```quiz cs-q-034
Можно ли из другого класса изменить свойство с `private set`?
- [ ] Да
- [x] Нет, код не соберётся
- [ ] Только через `Console.WriteLine`
> `private set` разрешает менять свойство только внутри объявившего его класса.
```

```quiz cs-q-035
Могут ли в `ISensor[]` лежать объекты разных классов?
- [x] Да, если каждый реализует `ISensor`
- [ ] Нет
- [ ] Только если у классов одинаковое имя
> Каждый элемент массива должен реализовать указанный интерфейс, но классы могут различаться.
```

## Одно неверное значение останавливает программу

`int.Parse` не может превратить текст с буквой в целое число. Запусти пример и посмотри на исключение:

```csharp run crash
string packet = "12a";
int value = int.Parse(packet);

Console.WriteLine(value);
Console.WriteLine("Station is online");
```

## Поймай конкретную ошибку

Блок `try` отмечает операцию, которая может упасть. `catch` указывает тип ошибки, на которую программа умеет ответить:

```csharp run
string packet = "12a";

try
{
    int value = int.Parse(packet);
    Console.WriteLine(value);
}
catch (FormatException)
{
    Console.WriteLine("Damaged packet");
}

Console.WriteLine("Station is online");
```

```text output
Damaged packet
Station is online
```

После ошибки оставшиеся строки в `try` пропускаются, затем работает подходящий `catch`. Исключение имеет тип и сообщение; в `catch (FormatException error)` подробность можно прочитать через `error.Message`. Метод может сообщить об ошибке командой `throw`, а вызывающий код решает, как её обработать.

```quiz cs-q-118
В `try` идут команды: вывести `A`, выполнить `int.Parse("x")`, вывести `B`. В `catch (FormatException)` выводится `C`. Что появится?
- [ ] `A B C`
- [x] `A C`
- [ ] `C`
> После исключения оставшаяся часть `try` пропускается, но уже выведенная `A` остаётся.
```

## Для ожидаемого неверного ввода спроси заранее

Если повреждённые пакеты — обычное дело, `int.TryParse` вернёт `true` или `false`, а `out` поместит число в новую переменную:

```csharp run
string[] packets = { "42", "12a" };

foreach (string packet in packets)
{
    if (int.TryParse(packet, out int value))
    {
        Console.WriteLine(value);
    }
    else
    {
        Console.WriteLine("Damaged packet");
    }
}
```

```text output
42
Damaged packet
```

```compare csharp
try { Console.WriteLine(int.Parse("N/A")); }
catch (FormatException) { Console.WriteLine("invalid"); }
=== python
try:
    print(int("N/A"))
except ValueError:
    print("invalid")
> В C# ветка `catch (FormatException)` ловит ошибку формата числа.
=== javascript
try { console.log(JSON.parse("N/A")); }
catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    console.log("invalid");
}
> В JavaScript здесь взят разбор JSON, который выбрасывает исключение. В C# тип перехватываемой ошибки задаётся в `catch`.
=== typescript
try { console.log(JSON.parse("N/A")); }
catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    console.log("invalid");
}
> В TypeScript тип ошибки проверяется внутри `catch`. В C# её тип указан в заголовке обработчика.
=== java
try { System.out.println(Integer.parseInt("N/A")); }
catch (NumberFormatException error) { System.out.println("invalid"); }
> В C# ошибка разбора формата называется `FormatException`.
=== cpp
try { std::cout << std::stoi("N/A") << '\n'; }
catch (const std::invalid_argument&) { std::cout << "invalid\n"; }
> В C# `catch (FormatException)` выбирает исключение разбора числа.
=== c
const char *text = "N/A";
char *end;
long value = strtol(text, &end, 10);
if (end == text) puts("invalid");
> C проверяет, распознал ли `strtol` хотя бы одну цифру. C# в этом примере обрабатывает исключение разбора.
=== php
try { echo json_decode("N/A", flags: JSON_THROW_ON_ERROR); }
catch (JsonException) { echo "invalid"; }
> В PHP пример разбирает JSON с явным включением исключений. В C# `int.Parse` выбрасывает исключение при неверном формате.
=== go
if value, err := strconv.Atoi("N/A"); err != nil {
    fmt.Println("invalid")
} else {
    fmt.Println(value)
}
> Go возвращает ошибку значением. В примере C# управление переходит в `catch`.
=== kotlin
try { println("N/A".toInt()) }
catch (error: NumberFormatException) { println("invalid") }
> В C# для ошибки формата числа используется `FormatException`.
=== swift
enum ParseError: Error { case invalid }
func parse(_ text: String) throws -> Int {
    guard let value = Int(text) else { throw ParseError.invalid }
    return value
}
do { print(try parse("N/A")) }
catch ParseError.invalid { print("invalid") }
> Swift явно помечает бросающий вызов словом `try`. В C# `try` охватывает блок целиком.
=== rust
match "N/A".parse::<i32>() {
    Ok(value) => println!("{value}"),
    Err(_) => println!("invalid"),
}
> Rust возвращает `Result`. В C# в этом примере ошибка формата передаётся исключением.
```

```work
Пустой catch прячет беду
`catch { }` без единой строки внутри программа переживёт молча, а искать пропавший заказ будут неделю. Поэтому ловят только то, с чем умеют справиться, а остальное пропускают выше. Там одно общее место запишет ошибку в журнал и вежливо ответит человеку.
```

## Что запомнить

- `try` отмечает рискованную операцию, `catch` обрабатывает ошибку указанного типа.
- `error.Message` показывает описание исключения; `throw` сообщает об ошибке вызывающему коду.
- Для ожидаемого неверного числа используй `int.TryParse` и проверь его ответ.
