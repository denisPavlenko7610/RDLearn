# Проект: система уведомлений

Ты соберёшь каналы доставки и правила из нескольких паттернов и проверишь их без настоящей отправки.

## Архив Горизонта

Станция должна сообщать о тревогах разными каналами, и ни одна проверка не должна ничего отправлять по-настоящему.

## Части

- `IChannel` — канал доставки.
- Правило выбирает каналы по важности.
- Сбой одного канала не должен останавливать остальные.

```csharp run
using System.Collections.Generic;

var panel = new MemoryChannel("панель");
var broken = new BrokenChannel();
var radio = new MemoryChannel("радио");
var notifier = new Notifier(new IChannel[] { panel, broken, radio });

foreach (var line in notifier.Send("давление падает", urgent: true))
    Console.WriteLine(line);
Console.WriteLine(panel.Sent.Count);

interface IChannel
{
    string Name { get; }
    void Send(string text);
}

class MemoryChannel(string name) : IChannel
{
    public string Name => name;
    public List<string> Sent { get; } = new();
    public void Send(string text) => Sent.Add(text);
}

class BrokenChannel : IChannel
{
    public string Name => "спутник";
    public void Send(string text) => throw new InvalidOperationException("нет связи");
}

class Notifier(IChannel[] channels)
{
    public List<string> Send(string text, bool urgent)
    {
        var log = new List<string>();
        foreach (var channel in channels)
        {
            if (!urgent && channel.Name != "панель")
                continue;
            try
            {
                channel.Send(text);
                log.Add($"{channel.Name}: отправлено");
            }
            catch (InvalidOperationException error)
            {
                log.Add($"{channel.Name}: {error.Message}");
            }
        }
        return log;
    }
}
```

```text output
панель: отправлено
спутник: нет связи
радио: отправлено
1
```

Сбойный канал записан в журнал, а остальные получили сообщение.

```quiz dp-q-441
Что должно произойти при сбое одного канала?
- [x] Остальные получают сообщение, сбой записывается
- [ ] Всё отменяется молча
- [ ] Программа завершается
> Одна поломка не должна лишать всех.
```

## Проверка без отправки

Тестовый канал просто запоминает сообщения. Настоящая сеть в проверках не нужна и мешает.

```quiz dp-q-442
Зачем тестовый канал в памяти?
- [x] Проверять правила без реальной отправки
- [ ] Ускорить настоящую сеть
- [ ] Заменить все каналы навсегда
> Он фиксирует, что было бы отправлено.
```

```text
Notifier → IChannel ← Memory, Broken, …
```

## Что запомнить

- Каналы — за одним интерфейсом.
- Сбой не распространяется.
- Проверки без внешнего мира.
