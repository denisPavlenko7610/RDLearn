# IDisposable: кто владеет ресурсом

Файл, соединение и порт кто-то должен закрыть. Ошибаются обычно не в том, как, а в том, кто.

## Архив Горизонта

Обёртка над портом закрывала чужое соединение, и соседний модуль переставал читать.

## using и повторный Dispose

```csharp run
var port = new Port("A");
using (port)
{
    Console.WriteLine("работаю");
}
port.Dispose();

class Port(string name) : IDisposable
{
    private bool closed;
    public void Dispose()
    {
        if (closed)
            return;
        closed = true;
        Console.WriteLine($"порт {name} закрыт");
    }
}
```

```text output
работаю
порт A закрыт
```

`using` вызывает `Dispose` даже при исключении. Повторный вызов должен быть безопасным: флаг пропускает вторую работу.

```quiz csa-q-371
Что должен делать повторный Dispose?
- [x] Ничего и без ошибки
- [ ] Бросать исключение
- [ ] Открывать ресурс заново
> Так вызывающему не нужно помнить, закрыт ли объект.
```

## Владение

Освобождает тот, кто создал ресурс, или тот, кому владение передали явно. Обёртка, получившая чужой объект, по умолчанию не должна его закрывать.

```csharp run
var shared = new Port();
var reader = new Reader(shared, ownsPort: false);
reader.Dispose();
Console.WriteLine(shared.IsOpen);

class Port : IDisposable
{
    public bool IsOpen { get; private set; } = true;
    public void Dispose() => IsOpen = false;
}

class Reader(Port port, bool ownsPort) : IDisposable
{
    public void Dispose()
    {
        if (ownsPort)
            port.Dispose();
    }
}
```

```text output
True
```

```quiz csa-q-372
Обёртка получила поток извне. Кто должен его закрыть?
- [x] Тот, кто создал, если владение не передано
- [ ] Всегда обёртка
- [ ] Сборщик мусора по расписанию
> Иначе чужой код лишится ресурса.
```

```predict csa-q-373
В блоке `using` случилось исключение. Что напечатает программа?
---
try
{
    using var port = new Port();
    throw new InvalidOperationException("обрыв");
}
catch (InvalidOperationException error)
{
    Console.WriteLine(error.Message);
}

class Port : IDisposable
{
    public void Dispose() => Console.WriteLine("закрыт");
}
= закрыт
= обрыв
> `using` освобождает ресурс при выходе из блока, а исключение как раз и есть выход. До `catch` порт уже закрыт.
```

## Неуправляемые ресурсы

Для дескрипторов операционной системы бери `SafeHandle`, а не пиши финализатор сам: он освобождает ресурс надёжно даже при сбое.

## Ограничения

Сборщик мусора не вызывает `Dispose`. Если его не вызвать, ресурс освободится поздно или никогда.

```work
Кто открыл, тот и закрыл
Метод получил поток, прочитал и закрыл его. А вызывающий собирался читать дальше. Поэтому чужое не закрывают, и у многих классов есть параметр `leaveOpen`. А то, что пришло из контейнера зависимостей, закроет сам контейнер.
```

## Что запомнить

- `using` освобождает при любом исходе.
- Повторный `Dispose` безопасен.
- Закрывает владелец.
