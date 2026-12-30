# IDisposable: освобождение ресурсов

Память .NET освобождает сам. Файлы, соединения, подписки и замки — нет: их нужно закрыть явно.

## Архив Горизонта

На станции три канала связи. К полуночи все три «заняты», хотя никто не разговаривает: программы брали канал и забывали отпустить.

## Договор Dispose

```csharp run
var channel = new Channel("North");
channel.Send("hello");
channel.Dispose();
channel.Dispose();

class Channel : IDisposable
{
    private readonly string name;
    private bool closed;

    public Channel(string name)
    {
        this.name = name;
        Console.WriteLine($"open {name}");
    }

    public void Send(string text) => Console.WriteLine($"{name}: {text}");

    public void Dispose()
    {
        if (closed) return;
        closed = true;
        Console.WriteLine($"close {name}");
    }
}
```

```text output
open North
North: hello
close North
```

`IDisposable` — договор из одного метода. Повторный вызов обязан быть безопасным: его вызывают из разных мест.

## После закрытия пользоваться нельзя

```csharp run crash
var channel = new Channel();
channel.Dispose();
channel.Send("late");

class Channel : IDisposable
{
    private bool closed;

    public void Send(string text)
    {
        ObjectDisposedException.ThrowIf(closed, this);
        Console.WriteLine(text);
    }

    public void Dispose() => closed = true;
}
```

Понятная ошибка лучше сообщения, которое молча ушло в закрытый канал.

```quiz csi-q-065
Освободит ли сборщик мусора занятый канал, если объект больше никому не нужен?
- [ ] Да, сразу
- [x] Рассчитывать нельзя: он следит за памятью, срабатывает когда захочет и не вызывает `Dispose`
- [ ] Да, если класс реализует `IDisposable`
> `Dispose` вызывает программа. Интерфейс только даёт общий способ это сделать.
```

## Владелец закрывает своё

```csharp run
var room = new Room();
room.Dispose();

class Room : IDisposable
{
    private readonly Lamp lamp = new Lamp("lamp");
    private readonly Lamp sign = new Lamp("sign");

    public void Dispose()
    {
        sign.Dispose();
        lamp.Dispose();
    }
}

class Lamp : IDisposable
{
    private readonly string name;
    public Lamp(string name) => this.name = name;
    public void Dispose() => Console.WriteLine($"{name} off");
}
```

```text output
sign off
lamp off
```

Кто создал ресурс, тот его и закрывает. Порядок обратный: последнее открытое может зависеть от первого. Ресурс, который дали снаружи, обычно закрывает тот, кто его создал.

```predict csi-q-066
Что выведет программа?
---
var door = new Door();
door.Dispose();
door.Dispose();
Console.WriteLine(door.Count);
class Door : IDisposable
{
    public int Count;
    private bool closed;
    public void Dispose()
    {
        if (closed) return;
        closed = true;
        Count++;
    }
}
= 1
> Второй вызов вышел на первой строке.
```

```work
Закончились соединения
Сайт работает час и встаёт: «timeout при получении соединения». Кто-то открывал и не закрывал. Пока людей мало, спасает сборщик мусора, а в праздник не успевает. Анализатор CA2000 помогает найти такие места ещё до выкладки.
```

## Что запомнить

- `Dispose` закрывает то, за чем не следит сборщик мусора.
- Повторный вызов безопасен, работа после закрытия — ошибка.
- Закрывает тот, кто создал, и в обратном порядке.
