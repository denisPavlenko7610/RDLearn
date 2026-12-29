# Ports and Adapters

Ты научишься отделять правила приложения от ввода, вывода и хранения.

## Архив Горизонта

Бронирование отсека было написано внутри обработчика консоли, и для веб-экрана его переписали заново.

## Порты у ядра

**Порт** — интерфейс, который объявляет ядро. **Адаптер** — реализация для конкретной технологии.

```csharp run
using System.Collections.Generic;

var output = new ListOutput();
var booking = new Booking(new MemoryRooms(), output);
booking.Reserve("A");
booking.Reserve("A");
foreach (var line in output.Lines)
    Console.WriteLine(line);

interface IRooms
{
    bool TryTake(string room);
}

interface IOutput
{
    void Show(string message);
}

class MemoryRooms : IRooms
{
    private readonly HashSet<string> taken = new();
    public bool TryTake(string room) => taken.Add(room);
}

class ListOutput : IOutput
{
    public List<string> Lines { get; } = new();
    public void Show(string message) => Lines.Add(message);
}

class Booking(IRooms rooms, IOutput output)
{
    public void Reserve(string room) =>
        output.Show(rooms.TryTake(room) ? $"{room}: забронирован" : $"{room}: занят");
}
```

```text output
A: забронирован
A: занят
```

Ядро не знает ни о консоли, ни о файле. Для другого интерфейса пишут новый адаптер.

```quiz dp-q-381
Кто объявляет интерфейс порта?
- [x] Ядро приложения
- [ ] Адаптер
- [ ] Операционная система
> Тогда ядро не зависит от технологии.
```

```text
ConsoleAdapter → [Booking] ← MemoryRooms
Зависимости направлены к ядру
```

## Компромисс

Для маленькой утилиты лишние интерфейсы только мешают. Порты нужны там, где правила живут дольше технологий.

```quiz dp-q-382
Куда направлены зависимости в этой схеме?
- [x] От адаптеров к ядру
- [ ] От ядра к консоли
- [ ] В обе стороны
> Ядро не знает о деталях.
```

## Что запомнить

- Ядро объявляет порты.
- Адаптеры реализуют их.
- Правила не знают про UI.
