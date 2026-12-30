# Интерфейсы и инверсия зависимостей (DIP)

Важные правила живут годами, а базы, форматы и сервисы меняются. Правила не должны зависеть от подробностей.

## Архив Горизонта

Станции переходят с бумажной ленты на общий сервер. Оказалось, что правило допуска в шлюз написано вперемешку с командами ленточного принтера.

## Кто задаёт договор

```csharp run
using System.Collections.Generic;

var memory = new MemoryJournal();
var gate = new Gate(memory);

gate.Enter("Mira", 3);
gate.Enter("guest", 0);
Console.WriteLine(string.Join("; ", memory.Lines));

interface IJournal { void Write(string text); }

class Gate
{
    private readonly IJournal journal;
    public Gate(IJournal journal) => this.journal = journal;

    public void Enter(string name, int level)
    {
        bool allowed = level >= 1;
        journal.Write($"{name}: {(allowed ? "in" : "denied")}");
    }
}

class MemoryJournal : IJournal
{
    public List<string> Lines { get; } = new List<string>();
    public void Write(string text) => Lines.Add(text);
}

class ConsoleJournal : IJournal
{
    public void Write(string text) => Console.WriteLine(text);
}
```

```text output
Mira: in; guest: denied
```

`IJournal` описывает, что нужно шлюзу, его словами. Хранилища подстраиваются под договор, а не наоборот. Замени `MemoryJournal` на `ConsoleJournal`, и `Gate` не изменится. Это и есть инверсия зависимостей (DIP).

```quiz csi-q-093
Какой метод в `IJournal` нарушил бы идею?
- [ ] `void Write(string text)`
- [x] `void SetPrinterFont(int size)`
- [ ] `int Count { get; }`
> Договор рассказал бы о принтере. Серверу такой метод не нужен, а исполнить его придётся.
```

## Маленький договор лучше большого

```csharp run
var sensor = new Sensor();
Console.WriteLine(Describe(sensor));

static string Describe(IReadable source) => $"value {source.Read()}";

interface IReadable { int Read(); }
interface IResettable { void Reset(); }

class Sensor : IReadable, IResettable
{
    private int value = 42;
    public int Read() => value;
    public void Reset() => value = 0;
}
```

```text output
value 42
```

`Describe` получает право только читать. Сбросить датчик по ошибке он не сможет.

## Когда интерфейс не нужен

Договор оправдан, если реализаций несколько, если за ним сеть, файлы или время или если его заменяют в тестах. Простой расчёт без побочных действий можно вызывать напрямую.

```predict csi-q-094
Что выведет программа?
---
IVoice voice = new Loud(new Plain());
Console.WriteLine(voice.Say("hi"));
interface IVoice { string Say(string text); }
class Plain : IVoice { public string Say(string text) => text; }
class Loud : IVoice
{
    private readonly IVoice inner;
    public Loud(IVoice inner) => this.inner = inner;
    public string Say(string text) => inner.Say(text).ToUpper();
}
= HI
> `Loud` работает через договор и не знает, кого он усиливает.
```

```work
Договор пишет тот, кто просит
Интерфейс кладут рядом с тем, кому он нужен, а не с тем, кто его выполняет. Тогда в нём остаётся ровно то, что просят. Файл `IUserRepository` с сорока методами вырастает, когда его пишут со стороны базы.
```

## Что запомнить

- Договор пишет тот, кому он нужен.
- Правила не знают о способе хранения.
- Интерфейс без причины — лишний файл.
