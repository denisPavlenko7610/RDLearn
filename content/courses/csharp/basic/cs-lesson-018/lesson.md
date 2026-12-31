# Исключения: try и catch

Обработай повреждённый пакет так, чтобы ошибка не выключила весь пульт и следующие данные тоже прочитались.

Обработка исключений помогает сообщить о неверном вводе или ошибке чтения файла, не завершая приложение.

## Архив Горизонта

Спутник прислал повреждённую телеметрию, и одно битое значение роняет весь пульт. «Семь лет назад так отключили Восточную линию, — говорит Кай. — Тогда я решил, что безопаснее всё запретить».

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

## Прочитай сообщение о падении

Упавшая программа рассказывает о себе три вещи: **вид** ошибки, **описание** и **место**.

```text
Unhandled exception. System.FormatException:
The input string '12a' was not in a correct format.
   at System.Int32.Parse(String s)
   at Program.Main() in Program.cs:line 2
```

Вид — `FormatException`: текст не того формата. Описание показывает сам текст. А внизу строка твоей программы, которая до этого довела.

```pairs
Соедини вид ошибки с причиной.
FormatException = текст не похож на число
DivideByZeroException = целое поделили на ноль
IndexOutOfRangeException = такого номера в массиве нет
KeyNotFoundException = такого ключа нет в словаре
NullReferenceException = обратились к пустоте
> Все пять ты уже встречал по дороге. Называются они **исключениями**.
```

```quiz cs-q-470
В отчёте пять строк `at ...`, верхние три — из самого .NET. Куда смотреть?
- [x] На первую сверху строку из твоего файла
- [ ] Только на самую верхнюю
- [ ] На самую нижнюю
> Ошибка в .NET маловероятна. Скорее всего, ты передал туда что-то не то.
```

Важно отличать исключение от ошибки сборки. Ошибку сборки C# находит до запуска, исключение случается **во время** работы.

```pairs
Соедини проблему с моментом, когда её заметят.
забыли точку с запятой = до запуска
текст вместо числа в файле = во время работы
опечатка в имени метода = ещё при сборке
> Компилятор видит код, но не видит данных, которые придут завтра.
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

## Куда пойдёт программа

Пройдём оба пути: когда всё хорошо и когда случилась ошибка.

```walk
Console.WriteLine("A");
try
{
    Console.WriteLine("B");
    int n = int.Parse(text);
    Console.WriteLine("C");
}
catch (FormatException)
{
    Console.WriteLine("D");
}
Console.WriteLine("E");
---
Текст "42": ошибки нет, `catch` пропускаем. Вывод A B C E
> 1, 4-6, 12
Текст "x": на пятой строке ошибка, `C` не печатается. Вывод A B D E
> 1, 4, 5, 10, 12
```

```predict cs-q-471
Что выведет программа?
---
try
{
    Console.WriteLine("one");
    int[] a = { 1 };
    Console.WriteLine(a[3]);
    Console.WriteLine("two");
}
catch (IndexOutOfRangeException)
{
    Console.WriteLine("three");
}
Console.WriteLine("four");
= one
= three
= four
> На чтении `a[3]` прыгнули в `catch`, поэтому `two` пропущено.
```

Если вид ошибки не совпал, `catch` её не поймает, и программа упадёт как обычно.

```csharp run crash
try
{
    int[] a = { 1 };
    Console.WriteLine(a[3]);
}
catch (FormatException)
{
    Console.WriteLine("caught");
}
```

```order
Собери защиту от деления на ноль.
1. try
2. {
3. Console.WriteLine(100 / robots);
4. }
5. catch (DivideByZeroException)
6. {
7. Console.WriteLine("no robots");
8. }
> Сначала опасное действие, потом ответ на его ошибку.
```

```quiz cs-q-472
Зачем в `try` кладут как можно меньше строк?
- [x] Чтобы было ясно, какая из них могла упасть
- [ ] `try` работает медленно
- [ ] Больше трёх строк нельзя
> Когда внутри тридцать строк, `catch` не знает, что именно спасать.
```

## Разные ошибки — разные ответы

Блоков `catch` может быть несколько. Сработает **первый**, который подходит по виду.

```csharp run
using System.Collections.Generic;

Dictionary<string, string> data = new() { ["a"] = "10", ["b"] = "ten" };

foreach (string key in new[] { "a", "b", "c" })
{
    try
    {
        Console.WriteLine(int.Parse(data[key]) * 2);
    }
    catch (KeyNotFoundException)
    {
        Console.WriteLine($"{key}: no such sensor");
    }
    catch (FormatException)
    {
        Console.WriteLine($"{key}: damaged");
    }
}
```

```text output
20
b: damaged
c: no such sensor
```

Все исключения произошли от одного общего вида, `Exception`. `catch (Exception)` ловит любое. Поэтому его ставят последним.

```csharp run broken
try
{
    int.Parse("x");
}
catch (Exception)
{
    Console.WriteLine("something");
}
catch (FormatException)
{
    Console.WriteLine("format");
}
```

Общий блок забрал бы всё, и до второго дело не дошло бы никогда. C# замечает это сам.

```quiz cs-q-473
Когда `catch (Exception)` уместен?
- [ ] Вокруг каждой строки
- [ ] Никогда
- [x] На самом верху программы: записать ошибку в журнал и закончить аккуратно
> В середине программы он прячет и опечатки, и настоящие поломки. Лови то, с чем умеешь справиться.
```

Само исключение можно взять в руки: дай ему имя и спроси, какого оно вида.

```csharp run
try
{
    int.Parse("12a");
}
catch (Exception error)
{
    Console.WriteLine($"Problem: {error.GetType().Name}");
}
```

```text output
Problem: FormatException
```

Ещё у него есть `Message`: описание словами. Для своих ошибок ты пишешь его сам.

```predict cs-q-474
Что выведет программа?
---
try
{
    throw new InvalidOperationException("hatch is open");
}
catch (InvalidOperationException error)
{
    Console.WriteLine(error.Message);
}
= hatch is open
> `throw` создал ошибку с нашим текстом, а `catch` его прочитал.
```

## Что бы ни случилось: finally

Блок `finally` выполняется **всегда**: была ошибка или нет. Там закрывают, выключают и убирают за собой.

```csharp run
foreach (string text in new[] { "5", "x" })
{
    Console.WriteLine("open hatch");
    try
    {
        Console.WriteLine(int.Parse(text));
    }
    catch (FormatException)
    {
        Console.WriteLine("damaged");
    }
    finally
    {
        Console.WriteLine("close hatch");
    }
}
```

```text output
open hatch
5
close hatch
open hatch
damaged
close hatch
```

```predict cs-q-475
Что выведет программа?
---
int Read(string text)
{
    try
    {
        return int.Parse(text);
    }
    catch (FormatException)
    {
        return -1;
    }
    finally
    {
        Console.WriteLine("done");
    }
}

Console.WriteLine(Read("x"));
= done
= -1
> `finally` успевает выполниться даже после `return`, поэтому `done` появилось раньше ответа.
```

```quiz cs-q-476
Что положить в `finally`?
- [ ] Главное действие программы
- [x] Закрытие файла или соединения
- [ ] Обработку ошибки
> Для закрытия есть ещё более удобное слово `using`: о нём расскажет следующий уровень.
```

## Сообщи об ошибке сам: throw

Метод может обнаружить, что работать дальше нельзя. Тогда он **бросает** исключение: заканчивается сразу и передаёт решение тому, кто его вызвал.

```csharp run
try
{
    Launch(-5);
}
catch (ArgumentOutOfRangeException error)
{
    Console.WriteLine($"Launch cancelled: {error.ParamName}");
}

void Launch(int fuel)
{
    if (fuel < 0) throw new ArgumentOutOfRangeException(nameof(fuel));
    Console.WriteLine($"Flying with {fuel}");
}
```

```text output
Launch cancelled: fuel
```

`nameof(fuel)` — это просто текст `"fuel"`, но с проверкой: переименуешь параметр, поменяется и он.

```pairs
Соедини ситуацию с исключением.
передали неверный аргумент = ArgumentException
передали null = ArgumentNullException
число вне границ = ArgumentOutOfRangeException
сейчас этого делать нельзя = InvalidOperationException
> Готовых видов хватает почти всегда. Свой делают, когда его будут ловить отдельно.
```

Исключение летит вверх по стопке вызовов, пока его кто-нибудь не поймает.

```csharp run
try
{
    Morning();
}
catch (InvalidOperationException error)
{
    Console.WriteLine($"caught at the top: {error.Message}");
}

void Morning()
{
    Console.WriteLine("morning");
    CheckPower();
    Console.WriteLine("never printed");
}

void CheckPower()
{
    throw new InvalidOperationException("no power");
}
```

```text output
morning
caught at the top: no power
```

```order
Куда по порядку заглянет исключение из `CheckPower`?
1. CheckPower: catch нет
2. Morning: catch нет
3. основная программа: catch подходит
> Если бы не поймал никто, программа бы остановилась.
```

```bug
Метод возвращает 0, если заряд узнать не удалось. Почему это опасно и какая строка виновата?
---
int ReadCharge(string text)
{
    if (int.TryParse(text, out int value)) return value;
    return 0; <-
}
> Ноль — тоже настоящий заряд. Вызвавший решит, что робот разряжен. Честнее бросить исключение или вернуть `int?` с `null`.
```

Поймали, записали в журнал, а решать должен кто-то выше? Пиши просто `throw;`, без имени: так сохранится место, где всё началось.

```quiz cs-q-477
Чем `throw;` лучше, чем `throw error;`?
- [ ] Ничем
- [x] Он не стирает след: видно, где ошибка случилась на самом деле
- [ ] Он короче
> `throw error;` начинает след заново, с этой строки.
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
Когда сохранение не удалось
Редактор не смог записать файл. Пустой `catch` скроет ошибку, и человек может закрыть документ, считая правки сохранёнными. При отказе в доступе можно предложить выбрать другую папку. Отметку «Есть изменения» снимают только после успешной записи.
+ текст остаётся доступен для повторной попытки
- если причина ошибки неизвестна, её нужно передать дальше, чтобы программа не сообщила об успехе
```

## Спросить или поймать

Исключение — для **неожиданного**. Если плохие данные приходят каждый день, это не исключение, а обычная работа: спроси заранее.

```pairs
Соедини опасное действие с вопросом.
int.Parse(s) = int.TryParse
d[key] = d.TryGetValue
a[i] = i < a.Length
x / y = y != 0
robot.Name = robot != null
> Слева то, что может упасть. Справа проверка, после которой не упадёт.
```

```quiz cs-q-478
Человек ввёл в поле возраста «двадцать». Исключение или проверка?
- [ ] Ни то, ни другое
- [x] Проверка: люди ошибаются постоянно
- [ ] Исключение
> Скажи человеку, что не так, и спроси ещё раз.
```

```quiz cs-q-479
Файл настроек, без которого программа не работает, пропал. Что делать?
- [ ] Молча продолжить
- [ ] Вернуть пустые настройки
- [x] Бросить исключение с понятным текстом
> Продолжать нечем. Чем раньше и яснее это сказано, тем быстрее починят.
```

```predict cs-q-480
Что выведет программа?
---
int bad = 0;
foreach (string s in new[] { "4", "", "7", "x" })
{
    if (!int.TryParse(s, out _)) bad++;
}
Console.WriteLine(bad);
= 2
> Пустой текст и `x` — не числа. Знак `_` значит «само число мне не нужно».
```

## Телеметрия спутника

Соберём разбор целиком: битые пакеты считаем и пропускаем, невозможные значения отмечаем, а пульт работает до конца.

```csharp run
using System.Collections.Generic;

string[] packets = { "temp=21", "temp=1x", "charge=140", "oops", "charge=64" };
int good = 0;
List<string> problems = new();

foreach (string packet in packets)
{
    try
    {
        var (name, value) = Parse(packet);
        Console.WriteLine($"{name}: {value}");
        good++;
    }
    catch (FormatException error)
    {
        problems.Add($"{packet} ({error.Message})");
    }
}

Console.WriteLine($"good {good}, bad {problems.Count}");
foreach (string problem in problems) Console.WriteLine(problem);

(string, int) Parse(string packet)
{
    string[] parts = packet.Split("=");
    if (parts.Length != 2) throw new FormatException("no value");
    if (!int.TryParse(parts[1], out int value)) throw new FormatException("not a number");
    if (value > 100) throw new FormatException("too big");
    return (parts[0], value);
}
```

```text output
temp: 21
charge: 64
good 2, bad 3
temp=1x (not a number)
charge=140 (too big)
oops (no value)
```

```quiz cs-q-481
Почему `try` стоит **внутри** цикла, а не вокруг него?
- [ ] Вокруг цикла `try` поставить нельзя
- [x] Битый пакет прерывает только свой шаг, остальные обрабатываются
- [ ] Так быстрее
> Снаружи первая же ошибка закончила бы весь разбор.
```

```bug
Пульт продолжает работать, но о битых пакетах никто не узнает. Какая строка прячет беду?
---
try
{
    Handle(packet);
}
catch (Exception) { } <-
> Пустой `catch` проглатывает всё, даже опечатки. Запиши хотя бы, что и где случилось.
```

```quiz cs-q-482
Чем полезно собрать проблемы в список, а не печатать сразу?
- [x] Можно показать отчёт в конце, посчитать их или отправить дальше
- [ ] Список быстрее печатает
- [ ] Иначе исключение не поймается
> Ошибки — тоже данные. С ними можно работать.
```

## Что запомнить

- `try` отмечает рискованную операцию, `catch` обрабатывает ошибку указанного вида, `finally` выполняется всегда.
- После ошибки остаток `try` пропускается.
- Лови только то, с чем умеешь справиться. Пустой `catch` прячет беду.
- `throw` заканчивает метод и передаёт ошибку вызвавшему, `throw;` отправляет пойманную дальше.
- `error.Message` показывает описание, а след `at ...` — место.
- Обычные ошибки ввода проверяй заранее: `TryParse`, `TryGetValue`, сравнение с границей.
