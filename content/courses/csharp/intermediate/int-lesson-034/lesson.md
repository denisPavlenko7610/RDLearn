# Оператор using

`Dispose` легко забыть, а исключение и вовсе перепрыгнет через него. `using` вызывает его сам.

## Архив Горизонта

Сэм открывает кладовую, берёт какао и закрывает дверь. Но если какао закончилось, он уходит за новым, а дверь остаётся открытой до утра.

## Закрыть при любом выходе

```csharp run
try
{
    using (var door = new Door("store"))
    {
        Console.WriteLine("looking for cocoa");
        throw new InvalidOperationException("no cocoa");
    }
}
catch (InvalidOperationException error)
{
    Console.WriteLine(error.Message);
}

class Door : IDisposable
{
    private readonly string name;
    public Door(string name)
    {
        this.name = name;
        Console.WriteLine($"open {name}");
    }
    public void Dispose() => Console.WriteLine($"close {name}");
}
```

```text output
open store
looking for cocoa
close store
no cocoa
```

Дверь закрылась раньше, чем сработал `catch`. `using` превращается в `try` и `finally`, где вызывается `Dispose`.

## Короткая форма

`using var` закрывает ресурс в конце блока, где он объявлен. Несколько таких строк закрываются в обратном порядке.

```csharp run
Work(true);
Work(false);

static void Work(bool stop)
{
    using var outer = new Door("outer");
    if (stop) return;
    using var inner = new Door("inner");
    Console.WriteLine("inside");
}

class Door : IDisposable
{
    private readonly string name;
    public Door(string name) => this.name = name;
    public void Dispose() => Console.WriteLine($"close {name}");
}
```

```text output
close outer
inside
close inner
close outer
```

Ранний `return` тоже выход: внешняя дверь закрылась, а внутреннюю не успели создать.

```quiz csi-q-067
Метод создаёт ресурс через `using var` и возвращает его. Что получит вызывающий?
- [ ] Рабочий ресурс
- [x] Уже закрытый ресурс
- [ ] `null`
> `Dispose` сработает на выходе из метода. Если ресурс отдают наружу, закрывать его должен получатель.
```

## Не только файлы

`using` подходит для всего, что имеет начало и обязательный конец: подписок, замеров, временных настроек.

```csharp run
Console.WriteLine("start");
using (new Section("tests"))
{
    Console.WriteLine("  one");
}

class Section : IDisposable
{
    private readonly string name;
    public Section(string name)
    {
        this.name = name;
        Console.WriteLine($"[{name}]");
    }
    public void Dispose() => Console.WriteLine($"[/{name}]");
}
```

```text output
start
[tests]
  one
[/tests]
```

```predict csi-q-068
Что выведет программа?
---
using (var a = new Tag("a"))
using (var b = new Tag("b"))
{
    Console.WriteLine("work");
}
class Tag : IDisposable
{
    private readonly string name;
    public Tag(string name) => this.name = name;
    public void Dispose() => Console.WriteLine(name);
}
= work
= b
= a
> Последний открытый закрывается первым.
```

## Что запомнить

- `using` закрывает ресурс и после ошибки, и после `return`.
- `using var` действует до конца блока.
- Не возвращай из метода то, что в нём же закрывается.
