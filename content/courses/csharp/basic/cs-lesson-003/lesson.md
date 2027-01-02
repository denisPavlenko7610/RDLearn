# Типы данных

Число, текст и ответ «да или нет» компьютер хранит по-разному. Тип переменной говорит ему, с чем он имеет дело.

Типы помогают программе различать число заказа, текстовое название и ответ «да/нет».

## Архив Горизонта

Архивариус Иона разбирает карточку вагона A7. Имя, заряд и состояние связи записаны вперемешку, и система отказывается их читать. Каждому полю нужен свой тип.

## Четыре типа на каждый день

В паспорте робота имя хранится как строка текста (`string`), заряд — как целое число (`int`), запас воды — как число с дробной частью (`double`). Для ответа на вопрос «Робот на связи?» нужен **логический тип** `bool`. У него два значения: `true` («да») и `false` («нет»).

```csharp run
string name = "A7";
int energy = 80;
double water = 2.5;
bool online = true;

Console.WriteLine(name);
Console.WriteLine(energy);
Console.WriteLine(water);
Console.WriteLine(online);
```

```text output
A7
80
2.5
True
```

| Тип | Что хранит | Пример |
| --- | --- | --- |
| `string` | текст | `"A7"` |
| `int` | целое число | `80` |
| `double` | число с дробной частью | `2.5` |
| `bool` | да или нет | `true`, `false` |

В коде дробное число пишут через точку, а `true` и `false` — маленькими буквами и без кавычек.

```compare csharp
string name = "A7";
int energy = 80;
double water = 2.5;
bool online = true;
=== python
name = "A7"
energy = 80
water = 2.5
online = True
> `str` здесь называется `string`, `float` — `double`. Целое `int` ограничено примерно двумя миллиардами, а `true` пишется с маленькой буквы.
=== javascript
const name = "A7";
const energy = 80;
const water = 2.5;
const online = true;
> Одному `number` соответствуют два типа: `int` для целых и `double` для дробных. Тип нужно выбрать сразу.
=== typescript
const name: string = "A7";
const energy: number = 80;
const water: number = 2.5;
const online: boolean = true;
> Одному `number` соответствуют два типа: `int` для целых и `double` для дробных. `boolean` здесь `bool`.
=== java
String name = "A7";
int energy = 80;
double water = 2.5;
boolean online = true;
> Почти одно и то же: `string` пишут с маленькой буквы, а `boolean` короче — `bool`.
=== cpp
std::string name = "A7";
int energy = 80;
double water = 2.5;
bool online = true;
> Типы те же. `string` встроен в язык, заголовок для него подключать не нужно.
=== c
const char *name = "A7";
int energy = 80;
double water = 2.5;
bool online = true;
> Числа те же. А `string` — настоящий тип, не указатель на символы: он знает свою длину, и строки можно соединять через `+`.
=== php
$name = "A7";
$energy = 80;
$water = 2.5;
$online = true;
> Дробный тип называется `double`. Со строками осторожно: `"80" + 5` в C# даёт текст `805`, а не число 85.
=== go
var name string = "A7"
var energy int = 80
var water float64 = 2.5
var online bool = true
> `float64` здесь называется `double`. Размер `int` в C# всегда 32 бита и от компьютера не зависит.
=== kotlin
val name: String = "A7"
val energy: Int = 80
val water: Double = 2.5
val online: Boolean = true
> Типы те же, но с маленькой буквы и перед именем. `Boolean` здесь `bool`.
=== swift
let name: String = "A7"
let energy: Int = 80
let water: Double = 2.5
let online: Bool = true
> Типы те же, но с маленькой буквы и перед именем. `int` в C# всегда 32 бита.
=== rust
let name: &str = "A7";
let energy: i32 = 80;
let water: f64 = 2.5;
let online: bool = true;
> `i32` здесь называется `int`, `f64` — `double`. Для текста достаточно одного типа `string`.
```

```pairs
Соедини значение с его типом.
"42" = string
42 = int
4.2 = double
false = bool
> Кавычки дают текст, точка — дробное число, а `true` и `false` пишутся без кавычек.
```

## Зачем вообще нужны типы

**Тип** отвечает на два вопроса: что может лежать в коробке и что с этим можно делать. Числа складывают, у текста считают буквы, ответ «да/нет» проверяют.

```csharp run
int crates = 6;
string label = "tools";
Console.WriteLine(crates * 2);
Console.WriteLine(label.Length);
```

```text output
12
5
```

`Length` — длина текста в знаках. У числа её нет, и C# скажет об этом ещё до запуска.

```csharp run broken
int crates = 6;
Console.WriteLine(crates.Length);
```

```csharp run broken
string label = "tools";
Console.WriteLine(label * 2);
```

Умножить слово на два нельзя. Обе ошибки нашёл компилятор, а не пользователь в три часа ночи. Ради этого типы и придумали.

```quiz cs-q-173
Когда C# проверяет, что типы подходят друг другу?
- [x] До запуска программы
- [ ] Во время работы, когда дойдёт до строки
- [ ] Никогда, это забота человека
> Такой язык называют **статически типизированным**. Опечатка в типе не доживёт до запуска.
```

```pairs
Соедини вопрос с подходящим типом.
Сколько ящиков? = int
Какая температура? = double
Как зовут робота? = string
Дверь открыта? = bool
> Сначала прислушайся к вопросу, потом выбирай коробку.
```

## Целые числа: int

`int` хранит целые числа примерно от минус двух миллиардов до плюс двух миллиардов. Точные границы можно спросить у самого типа.

```csharp run
Console.WriteLine(int.MinValue);
Console.WriteLine(int.MaxValue);
```

```text output
-2147483648
2147483647
```

Большие числа трудно читать. Разделяй тройки знаком `_`: C# его просто не замечает.

```csharp run
int population = 1_250_000;
Console.WriteLine(population);
```

```text output
1250000
```

```predict cs-q-174
Что выведет программа?
---
int cash = 10_000;
Console.WriteLine(cash + 1);
= 10001
> Подчёркивание помогает человеку. Для C# это обычные десять тысяч.
```

```quiz cs-q-175
Подойдёт ли `int` для числа людей на Земле, около 8 миллиардов?
- [ ] Да, если писать с подчёркиваниями
- [x] Нет, оно больше 2 147 483 647
- [ ] Да, числа все целые
> Целое — ещё не значит, что поместится. Для таких чисел есть `long`.
```

`long` тоже хранит целые числа, но границы у него огромные: девять с лишним квинтиллионов. В конце числа ставят букву `L`.

```csharp run
long people = 8_200_000_000L;
Console.WriteLine(people);
```

```text output
8200000000
```

Почему не писать всегда `long`? Можно и так, но он занимает вдвое больше памяти. Для счётчиков и количества хватает `int`, и его ждут почти все готовые методы.

```csharp run broken
int people = 8_200_000_000;
Console.WriteLine(people);
```

```fill cs-q-176
Расстояние до соседней звезды в километрах — сорок с лишним триллионов. Какой тип взять?
---
[[long|int|bool]] distance = 40_000_000_000_000;
Console.WriteLine(distance);
> В `int` помещается только два миллиарда.
```

## Что будет, если не поместилось

В этом примере проверка переполнения выключена. Если результат сложения выйдет за границу `int`, вычисление продолжится. Когда к наибольшему значению прибавляют единицу, получается наименьшее. Это **переполнение**.

```csharp run
int counter = int.MaxValue;
counter++;
Console.WriteLine(counter);
```

```text output
-2147483648
```

Прибавили один, а получили самое маленькое число. Программа не упала и не пожаловалась, поэтому такие ошибки ищут долго.

```quiz cs-q-177
Счётчик показов ролика стал отрицательным. Что случилось?
- [ ] Ролик удалили
- [ ] Кто-то поставил минус
- [x] Число превысило границу `int`
> Так однажды вышло у большого видеосайта: счётчик пришлось перевести на `long`.
```

Если переполнение опасно, попроси C# следить за ним словом `checked`. Тогда программа остановится, а не соврёт.

```csharp run crash
int counter = int.MaxValue;
counter = checked(counter + 1);
Console.WriteLine(counter);
```

```predict cs-q-178
Что выведет программа?
---
long big = int.MaxValue;
big++;
Console.WriteLine(big > 0);
= True
> У `long` места ещё много, поэтому число просто выросло и осталось положительным.
```

## Дробные числа: double

Дробную часть отделяют точкой, а не запятой. Запятая в C# разделяет вещи в списке.

```csharp run
double water = 2.5;
double half = water / 2;
Console.WriteLine(half);
```

```text output
1.25
```

```csharp run broken
double water = 2,5;
Console.WriteLine(water);
```

Поменяй запятую на точку и запусти. С русской клавиатуры эта ошибка случается у всех.

Дробные числа компьютер хранит в двоичном виде, и многие из них получаются чуть-чуть неточными.

```csharp run
Console.WriteLine(0.1 + 0.2);
Console.WriteLine(0.1 + 0.2 == 0.3);
```

```text output
0.30000000000000004
False
```

Это не поломка: одну десятую в двоичном виде нельзя записать точно, как одну треть в десятичном. Для температуры разница незаметна, для денег — уже нет.

```quiz cs-q-179
Можно ли проверять дробные числа на точное равенство?
- [x] Нет, лучше смотреть, что разница очень маленькая
- [ ] Да, компьютер не ошибается
- [ ] Да, если числа меньше единицы
> Вместо `a == b` пишут `Math.Abs(a - b) < 0.0001`: «почти одинаковые».
```

```predict cs-q-180
Что выведет программа?
---
double full = 10;
Console.WriteLine(full / 4);
= 2.5
> `full` дробная, хотя записана без точки. Поэтому деление тоже дробное.
```

## Деньги: decimal

Для денег в C# есть отдельный тип **decimal**. Он точно хранит десятичные дроби вроде `0.1m`. Но при делении рубля на троих всё равно придётся решить, кому достанется лишняя копейка. После числа ставят букву `m`.

```csharp run
decimal coffee = 0.1m;
decimal milk = 0.2m;
Console.WriteLine(coffee + milk);
Console.WriteLine(coffee + milk == 0.3m);
```

```text output
0.3
True
```

Без буквы C# подумает, что это `double`, и не пустит его в `decimal`.

```csharp run broken
decimal price = 19.99;
Console.WriteLine(price);
```

```pairs
Соедини величину с типом.
цена билета = decimal
скорость ветра = double
число билетов = int
секунды с начала эпохи = long
> `double` быстрее, `decimal` точнее для денег. Поэтому нужны оба.
```

```fill cs-q-181
Касса считает сдачу. Какую букву поставить?
---
decimal change = 100m - 45.50[[m|d|L]];
Console.WriteLine(change);
> `m` делает число типом `decimal`. `d` означало бы `double`, `L` — `long`.
```

```bug
Какая строка не соберётся?
---
double speed = 12.5;
decimal ticket = 3.20; <-
int people = 2;
> `3.20` без буквы — это `double`. Нужно `3.20m`.
```

## Да или нет: bool

В `bool` помещаются ровно два значения: `true` и `false`. Пишут их маленькими буквами и без кавычек.

```csharp run
bool gateOpen = false;
Console.WriteLine(gateOpen);
gateOpen = true;
Console.WriteLine(gateOpen);
```

```text output
False
True
```

На экране слово с большой буквы, в коде — с маленькой. К этому быстро привыкают.

Чаще всего `bool` не пишут руками, а получают из сравнения. Сравнения подробно разберём через урок, а пока посмотри.

```csharp run
int charge = 15;
bool low = charge < 20;
Console.WriteLine(low);
```

```text output
True
```

```predict cs-q-182
Что выведет программа?
---
int water = 50;
bool enough = water > 80;
Console.WriteLine(enough);
= False
> 50 не больше 80, поэтому ответ «нет».
```

Знак `!` переворачивает ответ: было «да», стало «нет».

```csharp run
bool raining = false;
Console.WriteLine(!raining);
```

```text output
True
```

```quiz cs-q-183
Как назвать переменную с ответом, включён ли свет?
- [ ] `lightYesOrNo`
- [x] `isLightOn`
- [ ] `light`
> Имя `isLightOn` читается как вопрос. Приставки `is`, `has`, `can` сразу говорят: внутри да или нет.
```

```quiz cs-q-184
Чем `true` отличается от `"true"`?
- [x] Первое — ответ «да», второе — текст из четырёх букв
- [ ] Ничем
- [ ] Второе означает «нет»
> Кавычки всегда дают `string`, что бы внутри ни стояло.
```

## Один знак: char

Одну букву вроде `'А'` удобно хранить в **char**. Для неё нужны одинарные кавычки. Некоторые знаки, например 🚀, занимают больше одного `char`. Для них используй строку `string` в двойных кавычках.

```csharp run
char grade = 'A';
char arrow = '>';
Console.WriteLine(grade);
Console.WriteLine(arrow);
```

```text output
A
>
```

```csharp run broken
char word = 'OK';
Console.WriteLine(word);
```

Два знака в `char` не помещаются. Либо оставь один, либо замени тип на `string` и кавычки на двойные.

Текст состоит из таких знаков. Любой можно достать по номеру, и счёт идёт с нуля.

```csharp run
string code = "R2D2";
Console.WriteLine(code[0]);
Console.WriteLine(code[1]);
```

```text output
R
2
```

```predict cs-q-185
Что выведет программа?
---
string word = "HORIZON";
Console.WriteLine(word[2]);
Console.WriteLine(word.Length);
= R
= 7
> Номера идут с нуля: 0 — `H`, 1 — `O`, 2 — `R`. А длина считает знаки как обычно: их семь.
```

```pairs
Соедини запись с типом.
'7' = char
"7" = string
7 = int
7.0 = double
7m = decimal
> Семёрка одна, а типов пять. Решают кавычки, точка и буква.
```

## Число 80 и текст "80"

`80` — число. `"80"` — две цифры, записанные как текст. Если один из соседей знака `+` здесь текстовый, C# соединяет значения в строку.

```csharp run
Console.WriteLine(80 + 5);
Console.WriteLine("80" + 5);
```

```text output
85
805
```

Во второй строке слева стоит текст, поэтому `+` не складывает, а приклеивает пятёрку справа.

```quiz cs-q-003
Какой тип выбрать для телефонного номера станции `0072`?
- [ ] `int`: там же цифры
- [x] `string`
- [ ] `double`
> `int` превратит номер в 72 и потеряет нули. Если с цифрами не нужно считать, это текст.
```

```predict cs-q-014
Что выведет программа?
---
string deck = "4";
int room = 2;
Console.WriteLine(deck + room);
= 42
> Слева стоит текст, поэтому `+` приклеивает двойку, а не прибавляет её.
```

## Из текста в число

Пользователь печатает на клавиатуре текст, даже если это цифры. Чтобы посчитать, текст превращают в число: `int.Parse`.

```csharp run
string input = "80";
int number = int.Parse(input);
Console.WriteLine(number + 5);
```

```text output
85
```

Теперь это настоящее число, и плюс складывает. Для дробных есть `double.Parse`, для денег `decimal.Parse`.

А если в тексте не число? Программа остановится с ошибкой во время работы.

```csharp run crash
int number = int.Parse("eighty");
Console.WriteLine(number);
```

```quiz cs-q-186
Почему эту ошибку не нашёл компилятор?
- [ ] Он её нашёл, но промолчал
- [ ] Потому что `eighty` пишется без кавычек
- [x] Вызов с текстом допустим, а сам метод проверяет цифры при запуске
> Компилятор проверяет типы, а не содержимое.
```

Безопаснее спросить: «получится?». Метод `int.TryParse` отвечает `true` или `false` и не роняет программу.

```csharp run
bool ok = int.TryParse("80", out int number);
Console.WriteLine(ok);
Console.WriteLine(number);

bool bad = int.TryParse("eighty", out int nothing);
Console.WriteLine(bad);
Console.WriteLine(nothing);
```

```text output
True
80
False
0
```

Слово `out` значит: «положи результат вот сюда». Если не вышло, там окажется ноль.

```predict cs-q-187
Что выведет программа?
---
bool ok = int.TryParse("12a", out int value);
Console.WriteLine(ok);
Console.WriteLine(value);
= False
= 0
> Из-за буквы это не число: ответ «нет», а в `value` ноль.
```

```fill cs-q-188
Датчик прислал `"42"`. Что вставить, чтобы получить 43?
---
int level = [[int.Parse("42")|"42"|int("42")]];
Console.WriteLine(level + 1);
> `"42"` в `int` не поместится, а записи `int("42")` в C# нет: так пишут в Python.
```

## Из числа в текст и между числами

Обратно просто: у любого значения есть метод `ToString`. А при склейке с текстом C# вызывает его сам.

```csharp run
int room = 7;
string door = room.ToString();
Console.WriteLine(door + door);
Console.WriteLine(room + room);
```

```text output
77
14
```

Из `int` в `double` число переходит само: ничего не теряется. Обратно C# не пустит, ведь дробную часть придётся выбросить.

```csharp run broken
double water = 9.8;
int liters = water;
Console.WriteLine(liters);
```

Чтобы отбросить дробную часть, укажи нужный целочисленный тип в скобках. Это **приведение типа**.

```csharp run
double water = 9.8;
int liters = (int)water;
Console.WriteLine(liters);
```

```text output
9
```

Обрати внимание: 9.8 превратилось в 9, а не в 10. Приведение отбрасывает хвост, а не округляет.

```csharp run
Console.WriteLine((int)9.8);
Console.WriteLine(Math.Round(9.8));
Console.WriteLine(Math.Round(9.123, 1));
```

```text output
9
10
9.1
```

```predict cs-q-189
Что выведет программа?
---
double part = 3.99;
Console.WriteLine((int)part);
= 3
> Дробь отброшена, даже если до четырёх чуть-чуть.
```

```pairs
Соедини превращение с тем, как его пишут.
"15" в число = int.Parse("15")
15 в текст = 15.ToString()
1.5 в целое = (int)1.5
15 в дробное = само, без записи
> Само происходит только то, что ничего не теряет.
```

```quiz cs-q-190
Какое превращение C# сделает без просьбы?
- [ ] `string` в `int`
- [x] `int` в `double`
- [ ] `double` в `int`
> Целое в дробном помещается полностью. В остальных случаях можно что-то потерять или ошибиться.
```

```bug
Средняя температура должна быть 21.5, а программа печатает 21. Где потерялась половина?
---
double morning = 20.0;
double evening = 23.0;
int average = (int)((morning + evening) / 2); <-
Console.WriteLine(average);
> Среднее положили в `int`. Нужен `double` и никакого приведения.
```

## Сломай и почини

```csharp run broken
bool online = "true";
Console.WriteLine(online);
```

Кавычки сделали из ответа «да» обычный текст, а в `bool` текст не помещается. Как это исправить?

```work
Почтовый индекс хранит каждый знак
Форма доставки получила индекс `"012345"`. После преобразования в `int` получится `12345`. Обратное преобразование в текст даст `"12345"`. Сколько нулей было слева, по числу уже не узнать. Поэтому индекс сохраняют как `string` и отдельно проверяют, подходит ли он для выбранной страны.
```

## Пусто: null

Бывает, что значения просто нет: робот ещё не вышел на связь, имя не указали. Для этого есть слово **null**, «ничего».

```csharp run
string? pilot = null;
Console.WriteLine(pilot == null);
pilot = "Mira";
Console.WriteLine(pilot == null);
```

```text output
True
False
```

Вопросительный знак после типа предупреждает: тут может быть пусто. Без него C# считает, что значение есть всегда.

Пусто и ноль — разные вещи. Ноль градусов — это температура. А `null` значит, что её никто не измерил.

```csharp run
int? temperature = null;
Console.WriteLine(temperature == null);
temperature = 0;
Console.WriteLine(temperature == null);
```

```text output
True
False
```

```quiz cs-q-191
Датчик сломался и ничего не прислал. Что записать в журнал?
- [ ] `0`
- [ ] `-1`
- [x] `null`
> Ноль и минус один выглядят как настоящие показания. Завтра их кто-нибудь посчитает в среднем.
```

Знак `??` даёт запасное значение: «если пусто, возьми это».

```csharp run
string? name = null;
Console.WriteLine(name ?? "unknown");
```

```text output
unknown
```

```predict cs-q-192
Что выведет программа?
---
int? bonus = null;
Console.WriteLine((bonus ?? 5) + 1);
= 6
> В `bonus` пусто, поэтому взяли пятёрку и прибавили один.
```

Подробно о `null` расскажут уроки уровня «Уверенный код». Пока достаточно узнавать его в лицо.

## Узнай тип

Любое значение можно спросить, какого оно типа. Удобно, когда запись непонятна.

```csharp run
Console.WriteLine((5).GetType());
Console.WriteLine((5.0).GetType());
Console.WriteLine("5".GetType());
Console.WriteLine(true.GetType());
```

```text output
System.Int32
System.Double
System.String
System.Boolean
```

`System.Int32` — полное имя `int`. Число 32 говорит, сколько двоичных цифр он занимает. Отсюда и граница в два миллиарда.

```pairs
Соедини короткое имя с полным.
int = Int32
long = Int64
double = Double
bool = Boolean
string = String
> Это одно и то же. В коде пишут короткие имена.
```

```quiz cs-q-193
Какой тип у выражения `7 / 2.0`?
- [x] `double`
- [ ] `int`
- [ ] `string`
> Одно из чисел дробное, поэтому и результат дробный.
```

```predict cs-q-194
Что выведет программа?
---
var level = 3.0;
Console.WriteLine(level.GetType());
= System.Double
> Точка сделала число дробным, и `var` вывел `double`.
```

## Собираем паспорт робота

Все типы вместе. Прочитай и угадай тип каждой переменной раньше, чем посмотришь на слово слева.

```csharp run
string name = "Bolt";
char model = 'B';
int trips = 14;
double weight = 32.5;
decimal repair = 120.50m;
bool ready = true;

Console.WriteLine(name + " (" + model + ")");
Console.WriteLine("Trips: " + trips);
Console.WriteLine("Weight: " + weight);
Console.WriteLine("Repair: " + repair);
Console.WriteLine("Ready: " + ready);
```

```text output
Bolt (B)
Trips: 14
Weight: 32.5
Repair: 120.50
Ready: True
```

```fill cs-q-195
У робота появился серийный номер `00417`. Какой тип выбрать?
---
[[string|int|double]] serial = "00417";
Console.WriteLine(serial);
> Число потеряло бы нули впереди. Складывать номера никто не будет, значит, это текст.
```

```bug
Карточка не собирается. Где ошибка?
---
string name = "Bolt";
char model = "B"; <-
bool ready = true;
> Для `char` нужны одинарные кавычки: `'B'`. Двойные всегда дают `string`.
```

```predict cs-q-196
Что выведет программа?
---
string trips = "14";
Console.WriteLine(trips + 1);
Console.WriteLine(int.Parse(trips) + 1);
= 141
= 15
> Сначала склейка текста с числом, потом настоящее сложение.
```

```quiz cs-q-197
Программа считает зарплату. Какой набор типов верный?
- [ ] Всё `double`, даже имя
- [x] Часы `double`, ставка `decimal`, имя `string`
- [ ] Часы `string`, ставка `int`, имя `char`
> Часы бывают дробными, деньги точными, имя — текст. Выбор типа — это уже половина решения.
```

## Что запомнить

- Тип выбирают по смыслу: будешь считать, читать или отвечать «да/нет»?
- `int` для целых, `long` для огромных, `double` для измерений, `decimal` с буквой `m` для денег.
- Кавычки всегда означают `string`, даже вокруг числа. Один знак в одинарных кавычках — `char`.
- `int.Parse` делает из текста число и падает на ерунде, `int.TryParse` отвечает, вышло ли.
- `(int)9.8` отбрасывает дробь, `Math.Round` округляет.
- `null` значит «значения нет», и это не ноль.
- На своём компьютере с русскими настройками ты увидишь `2,5` с запятой: вывод дробей зависит от языка системы. Здесь всегда точка.
