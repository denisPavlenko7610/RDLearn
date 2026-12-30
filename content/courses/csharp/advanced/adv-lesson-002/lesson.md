# Неизменяемые объекты

Отчёт должен запомнить данные такими, какими они были утром. Разберёмся, какие приёмы дают снимок, а какие лишь обещают его.

## Архив Горизонта

Вера приложила к отчёту утренний инвентарь. К вечеру отчёт показывал вечерние остатки.

## Только для чтения — не значит неизменно

```csharp run
using System.Collections.Generic;
using System.Linq;

var items = new List<string> { "фильтр" };
IReadOnlyList<string> view = items;
var copy = items.ToArray();
items.Add("насос");
Console.WriteLine(view.Count);
Console.WriteLine(copy.Length);
```

```text output
2
1
```

`IReadOnlyList<T>` запрещает менять список через эту ссылку, но сам список остаётся прежним объектом. Снимок появляется только после копирования.

```quiz csa-q-021
Что даёт присваивание списка переменной типа IReadOnlyList?
- [x] Другой взгляд на тот же список
- [ ] Отдельную копию
- [ ] Запрет на изменения для всех
> Владелец исходной ссылки по-прежнему может добавлять элементы.
```

## Неглубокая копия

```csharp run
using System.Collections.Generic;

var first = new Report("утро", new List<int> { 1 });
var second = first with { Title = "вечер" };
second.Values.Add(2);
Console.WriteLine(first.Values.Count);

record Report(string Title, List<int> Values);
```

```text output
2
```

`with` копирует поля. Поле `Values` — ссылка, поэтому оба отчёта делят один список. `record` сам по себе не делает данные неизменяемыми.

```predict csa-q-023
Что напечатает программа?
---
var parts = new[] { "насос" };
var first = new Report("утро", parts);
var second = first with { Parts = new[] { "клапан" } };
Console.WriteLine($"{first.Parts[0]} {second.Parts[0]} {first == second}");

record Report(string Title, string[] Parts);
= насос клапан False
> Поле заменили целиком, а не изменили общий массив, поэтому первый отчёт цел. Записи не равны: массивы внутри сравниваются по ссылке.
```

## Версии без полного копирования

```csharp run
using System.Collections.Immutable;

var monday = ImmutableList.Create("фильтр", "насос");
var tuesday = monday.Add("клапан");
Console.WriteLine(monday.Count);
Console.WriteLine(tuesday.Count);
```

```text output
2
3
```

Операции неизменяемых коллекций возвращают новую версию, а старая остаётся. `ImmutableList<T>` хранит дерево и разделяет между версиями общие части, поэтому добавление не копирует всё. Платой становится более медленный доступ по индексу. `ImmutableArray<T>` читается как массив, но каждое добавление копирует его целиком.

```quiz csa-q-022
Что выбрать для списка, который часто читают и почти не меняют?
- [x] ImmutableArray
- [ ] ImmutableList
- [ ] List с доступом по IReadOnlyList
> Чтение как из массива, а редкая полная копия допустима.
```

## Типичная ошибка

```csharp
var names = ImmutableList.Create("Кай");
names.Add("Мира");          // результат потерян
Console.WriteLine(names.Count);  // 1
```

Неизменяемая коллекция не меняется: результат `Add` нужно сохранить.

## Ограничения

Неизменяемая коллекция не замораживает свои элементы. Если внутри лежат изменяемые объекты, их по-прежнему можно менять.

```work
IReadOnlyList это не замок
Метод отдал `IReadOnlyList`, а внутри тот же `List`. Кто-то привёл тип обратно и добавил строку. Для своей команды такого обещания хватает, а на границе библиотеки отдают `ImmutableArray` или копию. Чем дальше чужой код, тем крепче нужен замок.
```

## Что запомнить

- Интерфейс для чтения не даёт снимка.
- `with` копирует только верхний уровень.
- Неизменяемые коллекции возвращают новую версию.
