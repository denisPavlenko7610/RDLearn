# Task.WhenAll и Task.WhenAny

Когда работ много, ждать каждую отдельной строкой неудобно. Два метода отвечают на два вопроса: «когда готовы все?» и «кто первый?».

## Архив Горизонта

Каждый час Кай опрашивает двадцать станций по одной. Пока отвечает последняя, данные первой успевают устареть.

## Дождаться всех

```csharp run
using System.Linq;
using System.Threading.Tasks;

string[] stations = { "north", "south", "harbor" };
int[] charges = await Task.WhenAll(stations.Select(ReadAsync));

for (int i = 0; i < stations.Length; i++) Console.WriteLine($"{stations[i]}: {charges[i]}");

static async Task<int> ReadAsync(string station)
{
    int length = await Task.FromResult(station.Length);
    return length * 10;
}
```

```text output
north: 50
south: 50
harbor: 60
```

Результаты лежат в порядке запуска, а не в порядке ответов. Массив можно сопоставлять с исходным списком по номеру.

```quiz csi-q-075
Для списка из ста адресов написали `foreach (var a in list) await LoadAsync(a);`. Что получится?
- [ ] Сто одновременных запросов
- [x] Сто запросов по очереди: следующий начнётся после ответа на предыдущий
- [ ] Только один запрос
> Чтобы запустить их вместе, собирают задачи и ждут `Task.WhenAll`. А когда адресов тысячи, одновременные запросы ограничивают.
```

## Кто первый

```csharp run
using System.Threading.Tasks;

var satellite = new TaskCompletionSource<string>();
var cable = new TaskCompletionSource<string>();

Task<Task<string>> race = Task.WhenAny(satellite.Task, cable.Task);
cable.SetResult("by cable");

Task<string> winner = await race;
Console.WriteLine(await winner);
Console.WriteLine(satellite.Task.IsCompleted);
```

```text output
by cable
False
```

`WhenAny` возвращает не значение, а победившую задачу, поэтому `await` нужен дважды. Проигравшая работа не отменяется: она продолжается сама по себе.

```predict csi-q-076
Что выведет программа?
---
using System.Threading.Tasks;
var a = new TaskCompletionSource<int>();
var b = new TaskCompletionSource<int>();
Task<int[]> all = Task.WhenAll(a.Task, b.Task);
b.SetResult(2);
Console.WriteLine(all.IsCompleted);
a.SetResult(1);
Console.WriteLine(string.Join(",", await all));
= False
= 1,2
> Второй ответил раньше, но место в массиве определяет порядок запуска.
```

```compare csharp
Task<int> first = Task.FromResult(3);
Task<int> second = Task.FromResult(4);
int[] values = await Task.WhenAll(first, second);
=== python
import asyncio
async def read(n): return n
async def read_both():
    return await asyncio.gather(read(3), read(4))
values = asyncio.run(read_both())
> Результаты `Task.WhenAll` идут в порядке аргументов. Здесь получается 3, 4.
=== javascript
const values = await Promise.all([Promise.resolve(3), Promise.resolve(4)]);
> Результаты `Task.WhenAll` идут в порядке аргументов. Здесь получается 3, 4.
=== typescript
const values: number[] = await Promise.all([Promise.resolve(3), Promise.resolve(4)]);
> Результаты `Task.WhenAll` идут в порядке аргументов. Здесь получается 3, 4.
=== java
var first = java.util.concurrent.CompletableFuture.completedFuture(3);
var second = java.util.concurrent.CompletableFuture.completedFuture(4);
java.util.concurrent.CompletableFuture.allOf(first, second).join();
int[] values = {first.join(), second.join()};
> Java `allOf` здесь отдельно ждёт задачи, после чего результаты извлекаются по одной. C# `WhenAll` возвращает массив результатов.
=== cpp
auto first = std::async(std::launch::async, [] { return 3; });
auto second = std::async(std::launch::async, [] { return 4; });
std::array<int, 2> values{first.get(), second.get()};
> C++ запускает обе операции, а потом извлекает каждый результат. C# `WhenAll` представляет ожидание сразу всей пары.
=== c
int values[] = {3, 4};
> В C здесь показаны уже готовые значения. C# `FromResult` оборачивает такие значения в завершённые задачи, которые можно передать в `WhenAll`.
=== php
$values = [3, 4];
> В PHP здесь показаны готовые результаты. В C# `WhenAll` собирает значения из задач в том же порядке.
=== go
first := make(chan int, 1)
second := make(chan int, 1)
go func() { first <- 3 }()
go func() { second <- 4 }()
values := []int{<-first, <-second}
> Результаты `Task.WhenAll` идут в порядке аргументов. Здесь получается 3, 4.
=== kotlin
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
suspend fun readBoth() = kotlinx.coroutines.coroutineScope {
    val tasks = listOf(async { 3 }, async { 4 })
    tasks.awaitAll()
}
> Kotlin использует `async` и `awaitAll` из библиотеки корутин. `Task.WhenAll` входит в .NET.
=== swift
func readBoth() async -> [Int] {
    async let first = 3
    async let second = 4
    return await [first, second]
}
> Результаты `Task.WhenAll` идут в порядке аргументов. Здесь получается 3, 4.
=== rust
async fn read_both() -> (i32, i32) {
    futures::join!(async { 3 }, async { 4 })
}
> Макрос Rust из библиотеки `futures` возвращает кортеж. C# `WhenAll` для задач одного типа возвращает массив.
```

```work
Не тысяча сразу
`Task.WhenAll` по списку из тысячи адресов уронит чужой сервер или твой лимит. Поэтому запускают пачками или берут `Parallel.ForEachAsync` с `MaxDegreeOfParallelism`. Десять одновременно почти всегда хватает.
```

## Что запомнить

- `WhenAll` ждёт всех и хранит порядок запуска.
- `WhenAny` отдаёт первую завершённую задачу, остальные продолжаются.
- `await` внутри `foreach` запускает работы по очереди.
