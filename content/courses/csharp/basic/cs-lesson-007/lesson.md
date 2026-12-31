# Строки (string)

Одни числа на экране никто не прочитает. Научимся собирать из данных понятные сообщения.

Строки помогают собирать понятные сообщения и приводить введённый текст к единому виду.

## Архив Горизонта

Антенна поймала сообщение: `  delta `. Лишние пробелы, маленькие буквы, но Иона узнаёт позывной: так звали робота депо, который неделю назад не вернулся с Восточной линии. Приведи запись к одному виду, чтобы найти её в журнале.

## Вставь значение в текст

```csharp run
string name = "R2";
int charge = 64;

Console.WriteLine($"Robot {name}: {charge}%");
Console.WriteLine($"After patrol: {charge - 20}%");
```

```text output
Robot R2: 64%
After patrol: 44%
```

Знак `$` перед кавычкой включает подстановку: всё, что стоит в фигурных скобках, C# вычислит и вставит в текст. Называется это интерполяцией. Внутри может быть не только имя, но и целое выражение.

Убери `$` в первой строке и посмотри, что получится.

```compare csharp
string label = $"Robot {name}: {charge}%";
=== python
label = f"Robot {name}: {charge}%"
> В C# знак `$` перед кавычкой включает подстановку выражений в фигурных скобках.
=== javascript typescript
const label = `Robot ${name}: ${charge}%`;
> В C# используются двойные кавычки, а знак `$` ставится один раз перед строкой.
=== java
String label = "Robot %s: %d%%".formatted(name, charge);
> В C# значения вписываются прямо в строку как `{name}` и `{charge}`. Процент здесь обычный символ.
=== cpp c
char label[64];
snprintf(label, sizeof label, "Robot %s: %d%%", name, charge);
> C# создаёт строку нужной длины при подстановке. Размер буфера указывать не нужно.
=== php
$label = "Robot {$name}: {$charge}%";
> В C# знак `$` ставится перед всей строкой, а выражения внутри пишутся без него.
=== go
label := fmt.Sprintf("Robot %s: %d%%", name, charge)
> В C# выражения подставляются на месте, поэтому отдельный список аргументов не нужен.
=== kotlin
val label = "Robot ${name}: ${charge}%"
> В C# знак `$` ставится перед всей строкой, фигурные скобки остаются вокруг каждого выражения.
=== swift
let label = "Robot \(name): \(charge)%"
> В C# выражения помещают в фигурные скобки внутри строки с префиксом `$`.
=== rust
let label = format!("Robot {name}: {charge}%");
> В C# подстановку включает префикс `$`, отдельный вызов не нужен.
```

## Подстановка умеет считать

В фигурных скобках может стоять не только имя, но и любое выражение: расчёт, сравнение, вызов метода.

```csharp run
int robots = 4;
int beds = 3;
Console.WriteLine($"Together: {robots + beds}");
Console.WriteLine($"Enough beds: {beds >= robots}");
Console.WriteLine($"Biggest: {Math.Max(robots, beds)}");
```

```text output
Together: 7
Enough beds: False
Biggest: 4
```

```predict cs-q-272
Что выведет программа?
---
int a = 2;
Console.WriteLine($"{a} + {a} = {a + a}");
= 2 + 2 = 4
> Знаки `+` и `=` снаружи скобок — это просто текст.
```

Сравни со склейкой. Обе строки печатают одно и то же, но во второй не нужно следить за пробелами и кавычками.

```csharp run
string name = "Bolt";
int trips = 7;
Console.WriteLine("Robot " + name + " made " + trips + " trips.");
Console.WriteLine($"Robot {name} made {trips} trips.");
```

```text output
Robot Bolt made 7 trips.
Robot Bolt made 7 trips.
```

```csharp run broken
int trips = 7;
Console.WriteLine($"Trips: {trip}");
```

Имя внутри скобок проверяет компилятор. Опечатку в подстановке он найдёт, а в обычном тексте — нет.

```quiz cs-q-273
Что напечатает `Console.WriteLine("Charge: {charge}");`, без знака `$`?
- [ ] Значение переменной
- [ ] Ошибку
- [x] `Charge: {charge}`
> Без `$` скобки и слово внутри — обычный текст.
```

```quiz cs-q-274
Как вывести саму фигурную скобку внутри `$"..."`?
- [x] Удвоить её: `{{`
- [ ] Поставить черту: `\{`
- [ ] Никак
> `$"{{ok}}"` напечатает `{ok}`.
```

```fill cs-q-275
Нужно вывести `Left: 15`. Что вставить?
---
int tank = 40;
int used = 25;
Console.WriteLine($"Left: [[{tank - used}|tank - used|{tank} - {used}]]");
> Расчёт идёт внутри одних скобок. В последнем варианте вышло бы `40 - 25`.
```

## Красивые числа

После двоеточия в скобках пишут **формат**. Самый нужный — число знаков после точки: `F2`.

```csharp run
double water = 12.34567;
Console.WriteLine($"{water:F2}");
Console.WriteLine($"{water:F0}");
```

```text output
12.35
12
```

```pairs
Соедини формат с результатом для числа 7.5.
F2 = 7.50
F0 = 8
F1 = 7.5
> `F` дописывает нули, если знаков не хватает, и округляет, если их слишком много.
```

Целым числам дописывают нули спереди: `D3`. Так номера становятся одной длины и стоят ровно.

```csharp run
int number = 7;
Console.WriteLine($"Robot-{number:D3}");
Console.WriteLine($"Robot-{42:D3}");
```

```text output
Robot-007
Robot-042
```

Ещё два полезных формата: `N0` разделяет тысячи, `P0` превращает долю в проценты.

```csharp run
int population = 1250000;
double part = 0.256;
Console.WriteLine($"{population:N0}");
Console.WriteLine($"{part:P0}");
```

```text output
1,250,000
26 %
```

```predict cs-q-276
Что выведет программа?
---
decimal price = 3.5m;
Console.WriteLine($"{price:F2}");
= 3.50
> Для цены всегда пишут две цифры после точки.
```

А через запятую задают **ширину**. Плюс прижимает вправо, минус влево. Так рисуют таблицы.

```csharp run
Console.WriteLine($"{"Name",-8}{"Trips",6}");
Console.WriteLine($"{"Bolt",-8}{12,6}");
Console.WriteLine($"{"Spark",-8}{7,6}");
```

```text output
Name     Trips
Bolt        12
Spark        7
```

```fill cs-q-277
Секунды нужно показать двумя цифрами: `2:05`. Какой формат?
---
int minutes = 2;
int seconds = 5;
Console.WriteLine($"{minutes}:{seconds:[[D2|F2|N2]]}");
> `D2` дописывает ноль спереди. `F2` добавил бы дробную часть: `5.00`.
```

## Что умеет строка

```csharp run
string raw = "  delta ";
string clean = raw.Trim().ToUpper();

Console.WriteLine(clean);
Console.WriteLine(clean.Length);
Console.WriteLine(clean.Contains("ELT"));
```

```text output
DELTA
5
True
```

После точки пишут то, что ты хочешь от строки: `Trim()` убирает пробелы по краям, `ToUpper()` делает буквы большими, `Contains()` ищет кусочек внутри. Вызовы можно ставить цепочкой, они сработают слева направо.

`Length` — это не действие, а готовое свойство, поэтому круглых скобок у него нет.

```order
Очисти позывной и выведи его большими буквами.
1. string raw = " nova ";
2. string trimmed = raw.Trim();
3. string loud = trimmed.ToUpper();
4. Console.WriteLine(loud);
> Каждая строка берёт то, что подготовила предыдущая.
```

## Каждый знак по номеру

Строка — это ряд знаков, и у каждого есть номер, **индекс**. Счёт начинается с нуля.

```csharp run
string word = "DELTA";
Console.WriteLine(word[0]);
Console.WriteLine(word[4]);
Console.WriteLine(word[^1]);
```

```text output
D
A
A
```

`[^1]` значит «первый с конца». Последний знак ещё можно взять как `word[word.Length - 1]`.

```predict cs-q-278
Что выведет программа?
---
string code = "X7-B";
Console.WriteLine(code[1]);
Console.WriteLine(code[^1]);
= 7
= B
> Номер 1 — это второй знак. С конца первый — `B`.
```

```csharp run crash
string word = "DELTA";
Console.WriteLine(word[5]);
```

Знаков пять, а номера идут от 0 до 4. Пятого нет, и программа упала.

```quiz cs-q-279
Какой номер у последнего знака строки из 10 знаков?
- [ ] 1
- [x] 9
- [ ] 10
> Последний номер всегда на единицу меньше длины.
```

```bug
Программа должна вывести первую букву имени, а выводит вторую. Где ошибка?
---
string name = "Mira";
char first = name[1]; <-
Console.WriteLine(first);
> Первая буква лежит под номером 0.
```

## Отрезать кусок

Часть строки берут **диапазоном**: `[откуда..до]`. Знак под правым номером уже не входит.

```csharp run
string message = "SOS-1407-DELTA";
Console.WriteLine(message[0..3]);
Console.WriteLine(message[4..8]);
Console.WriteLine(message[9..]);
Console.WriteLine(message[..3]);
```

```text output
SOS
1407
DELTA
SOS
```

Если номер пропустить, C# возьмёт край: `[9..]` — до конца, `[..3]` — с начала.

```pairs
Соедини диапазон строки `"HORIZON"` с результатом.
[0..3] = HOR
[3..] = IZON
[^2..] = ON
[1..2] = O
> Сколько знаков получится? Правый номер минус левый.
```

```predict cs-q-280
Что выведет программа?
---
string date = "2031-04-12";
Console.WriteLine(date[5..7]);
= 04
> Знаки под номерами 5 и 6: месяц.
```

В старом коде то же делает метод `Substring(откуда, сколько)`. Второе число здесь — **количество**, а не номер.

```csharp run
string date = "2031-04-12";
Console.WriteLine(date.Substring(5, 2));
Console.WriteLine(date.Substring(5));
```

```text output
04
04-12
```

```fill cs-q-281
Из позывного `NOVA-12` нужна только цифровая часть. Что вставить?
---
string call = "NOVA-12";
Console.WriteLine(call[[[5..|..5|5]]]);
> Цифры стоят с номера 5 и до конца.
```

```quiz cs-q-282
Чем опасен диапазон `[0..10]` для строки из шести знаков?
- [ ] Ничем, лишнее пропустится
- [ ] Получится пустая строка
- [x] Программа упадёт: десятого знака нет
> Сначала проверь `Length`, потом режь.
```

## Найти и заменить

Кроме `Contains` у строки есть и другие вопросы: с чего начинается, чем кончается, где стоит кусок.

```csharp run
string file = "report_07.txt";
Console.WriteLine(file.StartsWith("report"));
Console.WriteLine(file.EndsWith(".txt"));
Console.WriteLine(file.IndexOf("_"));
Console.WriteLine(file.IndexOf("?"));
```

```text output
True
True
6
-1
```

`IndexOf` отвечает номером первого совпадения. Если куска нет, ответ `-1`: такого номера у знака быть не может.

```predict cs-q-283
Что выведет программа?
---
string text = "banana";
Console.WriteLine(text.IndexOf("na"));
Console.WriteLine(text.LastIndexOf("na"));
= 2
= 4
> `b` — 0, `a` — 1, `n` — 2. Последнее `na` начинается с четвёртого.
```

```quiz cs-q-284
`IndexOf` вернул `0`. Что это значит?
- [ ] Кусок не найден
- [ ] Строка пустая
- [x] Кусок стоит в самом начале
> «Не найден» — это `-1`. Поэтому проверяют `>= 0`, а не `> 0`.
```

Метод `Replace` меняет **все** совпадения сразу.

```csharp run
string noisy = "D*E*L*T*A";
Console.WriteLine(noisy.Replace("*", ""));
Console.WriteLine("ice and rice".Replace("ice", "fire"));
```

```text output
DELTA
fire and rfire
```

Вторая строка напоминает: `Replace` не знает слов. Он нашёл `ice` и внутри `rice`.

```predict cs-q-285
Что выведет программа?
---
string path = "a/b/c";
Console.WriteLine(path.Replace("/", " > "));
= a > b > c
> Оба знака заменены одним вызовом.
```

```order
Достань имя из строки `"name: Bolt"`.
1. string line = "name: Bolt";
2. int colon = line.IndexOf(":");
3. string name = line[(colon + 1)..].Trim();
4. Console.WriteLine(name);
> Находим двоеточие, берём всё после него и убираем пробел.
```

## Разрезать и склеить

Данные часто приходят одной строкой с разделителем. `Split` режет её на части.

```csharp run
string line = "Bolt;12;ready";
string[] parts = line.Split(";");
Console.WriteLine(parts[0]);
Console.WriteLine(parts[1]);
Console.WriteLine(parts.Length);
```

```text output
Bolt
12
3
```

Получился **массив**: несколько строк под одним именем и с номерами. О массивах будет отдельный урок, а брать часть по номеру ты уже умеешь.

```predict cs-q-286
Что выведет программа?
---
string words = "red green blue";
string[] colors = words.Split(" ");
Console.WriteLine(colors[2]);
Console.WriteLine(colors.Length);
= blue
= 3
> Частей три, номера от 0 до 2.
```

Обратное действие — `string.Join`: он склеивает части, вставляя между ними разделитель.

```csharp run
string joined = string.Join(", ", "Mira", "Ren", "Kai");
Console.WriteLine(joined);
Console.WriteLine(string.Join("-", 1, 2, 3));
```

```text output
Mira, Ren, Kai
1-2-3
```

```quiz cs-q-287
Почему `Join` удобнее, чем склеивать `+ ", "`?
- [x] После последнего слова не останется лишней запятой
- [ ] Он работает только с числами
- [ ] Он сам сортирует
> Разделитель ставится только **между** частями.
```

```order
Преврати `"b,a"` в `"b | a"`.
1. string line = "b,a";
2. string[] parts = line.Split(",");
3. string result = string.Join(" | ", parts);
4. Console.WriteLine(result);
> Сначала разрезать по старому разделителю, потом склеить новым.
```

```bug
Из строки `"5+7"` нужно получить 12, а выходит 57. Где ошибка?
---
string[] parts = "5+7".Split("+");
string sum = parts[0] + parts[1]; <-
Console.WriteLine(sum);
> `Split` возвращает текст. Каждую часть нужно превратить в число: `int.Parse(parts[0])`.
```

## Строка не меняется

```csharp run
string signal = "ready";
signal.ToUpper();
Console.WriteLine(signal);
```

```text output
ready
```

Странно? `ToUpper()` не трогает исходную строку, а возвращает новую. Мы её никуда не положили, и она потерялась. Исправь вторую строку так, чтобы результат сохранился.

```quiz cs-q-007
Чему равен `Length` у строки `"A B"`?
- [ ] 2
- [x] 3
- [ ] 5
> Пробел — такой же символ, как буквы. А кавычки в строку не входят.
```

```fill cs-q-019
Нужно вывести, сколько букв в позывном. Выбери слово.
---
string call = "NOVA";
Console.WriteLine(call.[[Length|Length()|Trim()]]);
> `Length` — свойство, скобки ему не нужны. `Trim()` вернул бы саму строку, а не её длину.
```

```work
Переводчику нужна целая фраза
В службе доставки сообщение «Анна передаёт заказ Ли» собирают по шаблону. В нём два места для имён. Если назвать их `sender` и `recipient`, переводчик сможет поменять порядок слов и сохранить смысл. Для проверки подставляют разные имена. Когда обе стороны зовут одинаково, перепутанные места легко пропустить.
```

## Собирать по кусочкам

Раз строка не меняется, `text += "!"` создаёт **новую** строку и кладёт её в ту же коробку.

```csharp run
string report = "Start";
report += " -> patrol";
report += " -> base";
Console.WriteLine(report);
```

```text output
Start -> patrol -> base
```

Для десятка кусочков это нормально. Для десятков тысяч программа начнёт тормозить: каждый раз она переписывает всё заново. Тогда берут `StringBuilder`.

```csharp run
using System.Text;

StringBuilder log = new StringBuilder();
log.Append("Start");
log.Append(" -> patrol");
log.Append(" -> base");
Console.WriteLine(log.ToString());
```

```text output
Start -> patrol -> base
```

```quiz cs-q-288
Чем `StringBuilder` отличается от `string`?
- [x] Он меняется на месте, а не создаёт новую строку каждый раз
- [ ] Он хранит только числа
- [ ] Он всегда быстрее, даже для двух слов
> Для пары слов разницы нет, а код с ним длиннее.
```

```predict cs-q-289
Что выведет программа?
---
string a = "go";
string b = a;
a += "!";
Console.WriteLine(a);
Console.WriteLine(b);
= go!
= go
> В `a` положили новую строку, а `b` осталась со старой.
```

```pairs
Соедини строку кода с тем, что останется в `s`.
ничего не изменится = s.Trim();
текст без пробелов по краям = s = s.Trim();
текст с пробелом в конце = s += " ";
пустая строка = s = "";
> Меняется только то, что стоит слева от знака `=`.
```

## Пусто, пробелы и null

Пустая строка `""` — это строка, просто в ней ноль знаков. Строка из пробелов выглядит так же, но она не пустая.

```csharp run
string empty = "";
string spaces = "   ";
Console.WriteLine(empty.Length);
Console.WriteLine(spaces.Length);
Console.WriteLine(string.IsNullOrEmpty(spaces));
Console.WriteLine(string.IsNullOrWhiteSpace(spaces));
```

```text output
0
3
False
True
```

Когда проверяешь, что ввёл человек, бери `IsNullOrWhiteSpace`. Он ловит и пустоту, и пробелы, и `null`.

```quiz cs-q-290
Человек нажал пробел и Enter вместо имени. Какая проверка это поймает?
- [ ] `name == ""`
- [ ] `name.Length == 0`
- [x] `string.IsNullOrWhiteSpace(name)`
> В строке один знак, поэтому две последние проверки скажут, что имя есть.
```

А если в переменной `null`, у неё нельзя спросить даже длину.

```csharp run crash
string? name = null;
Console.WriteLine(name!.Length);
```

Ошибка `NullReferenceException` — самая знаменитая в C#. Знак `?.` спасает: «если есть, спроси, а если нет, верни пусто».

```csharp run
string? name = null;
Console.WriteLine(name?.Length ?? 0);
```

```text output
0
```

```predict cs-q-291
Что выведет программа?
---
string? call = null;
Console.WriteLine(call ?? "no signal");
= no signal
> Слева пусто, поэтому взяли запасной текст.
```

## Сравнить без сюрпризов

Знак `==` требует полного совпадения: регистр и пробелы важны. Перед сравнением ввод приводят к одному виду.

```csharp run
string input = "  Yes ";
string answer = input.Trim().ToLower();
Console.WriteLine(answer == "yes");
```

```text output
True
```

```bug
Команда `STOP` не срабатывает. В какой строке ошибка?
---
string command = " STOP ";
command = command.ToLower(); <-
Console.WriteLine(command == "stop");
> Буквы стали маленькими, а пробелы остались. Нужно `command.Trim().ToLower()`.
```

Чтобы расставить строки по алфавиту, их сравнивают методом `CompareTo`. Ответ меньше нуля значит «стоит раньше».

```csharp run
Console.WriteLine("apple".CompareTo("banana") < 0);
Console.WriteLine("kiwi".CompareTo("kiwi"));
```

```text output
True
0
```

```quiz cs-q-292
Как проверить, что пароль введён верно?
- [ ] `input.Contains(password)`
- [x] `input == password`, ничего не меняя
- [ ] `input.ToLower() == password.ToLower()`
> В пароле регистр важен. А настоящие пароли вообще не хранят текстом: об этом расскажет курс безопасности.
```

## Прочитать с клавиатуры

`Console.ReadLine()` ждёт, пока человек напечатает строку и нажмёт Enter, и возвращает напечатанное.

```csharp
Console.Write("Your name: ");
string? name = Console.ReadLine();
Console.WriteLine($"Hello, {name}!");
```

Возвращается всегда **текст**, даже если напечатали цифры. Поэтому числа превращают через `int.TryParse`.

```csharp
Console.Write("How many robots? ");
if (int.TryParse(Console.ReadLine(), out int count))
{
    Console.WriteLine($"Need {count * 2} batteries");
}
else
{
    Console.WriteLine("Please type a number");
}
```

```quiz cs-q-293
Почему здесь `TryParse`, а не `Parse`?
- [x] Человек может напечатать что угодно, а программа не должна падать
- [ ] `Parse` не умеет читать с клавиатуры
- [ ] Так короче
> Всё, что приходит снаружи, сначала проверяют.
```

```order
Собери программу, которая удваивает введённое число.
1. string? text = Console.ReadLine();
2. int number = int.Parse(text!);
3. int doubled = number * 2;
4. Console.WriteLine(doubled);
> Прочитать, превратить в число, посчитать, показать.
```

## Расшифруем сигнал Дельты

Сообщение пришло с шумом: лишние знаки, пробелы, всё в одной строке. Разберём его по шагам.

```csharp run
string raw = "  delta#07 | charge=4 | road=NONE ";

string[] parts = raw.Trim().Split("|");
string robot = parts[0].Trim().Replace("#", "-").ToUpper();
string charge = parts[1].Trim();
int percent = int.Parse(charge[(charge.IndexOf("=") + 1)..]);
bool lost = parts[2].Contains("NONE");

Console.WriteLine($"Robot: {robot}");
Console.WriteLine($"Charge: {percent}%");
Console.WriteLine($"Lost: {lost}");
```

```text output
Robot: DELTA-07
Charge: 4%
Lost: True
```

Прочитай третью строку расчётов: найти `=`, взять всё после него, превратить в число. Каждый кусочек ты уже знаешь.

```predict cs-q-294
Что выведет программа?
---
string part = " road=NONE ";
Console.WriteLine(part.Trim()[..4]);
= road
> Сначала убрали пробелы, потом взяли первые четыре знака.
```

```quiz cs-q-295
Что случится, если Дельта пришлёт сообщение без заряда: `"delta#07"`?
- [x] Программа упадёт: части с номером 1 нет
- [ ] Заряд станет нулём
- [ ] Ничего
> Поэтому перед разбором проверяют `parts.Length`. Чужим данным не верят на слово.
```

```fill cs-q-296
Нужно вывести позывной ровно из восьми знаков, прижав влево. Что вставить?
---
string call = "NOVA";
Console.WriteLine($"[{call,[[-8|8|D8]]}]");
> Минус прижимает влево, плюс — вправо. `D8` подходит только целым числам.
```

## Что запомнить

- `$"Robot {name}"` подставляет значение, `{x:F2}` задаёт формат, `{x,8}` — ширину.
- Методы строки возвращают новую строку: результат нужно сохранить.
- Знаки считают с нуля: `word[0]`, `word[^1]`, кусок — `word[2..5]`.
- `IndexOf` возвращает номер или `-1`, `Replace` меняет все совпадения.
- `Split` режет строку на части, `string.Join` склеивает их обратно.
- Ввод сначала чистят (`Trim`, `ToLower`), потом сравнивают. Пустоту ловит `IsNullOrWhiteSpace`.
