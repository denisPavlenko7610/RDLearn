# Отмена: CancellationToken

Работу, результат которой больше не нужен, стоит остановить. Силой это сделать нельзя: программа просит, а метод сам выбирает подходящее место.

## Архив Горизонта

Робот проверяет сорок комнат. На третьей объявили тревогу, проверка больше не нужна, но робот упрямо едет дальше: сказать ему «хватит» нечем.

## Кнопка и лампочка

`CancellationTokenSource` — кнопка, `CancellationToken` — лампочка, на которую смотрит работа.

```csharp run
using System.Threading;
using System.Threading.Tasks;

using var stop = new CancellationTokenSource();
int visited = 0;

try
{
    await PatrolAsync(stop.Token);
}
catch (OperationCanceledException)
{
    Console.WriteLine($"stopped after {visited} rooms");
}

async Task PatrolAsync(CancellationToken token)
{
    for (int room = 1; room <= 40; room++)
    {
        token.ThrowIfCancellationRequested();
        await CheckAsync(room, token);
        visited++;
        if (room == 3) stop.Cancel();
    }
}

static Task CheckAsync(int room, CancellationToken token)
{
    Console.WriteLine($"room {room}");
    return Task.CompletedTask;
}
```

```text output
room 1
room 2
room 3
stopped after 3 rooms
```

`ThrowIfCancellationRequested` ставят там, где остановиться безопасно: между комнатами, а не посреди одной. Токен передают дальше, во все вложенные вызовы.

```quiz csi-q-077
Вызвали `stop.Cancel()`, но метод токен не проверяет. Что произойдёт?
- [ ] Метод остановится на ближайшем `await`
- [x] Ничего: он доработает до конца
- [ ] Программа упадёт
> Отмена — договорённость. Работает только там, где токен проверяют или передают дальше.
```

## Отмена — не сбой

`OperationCanceledException` ловят отдельно и не показывают как ошибку: человек сам попросил остановиться. Уже сделанную часть можно сохранить.

```csharp run
using System.Collections.Generic;
using System.Threading;

using var stop = new CancellationTokenSource();
var found = new List<int>();

foreach (int item in Collect(stop.Token))
{
    found.Add(item);
    if (found.Count == 2) stop.Cancel();
}
Console.WriteLine(string.Join(",", found));

static IEnumerable<int> Collect(CancellationToken token)
{
    for (int i = 1; !token.IsCancellationRequested; i++) yield return i * i;
}
```

```text output
1,4
```

`IsCancellationRequested` подходит, когда работу нужно просто закончить раньше, без исключения.

```predict csi-q-078
Что выведет программа?
---
using System.Threading;
var stop = new CancellationTokenSource();
stop.Token.Register(() => Console.WriteLine("stopping"));
Console.WriteLine(stop.IsCancellationRequested);
stop.Cancel();
stop.Cancel();
Console.WriteLine(stop.IsCancellationRequested);
= False
= stopping
= True
> `Register` добавляет действие на момент отмены. Повторный `Cancel` ничего не меняет.
```

```compare csharp
using var source = new CancellationTokenSource();
source.Cancel();
bool cancelled = false;
try { source.Token.ThrowIfCancellationRequested(); }
catch (OperationCanceledException) { cancelled = true; }
=== python
import asyncio
async def main():
    task = asyncio.create_task(asyncio.sleep(10))
    task.cancel()
    try: await task
    except asyncio.CancelledError: return True
    return False
cancelled = asyncio.run(main())
> Отмена в C# кооперативная: источник посылает запрос, а код сам проверяет токен и решает, когда прерваться.
=== javascript
const controller = new AbortController();
controller.abort();
const cancelled = controller.signal.aborted;
> Отмена в C# кооперативная: источник посылает запрос, а код сам проверяет токен и решает, когда прерваться.
=== typescript
const controller = new AbortController();
controller.abort();
const cancelled: boolean = controller.signal.aborted;
> Отмена в C# кооперативная: источник посылает запрос, а код сам проверяет токен и решает, когда прерваться.
=== java
var task = new java.util.concurrent.FutureTask<>(() -> 7);
task.cancel(false);
boolean cancelled = task.isCancelled();
> Отмена в C# кооперативная: источник посылает запрос, а код сам проверяет токен и решает, когда прерваться.
=== cpp
std::stop_source source;
auto token = source.get_token();
source.request_stop();
bool cancelled = token.stop_requested();
> Отмена в C# кооперативная: источник посылает запрос, а код сам проверяет токен и решает, когда прерваться.
=== c
atomic_bool stop;
atomic_init(&stop, 0);
atomic_store(&stop, 1);
int cancelled = atomic_load(&stop);
> В C атомарный флаг можно проверять из рабочего потока. C# даёт для отмены отдельный токен и стандартное исключение.
=== php
$stop = true;
$cancelled = $stop;
> PHP здесь показывает проверку флага кооперативной остановки. В C# токен получает запрос от `CancellationTokenSource`.
=== go
ctx, cancel := context.WithCancel(context.Background())
cancel()
cancelled := ctx.Err() == context.Canceled
> Отмена в C# кооперативная: источник посылает запрос, а код сам проверяет токен и решает, когда прерваться.
=== kotlin
val job = kotlinx.coroutines.Job()
job.cancel()
val cancelled = job.isCancelled
> Отмена в C# кооперативная: источник посылает запрос, а код сам проверяет токен и решает, когда прерваться.
=== swift
let task = Task { 7 }
task.cancel()
let cancelled = task.isCancelled
> Отмена в C# кооперативная: источник посылает запрос, а код сам проверяет токен и решает, когда прерваться.
=== rust
let stop = std::sync::atomic::AtomicBool::new(false);
use std::sync::atomic::Ordering;
stop.store(true, Ordering::SeqCst);
let cancelled = stop.load(Ordering::SeqCst);
> В Rust здесь используется проверяемый флаг. C# передаёт запрос остановки через токен.
```

```work
Человек ушёл со страницы
Вкладку закрыли, а сервер ещё десять секунд считает отчёт. ASP.NET Core сам даёт токен запроса, остаётся передать его дальше, до самой базы. Один забытый по дороге параметр, и отмена заканчивается на нём.
```

## Что запомнить

- Отмена — просьба, метод проверяет её в безопасных местах.
- Токен передают последним параметром и дальше по цепочке.
- `OperationCanceledException` — не ошибка, а выполненная просьба.
