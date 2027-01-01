# Task и несколько ошибок

Три станции отказали одновременно, а `catch` показал одну. Остальные две ошибки никуда не делись, нужно лишь знать, где их искать.

## Архив Горизонта

Три станции не ответили, а в журнале появилась только первая.

## Ошибка живёт в задаче

```csharp run
using System.Threading.Tasks;

var failed = Task.FromException(new InvalidOperationException("насос"));
Console.WriteLine(failed.IsFaulted);
try
{
    await failed;
}
catch (InvalidOperationException error)
{
    Console.WriteLine(error.Message);
}
```

```text output
True
насос
```

Исключение сохраняется в задаче и появляется там, где её ждут. Если задачу не ждать, ошибка останется незамеченной.

```quiz csa-q-251
Где проявится исключение задачи?
- [x] Там, где её ожидают
- [ ] Сразу в момент создания
- [ ] Никогда
> await пробрасывает его вызывающему коду.
```

## WhenAll и все ошибки

```csharp run
using System.Threading.Tasks;

var first = Task.FromException(new InvalidOperationException("насос"));
var second = Task.FromException(new InvalidOperationException("клапан"));
var all = Task.WhenAll(first, second);
try
{
    await all;
}
catch (InvalidOperationException error)
{
    Console.WriteLine(error.Message);
}
foreach (var error in all.Exception!.InnerExceptions)
    Console.WriteLine(error.Message);
```

```text output
насос
насос
клапан
```

`await` пробрасывает только первое исключение. Остальные лежат в `all.Exception.InnerExceptions`. Чтобы получить их все, сохрани задачу `WhenAll` в переменную.

```quiz csa-q-252
Как увидеть все ошибки Task.WhenAll?
- [x] Прочитать InnerExceptions у задачи WhenAll
- [ ] Достаточно catch вокруг await
- [ ] Вызвать Result дважды
> await показывает только первую.
```

```bug csa-q-253
Сбой отправки никто не заметил. Какая строка его потеряла?
---
async Task Save(string report)
{
    await WriteAsync(report);
    SendAsync(report); <-
    Console.WriteLine("готово");
}
> Задачу запустили и не дождались: её исключение осталось внутри неё. Нужен `await SendAsync(report)`. Компилятор о таком предупреждает (CS4014).
```

## Ограничения

`.Result` и `.Wait()` блокируют текущий поток. Deadlock возможен, если async-метод ожидает незавершённую задачу и захватывает однопоточный `SynchronizationContext` (например, UI), а вызывающий код блокирует тот же поток:

```text
UI-поток вызывает ReadAsync().Result и блокируется в ожидании результата.
ReadAsync ждёт незавершённую задачу; её продолжение поставлено в очередь UI-контекста.
UI-контекст не может выполнить продолжение, пока его поток заблокирован на Result.
```

Получается замкнутый круг ожидания. Это зависит от контекста и момента завершения: если задача уже завершена до `await`, продолжение может выполниться сразу, без постановки в очередь.

```csharp run
using System;
using System.Threading.Tasks;

var result = ReadAsync(Task.FromResult(42)).Result;
Console.WriteLine(result);

static async Task<int> ReadAsync(Task<int> answer)
{
    return await answer;
}
```

```text output
42
```

В примере `await` получает уже готовый результат синхронно, поэтому задача `ReadAsync` завершается до чтения через `.Result`. Это демонстрация особого случая, а не совет заменять `await` на блокирующее ожидание.

## ConfigureAwait(false) и контекст

В UI-приложении обычный `await` незавершённой задачи обычно захватывает `SynchronizationContext`, чтобы продолжить работу в UI-контексте. `ConfigureAwait(false)` просит не планировать продолжение обратно в захваченный `SynchronizationContext` или нестандартный `TaskScheduler`. Это полезно, например, библиотечному коду, которому не нужен интерфейс.

Если задача уже завершена к моменту `await`, продолжение идёт синхронно на текущем потоке, и `ConfigureAwait(false)` не переключает поток. Для незавершённой задачи `false` не требует возвращаться в исходный контекст, но и не требует другого потока: продолжение может выполниться на потоке, который завершил задачу, или быть запланировано средой. Поэтому `ConfigureAwait(false)` не означает `Task.Run` и не гарантирует смену `ManagedThreadId`.

```csharp run
using System;
using System.Threading.Tasks;

Console.WriteLine(await ReadAsync(Task.FromResult(42)).ConfigureAwait(false));

var source = new TaskCompletionSource<int>();
var pending = ReadAsync(source.Task);
source.SetResult(7);
Console.WriteLine(await pending.ConfigureAwait(false));

static async Task<int> ReadAsync(Task<int> value)
{
    return await value.ConfigureAwait(false);
}
```

```text output
42
7
```

Первая задача завершена до ожидания; вторая ещё не завершена, когда `ReadAsync` доходит до `await`. Вывод одинаков, а номер потока намеренно не проверяется: его смена не является обещанием `ConfigureAwait(false)`.

```quiz csa-q-254
Что означает ConfigureAwait(false) для незавершённой задачи?
- [x] Не просить планировать продолжение в захваченный контекст
- [ ] Обязательно продолжить на другом потоке
- [ ] Обязательно запустить задачу в пуле потоков
> false влияет на возврат к контексту, но не выбирает другой поток.
```

```work
Все ошибки, а не первая
Из двадцати файлов не загрузились три, а в журнале один. `await` показал первую ошибку, остальные остались внутри задачи. Для отчёта человеку собирают итог по каждому файлу. И тогда повторить можно только упавшие.
```

## Что запомнить

- Ошибка задачи приходит на `await`.
- `WhenAll` хранит все ошибки.
- Задачу без ожидания не оставляют.
- `ConfigureAwait(false)` не обещает переход на другой поток.
