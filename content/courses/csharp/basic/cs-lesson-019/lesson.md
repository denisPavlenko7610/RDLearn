# LINQ: Where и Select

Собери сводку по роботам короче: выбери подходящие заряды, преобразуй значения и отсортируй результат.

LINQ помогает выбрать и отсортировать нужные записи, например показать незавершённые заказы по дате.

## Архив Горизонта

Иона каждое утро собирает сводку по рейсам, и каждый вопрос — новый цикл на десять строк. До рассвета нужны ответы сразу на все.

## Сначала знакомый цикл

Оставим в отдельном списке только роботов с зарядом не меньше 50 и посчитаем их:

```csharp run
using System.Collections.Generic;

int[] charges = { 15, 80, 5, 60 };
List<int> ready = new List<int>();

foreach (int charge in charges)
{
    if (charge >= 50)
    {
        ready.Add(charge);
    }
}

Console.WriteLine(ready.Count);
```

```text output
2
```

## Выбери и преобразуй

LINQ — набор методов C# для отбора и преобразования данных. `using System.Linq;` подключает эти методы:

```csharp run
using System.Collections.Generic;
using System.Linq;

int[] charges = { 15, 80, 5, 60 };
List<int> ready = charges.Where(charge => charge >= 50).ToList();

Console.WriteLine(charges.Count(charge => charge >= 50));
Console.WriteLine(charges.Max());

foreach (int charge in ready.OrderBy(charge => charge))
{
    Console.WriteLine(charge);
}

foreach (string label in charges.Select(charge => $"{charge}%"))
{
    Console.WriteLine(label);
}
```

```text output
2
80
60
80
15%
80%
5%
60%
```

Лямбда `charge => charge >= 50` можно прочитать так: «для каждого заряда проверь, не меньше ли он 50». `Where` выбирает, `Select` преобразует, `OrderBy` сортирует, `Max` находит наибольшее число, `Count` считает элементы, подходящие под условие, а `ToList` собирает новый список.

```quiz cs-q-119
Что станет с массивом `charges` после `charges.Where(charge => charge >= 50)`?
- [ ] В массиве останутся два числа
- [x] Ничего не изменится
- [ ] Массив опустеет
> `Where` возвращает результат отбора, а исходный массив не меняет.
```

## Как читать лямбду

**Лямбда** — маленький метод без имени. Слева от стрелки имя для одного элемента, справа — что с ним сделать.

```walk
charges.Where(c => c >= 50)
charges.Select(c => c + 10)
robots.Where(r => r.Energy < 20)
---
`c` — очередной заряд. Ответ «да» или «нет»: оставить ли его
> 1
`c` — тот же заряд. Ответ — новое число вместо старого
> 2
`r` — целый робот, поэтому после точки доступны его свойства
> 3
```

Имя слева может быть любым: `c`, `charge`, `x`. Обычно берут первую букву того, что лежит в коллекции.

```csharp run
using System.Linq;

int[] a = { 3, 8, 5 };
Console.WriteLine(string.Join(" ", a.Where(x => x > 4)));
Console.WriteLine(string.Join(" ", a.Where(IsBig)));

bool IsBig(int x) => x > 4;
```

```text output
8 5
8 5
```

Обе строки делают одно и то же. Лямбда просто избавляет от имени для метода, который нужен один раз.

```predict cs-q-483
Что выведет программа?
---
using System.Linq;

int[] a = { 1, 2, 3, 4 };
Console.WriteLine(string.Join(" ", a.Select(x => x * x)));
Console.WriteLine(string.Join(" ", a.Where(x => x % 2 == 0)));
= 1 4 9 16
= 2 4
> `Select` меняет каждый и оставляет количество. `Where` не меняет, но оставляет не всех.
```

```quiz cs-q-484
Сколько элементов вернёт `Select` для массива из семи чисел?
- [ ] Не больше семи
- [ ] Зависит от условия
- [x] Всегда семь
> `Select` преобразует каждый. Количество меняет `Where`.
```

```fill cs-q-485
Нужны имена всех роботов заглавными буквами. Что вставить?
---
string[] names = { "pip", "moss" };
Console.WriteLine(string.Join(" ", names.[[Select|Where|Count]](n => n.ToUpper())));
> `ToUpper` возвращает новый текст, а не «да» или «нет», значит, нужен `Select`.
```

## Цепочка вопросов

Каждый метод возвращает последовательность, поэтому к нему сразу можно прицепить следующий. Читай сверху вниз, как рецепт.

```csharp run
using System.Linq;

int[] charges = { 15, 80, 5, 60, 95 };

string report = string.Join(", ", charges
    .Where(c => c >= 50)
    .OrderByDescending(c => c)
    .Take(2)
    .Select(c => $"{c}%"));

Console.WriteLine(report);
```

```text output
95%, 80%
```

```walk
charges
.Where(c => c >= 50)
.OrderByDescending(c => c)
.Take(2)
.Select(c => $"{c}%")
---
15, 80, 5, 60, 95
> 1
80, 60, 95: остались большие
> 2
95, 80, 60: от большего к меньшему
> 3
95, 80: взяли двоих
> 4
95%, 80%: превратили в текст
> 5
```

```predict cs-q-486
Что выведет программа?
---
using System.Linq;

int[] a = { 5, 1, 4, 2 };
Console.WriteLine(string.Join(" ", a.OrderBy(x => x).Skip(1).Take(2)));
= 2 4
> По порядку 1, 2, 4, 5. Пропустили первого, взяли двоих.
```

Порядок шагов важен: «первые два, а потом большие» — не то же, что «большие, а потом первые два».

```predict cs-q-487
Что выведет программа?
---
using System.Linq;

int[] a = { 1, 9, 8 };
Console.WriteLine(a.Take(2).Where(x => x > 5).Count());
Console.WriteLine(a.Where(x => x > 5).Take(2).Count());
= 1
= 2
> В первой строке взяли 1 и 9, большое среди них одно. Во второй сначала отобрали 9 и 8.
```

```order
Собери запрос: три самых слабых заряда от меньшего к большему.
1. charges
2. .OrderBy(c => c)
3. .Take(3)
4. .ToList();
> Чтобы взять слабейших, сначала нужно расставить.
```

## Одно значение в ответ

Часть методов отвечает не списком, а одним числом или «да/нет». На них цепочка заканчивается.

```csharp run
using System.Linq;

int[] a = { 15, 80, 5, 60 };
Console.WriteLine(a.Sum());
Console.WriteLine(a.Average());
Console.WriteLine(a.Min());
Console.WriteLine(a.Count(x => x > 10));
Console.WriteLine(a.Any(x => x > 90));
Console.WriteLine(a.All(x => x > 0));
```

```text output
160
40
5
3
False
True
```

```pairs
Соедини вопрос с методом.
есть ли хоть один? = Any
все ли такие? = All
сколько таких? = Count
сколько всего вместе? = Sum
какой в среднем? = Average
> `Any()` без условия спрашивает, есть ли хоть что-нибудь. Это лучше, чем `Count() > 0`.
```

```predict cs-q-488
Что выведет программа?
---
using System.Linq;

int[] none = { };
Console.WriteLine(none.Any(x => x > 0));
Console.WriteLine(none.All(x => x > 0));
Console.WriteLine(none.Sum());
= False
= True
= 0
> В пустом наборе нет ни одного подходящего. Зато и нарушителя нет, поэтому `All` отвечает «да».
```

```csharp run crash
using System.Linq;

int[] none = { };
Console.WriteLine(none.Max());
```

Самого большого в пустом наборе нет, и `Max` падает. Так же ведут себя `Min` и `Average`.

```quiz cs-q-489
Как безопасно узнать максимум, если набор может быть пустым?
- [ ] Взять `Max() ?? 0`
- [x] Сначала спросить `Any()`
- [ ] Никак
> Ещё можно `DefaultIfEmpty(0).Max()`: он подставит ноль, если пусто.
```

## Взять одного

`First` возвращает первого подходящего и падает, если такого нет. `FirstOrDefault` в этом случае вернёт пустое значение.

```csharp run
using System.Linq;

string[] names = { "Pip", "Moss", "Juno" };
Console.WriteLine(names.First(n => n.Length == 4));
Console.WriteLine(names.FirstOrDefault(n => n.Length == 9) ?? "nobody");
Console.WriteLine(names.Last());
```

```text output
Moss
nobody
Juno
```

```csharp run crash
using System.Linq;

string[] names = { "Pip", "Moss" };
Console.WriteLine(names.First(n => n.StartsWith("Z")));
```

```pairs
Соедини метод с тем, что будет, если никого нет.
First = ошибка
FirstOrDefault = пустое значение
Any = false
Where = пустая последовательность
> Как и с исключениями: `First`, когда отсутствие — поломка, `FirstOrDefault`, когда обычное дело.
```

```bug
Программа падает, если робота нет. Какую строку исправить?
---
string wanted = "Rex";
string robot = names.First(n => n == wanted); <-
Console.WriteLine(robot ?? "not found");
> До `??` дело не доходит: `First` уже упал. Нужен `FirstOrDefault`.
```

## Запросы к объектам

С роботами всё то же самое, только в лямбде появляется точка.

```csharp run
using System.Collections.Generic;
using System.Linq;

List<Robot> team =
[
    new("Pip", "east", 45), new("Moss", "west", 20),
    new("Juno", "east", 90), new("Dot", "west", 75),
];

var tired = team.Where(r => r.Energy < 50).OrderBy(r => r.Energy).Select(r => r.Name);
Console.WriteLine($"tired: {string.Join(", ", tired)}");

Robot best = team.MaxBy(r => r.Energy)!;
Console.WriteLine($"best: {best.Name}");
Console.WriteLine($"average: {team.Average(r => r.Energy)}");

class Robot(string name, string zone, int energy)
{
    public string Name { get; } = name;
    public string Zone { get; } = zone;
    public int Energy { get; } = energy;
}
```

```text output
tired: Moss, Pip
best: Juno
average: 57.5
```

```quiz cs-q-490
Чем `Max(r => r.Energy)` отличается от `MaxBy(r => r.Energy)`?
- [ ] Ничем
- [ ] Второй работает только со списками
- [x] Первый вернёт число, второй — самого робота
> Нужно имя самого заряженного — бери `MaxBy`.
```

Чтобы отсортировать по двум признакам, к `OrderBy` добавляют `ThenBy`.

```csharp run
using System.Linq;

var parts = new[] { ("gear", 5), ("bolt", 9), ("wire", 5) };
foreach (var (name, count) in parts.OrderBy(p => p.Item2).ThenBy(p => p.Item1))
{
    Console.WriteLine($"{count} {name}");
}
```

```text output
5 gear
5 wire
9 bolt
```

```fill cs-q-491
Нужны имена роботов с востока. В каком порядке?
---
var names = team.[[Where(r => r.Zone == "east").Select(r => r.Name)|Select(r => r.Name).Where(r => r.Zone == "east")|Select(r => r.Zone == "east")]];
> После `Select(r => r.Name)` остались одни имена, и района у них уже нет. Сначала отбирай, потом преобразуй.
```

## Подключи инструменты

Если забыть `using System.Linq;`, компилятор не найдёт методы LINQ. Запусти пример и добавь нужную строку:

```csharp run broken
int[] charges = { 15, 80, 5, 60 };

Console.WriteLine(charges.Where(charge => charge >= 50).Count());
```

```compare csharp
int[] readings = { 2, 5, 8 };
int[] doubled = readings.Where(n => n >= 5).Select(n => n * 2).ToArray();
=== python
readings = [2, 5, 8]
doubled = [n * 2 for n in readings if n >= 5]
> В C# условие записывается в `Where`, преобразование в `Select`, а `ToArray` собирает результат.
=== javascript
const doubled = [2, 5, 8].filter(n => n >= 5).map(n => n * 2);
> В C# аналогами `filter` и `map` здесь служат `Where` и `Select`. `ToArray` собирает результат.
=== typescript
const doubled = [2, 5, 8].filter(n => n >= 5).map(n => n * 2);
> В C# тип `n` тоже выводится из исходных данных. `ToArray` запускает перечисление и собирает массив.
=== java
int[] doubled = java.util.stream.IntStream.of(2, 5, 8)
    .filter(n -> n >= 5).map(n -> n * 2).toArray();
> В C# стрелка записывается как `=>`, этапы называются `Where` и `Select`.
=== cpp
std::vector<int> readings{2, 5, 8};
auto doubled = readings
    | std::views::filter([](int n) { return n >= 5; })
    | std::views::transform([](int n) { return n * 2; });
> В C# этапы соединяются цепочкой методов, а `ToArray` собирает результат.
=== c
int readings[] = {2, 5, 8};
int doubled[3];
int count = 0;
for (int i = 0; i < 3; i++) {
    if (readings[i] >= 5) doubled[count++] = readings[i] * 2;
}
> В C позиции результата отслеживает счётчик. В C# отбор и преобразование можно записать цепочкой LINQ.
=== php
$doubled = array_map(fn($n) => $n * 2,
    array_filter([2, 5, 8], fn($n) => $n >= 5));
> В C# этапы читаются слева направо, а итоговый массив индексируется с нуля.
=== go
readings := []int{2, 5, 8}
doubled := []int{}
for _, n := range readings {
    if n >= 5 { doubled = append(doubled, n * 2) }
}
> В C# `Where` задаёт условие, `Select` вычисляет новые значения, а `ToArray` собирает их.
=== kotlin
val doubled = listOf(2, 5, 8).filter { it >= 5 }.map { it * 2 }
> В C# эти этапы называются `Where` и `Select`, а параметр лямбды указан явно.
=== swift
let doubled = [2, 5, 8].filter { $0 >= 5 }.map { $0 * 2 }
> В C# вместо `$0` здесь используется явно объявленный параметр `n`.
=== rust
let doubled: Vec<i32> = [2, 5, 8].into_iter()
    .filter(|&n| n >= 5).map(|n| n * 2).collect();
> В C# `ToArray` играет роль операции сборки, а отбор и преобразование выполняют `Where` и `Select`.
```

```work
Где выполняется фильтр
Для страницы заказов нужны только номера неоплаченных заказов. В проекте с Entity Framework Core библиотека может перевести `Where` и `Select` в запрос к базе данных. Вызов `ToList` запускает чтение результата. Если вызвать его до фильтра, приложение сначала получит все строки исходного запроса и только потом отберёт нужные в памяти.
+ фильтр в базе сокращает объём передаваемых данных
- библиотека умеет перевести в запрос только часть выражений C#
```

## Группы одной строкой

`GroupBy` раскладывает элементы по ключу. Помнишь словарь со списками? Это он же, только в одну строку.

```csharp run
using System.Linq;

string[] lines = { "east Pip", "west Moss", "east Juno" };

foreach (var group in lines.GroupBy(l => l.Split(" ")[0]))
{
    Console.WriteLine($"{group.Key}: {group.Count()}");
    foreach (string line in group) Console.WriteLine($"  {line}");
}
```

```text output
east: 2
  east Pip
  east Juno
west: 1
  west Moss
```

У группы есть `Key` — общий признак, а сама она — последовательность: её можно обойти, посчитать, отобрать.

```predict cs-q-492
Что выведет программа?
---
using System.Linq;

string text = "banana";
foreach (var g in text.GroupBy(c => c).OrderByDescending(g => g.Count()))
{
    Console.WriteLine($"{g.Key} {g.Count()}");
}
= a 3
= n 2
= b 1
> Счётчик букв: строка — тоже последовательность знаков.
```

```quiz cs-q-493
Что лежит в `group`, если сгруппировать роботов по району?
- [x] Все роботы одного района
- [ ] Название района
- [ ] Число роботов
> Название — в `group.Key`, число даёт `group.Count()`.
```

Рядом живут `Distinct` — убрать повторы — и `ToDictionary` — собрать словарь.

```csharp run
using System.Linq;

int[] a = { 3, 1, 3, 2, 1 };
Console.WriteLine(string.Join(" ", a.Distinct()));

string[] names = { "Pip", "Moss" };
var lengths = names.ToDictionary(n => n, n => n.Length);
Console.WriteLine(lengths["Moss"]);
```

```text output
3 1 2
4
```

## Когда выполняется запрос

`Where` и `Select` ничего не считают сразу. Они **запоминают** вопрос, а отвечают, когда ответ понадобился: в `foreach`, `Count`, `ToList`.

```csharp run
using System.Collections.Generic;
using System.Linq;

List<int> charges = [10, 60];
var ready = charges.Where(c => c >= 50);
var saved = charges.Where(c => c >= 50).ToList();

charges.Add(90);
Console.WriteLine(ready.Count());
Console.WriteLine(saved.Count);
```

```text output
2
1
```

Девяносто добавили позже, а `ready` его увидел: вопрос задали только сейчас. `ToList` ответил сразу и сохранил ответ.

```predict cs-q-494
Что выведет программа?
---
using System.Collections.Generic;
using System.Linq;

List<int> a = [1, 2, 3];
var big = a.Where(x => x > 1);
a.Clear();
Console.WriteLine(big.Count());
= 0
> К моменту подсчёта список уже пуст.
```

```quiz cs-q-495
Когда ставить `ToList()`?
- [ ] Никогда
- [x] Когда результат нужен несколько раз или исходные данные будут меняться
- [ ] Всегда
> Без него каждый `foreach` выполнит весь запрос заново.
```

```pairs
Соедини метод с тем, когда он работает.
Where = потом, когда спросят
ToList = сразу, вернёт список
Count = сразу, вернёт число
> Простое правило: вернул последовательность — отложил, вернул готовое — посчитал.
```

## Цикл или LINQ

LINQ не заменяет цикл, а говорит короче, **что** нужно. Иногда цикл всё же яснее.

```csharp run
using System.Linq;

int[] a = { 4, 7, 10 };

int sum = 0;
foreach (int x in a)
{
    if (x % 2 == 0) sum += x;
}
Console.WriteLine(sum);

Console.WriteLine(a.Where(x => x % 2 == 0).Sum());
```

```text output
14
14
```

```quiz cs-q-496
В каком случае лучше обычный цикл?
- [ ] Нужно найти максимум
- [x] На каждом шаге нужно менять объекты или печатать
- [ ] Нужно отобрать и посчитать
> LINQ — это вопросы к данным. Действия понятнее в `foreach`.
```

```bug
Запрос читается тяжело и считает одно и то же дважды. Какая строка лишняя?
---
var strong = team.Where(r => r.Energy > 50).ToList();
Console.WriteLine(strong.Count);
Console.WriteLine(team.Where(r => r.Energy > 50).Average(r => r.Energy)); <-
> Отобранные уже лежат в `strong`: `strong.Average(r => r.Energy)`.
```

## Утренняя сводка Ионы

Пять вопросов — пять строк вместо пяти циклов.

```csharp run
using System.Collections.Generic;
using System.Linq;

List<Robot> team =
[
    new("Pip", "east", 45), new("Moss", "west", 20), new("Juno", "east", 90),
    new("Dot", "west", 75), new("Fern", "north", 8),
];

Console.WriteLine($"Robots: {team.Count}, average {team.Average(r => r.Energy):F1}%");
Console.WriteLine($"All above 5%: {team.All(r => r.Energy > 5)}");
Console.WriteLine($"Charge first: {string.Join(", ", team.OrderBy(r => r.Energy).Take(2).Select(r => r.Name))}");

foreach (var zone in team.GroupBy(r => r.Zone).OrderBy(g => g.Key))
{
    Console.WriteLine($"{zone.Key,-6} {zone.Count()} robots, best {zone.MaxBy(r => r.Energy)!.Name}");
}

class Robot(string name, string zone, int energy)
{
    public string Name { get; } = name;
    public string Zone { get; } = zone;
    public int Energy { get; } = energy;
}
```

```text output
Robots: 5, average 47.6%
All above 5%: True
Charge first: Fern, Moss
east   2 robots, best Juno
north  1 robots, best Fern
west   2 robots, best Dot
```

```quiz cs-q-497
Иона хочет видеть только районы, где больше одного робота. Куда добавить `Where`?
- [ ] Внутрь `Console.WriteLine`
- [x] После `GroupBy`: `.Where(g => g.Count() > 1)`
- [ ] До `GroupBy`: `.Where(r => r.Zone > 1)`
> Условие про группы ставят, когда группы уже есть.
```

```predict cs-q-498
Что выведет программа?
---
using System.Linq;

int[] a = { 2, 2, 5 };
Console.WriteLine(a.GroupBy(x => x).Where(g => g.Count() > 1).First().Key);
= 2
> Повторяется только двойка. `First()` берёт первую группу, `Key` — её число.
```

## Что запомнить

- `Where` отбирает, `Select` преобразует, `OrderBy` расставляет, `Take` берёт первых.
- `Any`, `All`, `Count`, `Sum`, `Average`, `Max` отвечают одним значением. На пустом наборе `Max` падает.
- `First` падает, если никого нет, `FirstOrDefault` возвращает пустое значение.
- `GroupBy` раскладывает по ключу, у группы есть `Key`.
- Запрос выполняется, когда нужен ответ. `ToList` сохраняет его сразу.
- LINQ не изменяет исходные данные.
