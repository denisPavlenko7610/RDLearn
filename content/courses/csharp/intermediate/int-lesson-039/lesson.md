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

## Что запомнить

- Отмена — просьба, метод проверяет её в безопасных местах.
- Токен передают последним параметром и дальше по цепочке.
- `OperationCanceledException` — не ошибка, а выполненная просьба.
