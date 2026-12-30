# IAsyncDisposable: асинхронное освобождение

Закрыть журнал — значит дописать хвост в сеть. Это требует ожидания, а обычный `Dispose` ждать не умеет.

## Архив Горизонта

Буфер отправки закрывали, не дождавшись записи, и хвост журнала пропадал.

## await using

```csharp run
using System.Threading.Tasks;

await using (var log = new Log())
{
    Console.WriteLine("пишу");
}
Console.WriteLine("после блока");

class Log : IAsyncDisposable
{
    public async ValueTask DisposeAsync()
    {
        await Task.CompletedTask;
        Console.WriteLine("сброс буфера");
    }
}
```

```text output
пишу
сброс буфера
после блока
```

`await using` вызывает `DisposeAsync` и ждёт его. Если освобождение пишет в сеть или файл, ждать асинхронно лучше, чем блокировать поток.

```quiz csa-q-381
Когда нужен IAsyncDisposable?
- [x] Когда освобождение само требует асинхронной работы
- [ ] Для любого объекта
- [ ] Только для строк
> Обычным объектам хватает IDisposable.
```

## Порядок освобождения

```csharp run
using System.Threading.Tasks;

{
    await using var first = new Step("первый");
    await using var second = new Step("второй");
    Console.WriteLine("работа");
}

class Step(string name) : IAsyncDisposable
{
    public ValueTask DisposeAsync()
    {
        Console.WriteLine($"закрыт {name}");
        return ValueTask.CompletedTask;
    }
}
```

```text output
работа
закрыт второй
закрыт первый
```

Объекты освобождаются в порядке, обратном созданию, как стопка: то, что открыто последним, закрывается первым.

```quiz csa-q-382
В каком порядке закрываются два объявления await using?
- [x] В обратном созданию
- [ ] В порядке создания
- [ ] Случайно
> Второй может зависеть от первого.
```

```bug csa-q-383
Последние строки журнала пропадают. Какая строка тому причина?
---
async Task Run()
{
    var log = new NetworkLog(); <-
    log.Write("старт");
    await Work();
}
> `DisposeAsync` никто не вызвал, и буфер не отправлен. Нужно `await using var log = new NetworkLog();`.
```

## Ограничения

`ValueTask` из `DisposeAsync` нельзя ждать дважды. Если тип поддерживает оба интерфейса, в асинхронном коде выбирай `await using`.

```work
Последние строки, которых нет
В файле не хватает последних записей: буфер не успел дописаться. Обычный `Dispose` для сети и файлов может встать и ждать прямо в потоке. `await using` дописывает спокойно. Его ставят на транзакции EF Core, потоки и соединения.
```

## Что запомнить

- `await using` ждёт освобождения.
- Порядок обратный созданию.
- Без `await` хвост работы может потеряться.
