# Словарь Dictionary

Подпиши каждую деталь на складе, чтобы находить её количество по названию, а не перебирать ящики по порядку.

Словарь быстро находит значение по ключу, например цену товара по его коду.

## Архив Горизонта

Для Дельты нужны запасные части, а на складе депо сорок ящиков без подписей. Чтобы найти шестерёнки, Рен открывает все подряд. Иона предлагает подписать каждый.

## Поиск по двум массивам

Сначала посмотрим, как легко запутать детали и их количества, если хранить их отдельно:

```csharp run
string[] names = { "bolt", "gear", "wire" };
int[] counts = { 40, 12, 7 };

for (int i = 0; i < names.Length; i++)
{
    if (names[i] == "gear")
    {
        Console.WriteLine(counts[i]);
    }
}
```

```text output
12
```

Чтобы найти `gear`, приходится искать его позицию в одном массиве, а затем брать значение на той же позиции в другом.

## Соедини название с количеством

Словарь хранит пары «ключ–значение». Здесь ключ — название детали, а значение — её количество:

```csharp run
using System.Collections.Generic;

Dictionary<string, int> stock = new Dictionary<string, int>
{
    ["bolt"] = 40,
    ["gear"] = 12
};

stock["gear"] -= 2;
stock["wire"] = 7;

Console.WriteLine(stock["gear"]);
Console.WriteLine(stock.Count);
```

```text output
10
3
```

Ключи уникальны: запись по новому ключу добавляет пару, а запись по уже известному заменяет значение.

```quiz cs-q-113
В словаре есть одна пара: `"bolt"` → 40. Что останется после `stock["bolt"] = 5;`?
- [ ] Две пары с ключом `bolt`
- [x] Одна пара со значением 5
- [ ] Одна пара со значением 45
> У ключа может быть только одно текущее значение.
```

Если читать отсутствующий ключ напрямую, программа упадёт. Сначала спроси словарь методом `ContainsKey`:

```csharp run crash
using System.Collections.Generic;

Dictionary<string, int> stock = new Dictionary<string, int> { ["bolt"] = 40 };

Console.WriteLine(stock["nut"]);
```

Чтобы перебрать все найденные сигналы, используй `counts.Keys`:

```csharp run
using System.Collections.Generic;

Dictionary<string, int> counts = new Dictionary<string, int>
{
    ["PING"] = 2,
    ["SOS"] = 3
};

foreach (string signal in counts.Keys)
{
    Console.WriteLine($"{signal}: {counts[signal]}");
}
```

```text output
PING: 2
SOS: 3
```

Цикл получает каждый ключ, а по нему программа читает и печатает число повторений.

```compare csharp
var stock = new Dictionary<string, int> { ["cell"] = 3 };
int count = stock["cell"];
=== python
stock = {"cell": 3}
count = stock["cell"]
> В C# типы ключа и значения указаны отдельно. Квадратные скобки читают значение по существующему ключу.
=== javascript
const stock = new Map([["cell", 3]]);
const count = stock.get("cell");
> В C# типы ключа и значения указаны отдельно. Квадратные скобки читают значение по существующему ключу.
=== typescript
const stock = new Map<string, number>([["cell", 3]]);
const count = stock.get("cell");
> В C# типы ключа и значения указаны отдельно. Квадратные скобки читают значение по существующему ключу.
=== java
var stock = java.util.Map.of("cell", 3);
int count = stock.get("cell");
> В C# типы ключа и значения указаны отдельно. Квадратные скобки читают значение по существующему ключу.
=== cpp
std::map<std::string, int> stock{{"cell", 3}};
int count = stock.at("cell");
> В C# типы ключа и значения указаны отдельно. Квадратные скобки читают значение по существующему ключу.
=== c
const char *keys[] = {"cell"};
int values[] = {3};
int count = 0;
for (int i = 0; i < 1; i++) {
    if (strcmp(keys[i], "cell") == 0) count = values[i];
}
> В C здесь перебираются ключи. В C# поиск по ключу выполняет словарь.
=== php
$stock = ["cell" => 3];
$count = $stock["cell"];
> В C# типы ключа и значения указаны отдельно. Квадратные скобки читают значение по существующему ключу.
=== go
stock := map[string]int{"cell": 3}
count := stock["cell"]
> В C# типы ключа и значения указаны отдельно. Квадратные скобки читают значение по существующему ключу.
=== kotlin
val stock = mapOf("cell" to 3)
val count = stock.getValue("cell")
> В C# типы ключа и значения указаны отдельно. Квадратные скобки читают значение по существующему ключу.
=== swift
let stock = ["cell": 3]
let count = stock["cell"] ?? 0
> В C# типы ключа и значения указаны отдельно. Квадратные скобки читают значение по существующему ключу.
=== rust
let stock = std::collections::HashMap::from([("cell", 3)]);
let count = stock["cell"];
> В C# типы ключа и значения указаны отдельно. Квадратные скобки читают значение по существующему ключу.
```

```work
Нулевой остаток и неизвестный товар
На складе закончились болты, а гайки ещё не внесли в каталог. В обоих случаях в переменной `count` после вызова `TryGetValue` может оказаться ноль. Различить ситуации помогает ответ самого метода. При `true` запись найдена и можно показать остаток. При `false` нужно проверить название товара.
--- csharp
var stock = new Dictionary<string, int> { ["болт"] = 0 };
bool found = stock.TryGetValue("гайка", out int count);
```

## Как устроена пара

У каждой записи словаря две стороны: **ключ**, по которому ищут, и **значение**, которое нашли. В угловых скобках сначала пишут тип ключа, потом тип значения.

```walk
Dictionary<string, int> stock = new()
{
    ["bolt"] = 40,
    ["gear"] = 12,
};
int gears = stock["gear"];
---
Ключ — текст, значение — целое число
> 1
Две пары: слева ключ, справа значение
> 3-4
Спросили по ключу и получили значение: 12
> 6
```

```pairs
Соедини вопрос с типом словаря.
Сколько лет Мире? = имя и число
Какой цвет у провода номер 7? = число и текст
Открыта ли дверь B2? = текст и bool
> Ключ — то, что ты знаешь. Значение — то, что хочешь узнать.
```

```predict cs-q-405
Что выведет программа?
---
using System.Collections.Generic;

Dictionary<string, int> age = new() { ["Mira"] = 27, ["Ren"] = 41 };
age["Mira"]++;
Console.WriteLine(age["Mira"]);
Console.WriteLine(age.Count);
= 28
= 2
> Значение по ключу — обычная переменная, его можно увеличить. Пар как было две, так и осталось.
```

Номеров у словаря нет: `stock[0]` значит «найди ключ 0», а не «дай первую пару».

```csharp run broken
using System.Collections.Generic;

Dictionary<string, int> stock = new() { ["bolt"] = 40 };
Console.WriteLine(stock[0]);
```

```quiz cs-q-406
Что хорошо подойдёт на роль ключа для жителей города?
- [ ] Имя
- [ ] Возраст
- [x] Номер пропуска
> Ключ должен быть **уникальным**. Тёзки и ровесники в городе есть, а одинаковых пропусков нет.
```

Регистр важен и для ключей: `"Bolt"` и `"bolt"` — разные записи.

```predict cs-q-407
Что выведет программа?
---
using System.Collections.Generic;

Dictionary<string, int> d = new();
d["a"] = 1;
d["A"] = 2;
d["a"] = 3;
Console.WriteLine(d.Count);
Console.WriteLine(d["a"]);
= 2
= 3
> Ключей два. Значение у `"a"` переписали тройкой.
```

## Добавить, заменить, убрать

Квадратные скобки добавляют пару или заменяют значение, не спрашивая. Метод `Add` строже: если ключ занят, он уронит программу.

```csharp run crash
using System.Collections.Generic;

Dictionary<string, int> stock = new();
stock.Add("bolt", 40);
stock.Add("bolt", 15);
Console.WriteLine(stock["bolt"]);
```

```quiz cs-q-408
Когда строгость `Add` полезна?
- [ ] Когда нужно быстро
- [x] Когда второй такой ключ означает ошибку: два робота с одним номером
- [ ] Никогда
> `stock["bolt"] = 15` молча затёр бы старые данные.
```

Убирает пару метод `Remove`. Как и у списка, он отвечает, нашлось ли.

```csharp run
using System.Collections.Generic;

Dictionary<string, int> stock = new() { ["bolt"] = 40, ["gear"] = 12 };
Console.WriteLine(stock.Remove("gear"));
Console.WriteLine(stock.Remove("nut"));
Console.WriteLine(stock.Count);
```

```text output
True
False
1
```

```predict cs-q-409
Что выведет программа?
---
using System.Collections.Generic;

Dictionary<string, string> doors = new() { ["B1"] = "open" };
doors["B2"] = "open";
doors["B1"] = "closed";
doors.Remove("B2");
Console.WriteLine($"{doors.Count} {doors["B1"]}");
= 1 closed
> Дверь B2 пришла и ушла, у B1 новое состояние.
```

```order
Собери склад: пустой словарь, привезли 5 гаек, привезли ещё 3, показать.
1. Dictionary<string, int> stock = new();
2. stock["nut"] = 5;
3. stock["nut"] += 3;
4. Console.WriteLine(stock["nut"]);
> `+=` читает старое значение, поэтому сперва оно должно появиться.
```

## Ключа может не быть

Чтение по неизвестному ключу — ошибка `KeyNotFoundException`. Самый удобный способ спросить безопасно — `TryGetValue`.

```csharp run
using System.Collections.Generic;

Dictionary<string, int> stock = new() { ["bolt"] = 40 };

if (stock.TryGetValue("bolt", out int bolts))
    Console.WriteLine($"bolts: {bolts}");

if (!stock.TryGetValue("nut", out int nuts))
    Console.WriteLine($"no nuts, got {nuts}");
```

```text output
bolts: 40
no nuts, got 0
```

Знакомая форма: так же устроен `int.TryParse`. Возвращает «да» или «нет», а значение кладёт в `out`.

```pairs
Соедини способ с поведением, если ключа нет.
d[key] = программа упадёт
d.TryGetValue(key, out x) = вернёт false
d.GetValueOrDefault(key) = вернёт ноль или пусто
d.ContainsKey(key) = ответит, что ключа нет
> Выбирай по тому, что значит «нет ключа»: ошибка это или обычное дело.
```

```predict cs-q-410
Что выведет программа?
---
using System.Collections.Generic;

Dictionary<string, int> stock = new() { ["bolt"] = 40 };
Console.WriteLine(stock.GetValueOrDefault("nut"));
Console.WriteLine(stock.GetValueOrDefault("nut", -1));
Console.WriteLine(stock.Count);
= 0
= -1
= 1
> Без запасного значения вернётся ноль. И от вопроса пара в словаре не появилась.
```

```bug
Программа падает, когда детали нет на складе. Где опасная строка?
---
string part = "nut";
int count = stock[part]; <-
if (count > 0) Console.WriteLine("ok");
> Проверять поздно: чтение уже уронило программу. Нужно `stock.TryGetValue(part, out int count)`.
```

```quiz cs-q-411
Почему проверка `if (stock["nut"] > 0)` не заменяет `ContainsKey`?
- [ ] Заменяет
- [x] Сначала выполнится чтение, а оно упадёт
- [ ] Потому что нужно `>= 0`
> Проверка должна стоять **до** опасного действия.
```

## Посчитать повторы

Самая знаменитая работа словаря — счётчик. Ключ — то, что считаем, значение — сколько раз встретилось.

```csharp run
using System.Collections.Generic;

string[] signals = { "PING", "SOS", "PING", "PING", "SOS" };
Dictionary<string, int> counts = new();

foreach (string signal in signals)
{
    if (counts.ContainsKey(signal)) counts[signal]++;
    else counts[signal] = 1;
}

Console.WriteLine(counts["PING"]);
Console.WriteLine(counts["SOS"]);
```

```text output
3
2
```

```walk
foreach (string signal in signals)
{
    if (counts.ContainsKey(signal)) counts[signal]++;
    else counts[signal] = 1;
}
---
PING: видим впервые, записали 1
> 4
SOS: тоже впервые
> 4
PING: уже есть, стало 2
> 3
PING: стало 3
> 3
SOS: стало 2
> 3
```

Две ветки можно сжать в одну строку: взять старое число или ноль и прибавить один.

```csharp run
using System.Collections.Generic;

Dictionary<char, int> letters = new();
foreach (char c in "banana")
{
    letters[c] = letters.GetValueOrDefault(c) + 1;
}
Console.WriteLine($"a: {letters['a']}, b: {letters['b']}, n: {letters['n']}");
```

```text output
a: 3, b: 1, n: 2
```

```fill cs-q-412
Считаем посылки по районам. Что вставить?
---
Dictionary<string, int> parcels = new();
foreach (string area in new[] { "east", "west", "east" })
{
    parcels[area] = [[parcels.GetValueOrDefault(area) + 1|parcels[area] + 1|1]];
}
Console.WriteLine(parcels["east"]);
> `parcels[area]` упал бы на первой посылке: такого ключа ещё нет.
```

```bug
Счётчик всегда показывает 1. Где ошибка?
---
foreach (string s in signals)
{
    if (!counts.ContainsKey(s)) counts[s] = 0;
    counts[s] = 1; <-
}
> Число не растёт, а каждый раз становится единицей. Нужно `counts[s]++;`.
```

```quiz cs-q-413
Сколько пар будет в счётчике букв слова `banana`?
- [ ] 6
- [ ] 1
- [x] 3
> Пара заводится на каждую **разную** букву: b, a, n.
```

## Обойти словарь

`Keys` даёт ключи, `Values` — значения. А чтобы получить сразу обе стороны, пару раскладывают прямо в `foreach`.

```csharp run
using System.Collections.Generic;

Dictionary<string, int> stock = new() { ["bolt"] = 40, ["gear"] = 12, ["wire"] = 7 };

foreach (var (part, count) in stock)
{
    Console.WriteLine($"{part}: {count}");
}

int total = 0;
foreach (int count in stock.Values) total += count;
Console.WriteLine($"total {total}");
```

```text output
bolt: 40
gear: 12
wire: 7
total 59
```

В старом коде пишут длиннее: `foreach (KeyValuePair<string, int> pair in stock)`, а внутри `pair.Key` и `pair.Value`. Это то же самое.

```predict cs-q-414
Что выведет программа?
---
using System.Collections.Generic;

Dictionary<string, int> score = new() { ["Ren"] = 5, ["Kai"] = 9, ["Sam"] = 7 };
string best = "";
int max = -1;
foreach (var (name, points) in score)
{
    if (points > max)
    {
        max = points;
        best = name;
    }
}
Console.WriteLine(best);
= Kai
> Тот же поиск максимума, только вместе со значением запоминаем ключ.
```

На порядок пар полагаться нельзя: словарь его не обещает. Нужен порядок — возьми ключи и отсортируй.

```csharp run
using System.Collections.Generic;

Dictionary<string, int> stock = new() { ["wire"] = 7, ["bolt"] = 40, ["gear"] = 12 };
List<string> parts = new(stock.Keys);
parts.Sort();
foreach (string part in parts)
{
    Console.WriteLine($"{part,-6}{stock[part],4}");
}
```

```text output
bolt    40
gear    12
wire     7
```

```quiz cs-q-415
Можно ли убирать пары из словаря внутри `foreach` по нему?
- [x] Лучше собрать ключи в список и убрать после обхода
- [ ] Да, это всегда безопасно
- [ ] Да, если убирать по одной
> Правило то же, что у списка: не меняй то, что обходишь.
```

## Почему это быстро

Чтобы найти деталь в списке, нужно смотреть подряд. Словарь превращает ключ в номер полки, **хеш**, и идёт прямо туда.

```csharp run
using System.Collections.Generic;

string[] names = new string[1000];
for (int i = 0; i < names.Length; i++) names[i] = $"part{i}";

int looked = 0;
foreach (string name in names)
{
    looked++;
    if (name == "part999") break;
}
Console.WriteLine($"array: {looked} checks");

Dictionary<string, int> index = new();
for (int i = 0; i < names.Length; i++) index[names[i]] = i;
Console.WriteLine($"dictionary: found at {index["part999"]}");
```

```text output
array: 1000 checks
dictionary: found at 999
```

В массиве — тысяча проверок, в словаре — одно обращение. На миллионе записей разница та же: миллион против одного.

```quiz cs-q-416
За что словарь платит скоростью?
- [ ] Ни за что
- [x] За место в памяти и за отсутствие порядка
- [ ] За точность
> Поэтому маленькую таблицу из трёх строк можно держать и в массиве.
```

```pairs
Соедини задачу с коллекцией.
найти по имени = Dictionary
хранить по порядку = List
размер известен и не меняется = массив
знать только, есть ли = HashSet
> `HashSet` — словарь без значений: одни ключи. С ним познакомишься на следующем уровне.
```

## Значение может быть сложнее

Значением может быть что угодно, даже список. Так собирают **группы**: ключ — район, значение — роботы в нём.

```csharp run
using System.Collections.Generic;

string[] lines = { "east:A7", "west:B2", "east:C3" };
Dictionary<string, List<string>> byArea = new();

foreach (string line in lines)
{
    string[] parts = line.Split(":");
    if (!byArea.ContainsKey(parts[0])) byArea[parts[0]] = new List<string>();
    byArea[parts[0]].Add(parts[1]);
}

foreach (var (area, robots) in byArea)
{
    Console.WriteLine($"{area}: {string.Join(", ", robots)}");
}
```

```text output
east: A7, C3
west: B2
```

Самая важная строка — со словом `new`: для нового района сначала нужен пустой список, и только потом в него добавляют.

```order
Собери добавление робота в группу по порядку.
1. проверить, есть ли район в словаре
2. если нет, положить туда пустой список
3. взять список района
4. добавить в него робота
> Пропустишь второй пункт, и первая же посылка уронит программу.
```

```quiz cs-q-417
Какой тип подойдёт для расписания: день недели и дела на этот день?
- [x] `Dictionary<string, List<string>>`
- [ ] `Dictionary<string, string>`
- [ ] `List<Dictionary<int, int>>`
> На один день приходится несколько дел, поэтому значение — список.
```

## Склад Горизонта

Сорок ящиков теперь подписаны. Программа принимает поставки и заказы одной строкой каждый.

```csharp run
using System.Collections.Generic;

Dictionary<string, int> stock = new() { ["bolt"] = 40, ["gear"] = 12 };
string[] log = { "+wire 7", "-gear 5", "-bolt 50", "-nut 1", "+gear 3" };

foreach (string entry in log)
{
    string[] parts = entry[1..].Split(" ");
    string part = parts[0];
    int amount = int.Parse(parts[1]);

    if (entry[0] == '+')
    {
        stock[part] = stock.GetValueOrDefault(part) + amount;
    }
    else if (!stock.TryGetValue(part, out int have))
    {
        Console.WriteLine($"{part}: never heard of it");
    }
    else if (have < amount)
    {
        Console.WriteLine($"{part}: need {amount}, have {have}");
    }
    else
    {
        stock[part] = have - amount;
    }
}

foreach (var (part, count) in stock) Console.WriteLine($"{part} = {count}");
```

```text output
bolt: need 50, have 40
nut: never heard of it
bolt = 40
gear = 10
wire = 7
```

```quiz cs-q-418
Почему «нет такой детали» и «не хватает» — два разных ответа?
- [ ] Так короче
- [ ] Словарь не различает их сам
- [x] Первое похоже на опечатку, второе решается поставкой
> Хорошая программа называет причину, а не просто отказывает.
```

```predict cs-q-419
В журнал добавили строку `"+nut 2"` в начало. Что ответит склад на `"-nut 1"`?
---
using System.Collections.Generic;

Dictionary<string, int> stock = new();
stock["nut"] = stock.GetValueOrDefault("nut") + 2;
if (stock.TryGetValue("nut", out int have) && have >= 1) stock["nut"] = have - 1;
Console.WriteLine(stock["nut"]);
= 1
> Гайки появились, поэтому заказ выполнен и осталась одна.
```

## Что запомнить

- `Dictionary<ключ, значение>` находит значение по ключу сразу, без перебора.
- `d[key] = x` добавляет пару или заменяет значение, `Add` падает на занятом ключе.
- Чтение отсутствующего ключа — ошибка. Спрашивай через `TryGetValue` или `GetValueOrDefault`.
- Счётчик повторов: `counts[x] = counts.GetValueOrDefault(x) + 1`.
- `foreach (var (key, value) in d)` обходит пары, но порядок не обещан.
- Значением может быть список: так собирают группы.
