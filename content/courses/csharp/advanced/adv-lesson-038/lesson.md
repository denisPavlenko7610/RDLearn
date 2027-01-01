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

Если тип поддерживает оба интерфейса, в асинхронном коде выбирай `await using`.

## Task или ValueTask

`Task<T>` — обычный выбор для асинхронного результата: его можно ожидать повторно. `ValueTask<T>` может хранить готовое значение без отдельного объекта `Task<T>`, но это более сложный тип. Он уместен, когда операция часто завершается синхронно и профилирование показало, что выделения памяти для задач заметны.

`ValueTask<T>` может быть основан на результате, `Task<T>` или источнике `IValueTaskSource<T>`. Некоторые такие источники разрешают получить результат только один раз и могут повторно использоваться после этого. Поэтому считай любой `ValueTask<T>` одноразовым. Если результат нужно разделить или ожидать повторно, один раз вызови `AsTask()` и используй полученный `Task<T>`:

```csharp run
using System;
using System.Threading.Tasks;

var task = ReadTask();
Console.WriteLine($"{await task}, {await task}");

var valueTask = ReadValueTask();
var reusableTask = valueTask.AsTask();
Console.WriteLine($"{await reusableTask}, {await reusableTask}");

static Task<int> ReadTask() => Task.FromResult(42);
static ValueTask<int> ReadValueTask() => ValueTask.FromResult(42);
```

```text output
42, 42
42, 42
```

Не преобразуй `ValueTask<T>` в `Task<T>` без необходимости: для частого настоящего ожидания дополнительный объект может свести на нет выигрыш.

```work
Последние строки, которых нет
В файле не хватает последних записей: буфер не успел дописаться. Обычный `Dispose` для сети и файлов может встать и ждать прямо в потоке. `await using` дописывает спокойно. Его ставят на транзакции EF Core, потоки и соединения.
```

## Что запомнить

- `await using` ждёт освобождения.
- Порядок обратный созданию.
- Без `await` хвост работы может потеряться.
