# await: что выполнится раньше

`await` не останавливает программу. Он ставит метод на паузу и отдаёт управление тому, кто его вызвал.

## Архив Горизонта

Станция отправила запрос роботу и до ответа успела проверить свет и двери. В журнале строки идут в странном порядке, и Мира предлагает прочитать их по шагам.

## Пауза внутри, работа снаружи

```csharp run
using System.Threading.Tasks;

var answer = new TaskCompletionSource<string>();

Task work = AskRobotAsync(answer.Task);
Console.WriteLine("2. checking lights");
answer.SetResult("ok");
Console.WriteLine("4. night goes on");
await work;

static async Task AskRobotAsync(Task<string> reply)
{
    Console.WriteLine("1. question sent");
    string text = await reply;
    Console.WriteLine($"3. robot says {text}");
}
```

```text output
1. question sent
2. checking lights
3. robot says ok
4. night goes on
```

Метод дошёл до `await`, увидел, что ответа нет, и вернул управление. Когда ответ пришёл, он продолжился со следующей строки, а его переменные сохранились.

В нашей программе продолжение выполняется прямо внутри `SetResult`. В больших приложениях оно может попасть в другой поток или встать в очередь, поэтому на точный порядок независимых работ полагаться нельзя. Гарантию даёт только `await`.

```quiz csi-q-073
Что произойдёт, если `Task`, который ждут, уже завершён?
- [ ] Метод всё равно встанет на паузу
- [x] Метод продолжит без паузы
- [ ] Будет ошибка
> Паузы нужны только для незаконченной работы.
```

## По очереди или одновременно

```csharp run
using System.Threading.Tasks;

var north = new TaskCompletionSource<int>();
var south = new TaskCompletionSource<int>();

Task<int> first = AskAsync("north", north.Task);
Task<int> second = AskAsync("south", south.Task);

south.SetResult(2);
north.SetResult(1);
Console.WriteLine(await first + await second);

static async Task<int> AskAsync(string name, Task<int> reply)
{
    Console.WriteLine($"ask {name}");
    int value = await reply;
    Console.WriteLine($"{name} answered");
    return value;
}
```

```text output
ask north
ask south
south answered
north answered
3
```

Оба вопроса заданы до первого ответа. Если написать `await AskAsync(…)` сразу при каждом вызове, второй вопрос прозвучит только после ответа на первый, и общее время сложится.

```predict csi-q-074
Что выведет программа?
---
using System.Threading.Tasks;
var gate = new TaskCompletionSource();
Task task = RunAsync(gate.Task);
Console.WriteLine("B");
gate.SetResult();
await task;
static async Task RunAsync(Task gate)
{
    Console.WriteLine("A");
    await gate;
    Console.WriteLine("C");
}
= A
= B
= C
> До `await` метод работает сразу, остальное ждёт сигнала.
```

```compare csharp
async Task<int> ReadAsync() { await Task.Yield(); return 7; }
int value = await ReadAsync();
=== python
import asyncio
async def read():
    await asyncio.sleep(0)
    return 7
async def main():
    return await read()
value = asyncio.run(main())
> Код после `await` получает результат завершённой операции. Здесь `value` равен 7.
=== javascript
async function read() { await Promise.resolve(); return 7; }
const value = await read();
> Код после `await` получает результат завершённой операции. Здесь `value` равен 7.
=== typescript
async function read(): Promise<number> { await Promise.resolve(); return 7; }
const value: number = await read();
> Код после `await` получает результат завершённой операции. Здесь `value` равен 7.
=== java
var pending = java.util.concurrent.CompletableFuture.supplyAsync(() -> 7);
int value = pending.join();
> Java `join()` может блокировать вызывающий поток. C# `await` приостанавливает асинхронный метод до готовности результата.
=== cpp
auto pending = std::async(std::launch::async, [] { return 7; });
int value = pending.get();
> C++ `get()` здесь может блокировать вызывающий поток. C# `await` приостанавливает асинхронный метод.
=== c
#ifdef _WIN32
DWORD WINAPI read_value(LPVOID argument) { *(int *)argument = 7; return 0; }
int value = 0;
HANDLE worker = CreateThread(NULL, 0, read_value, &value, 0, NULL);
if (worker != NULL) { WaitForSingleObject(worker, INFINITE); CloseHandle(worker); }
#endif
> C здесь ждёт поток через API Windows. В C# `await` не удерживает вызывающий поток в ожидании задачи.
=== php
$fiber = new Fiber(function (): int { Fiber::suspend(); return 7; });
$fiber->start();
$fiber->resume();
$value = $fiber->getReturn();
> PHP вручную приостанавливает и возобновляет fiber. В C# продолжение после `await` связано с завершением задачи.
=== go
pending := make(chan int, 1)
go func() { pending <- 7 }()
value := <-pending
> Go ждёт значение из канала. C# `await` ожидает завершения задачи и получает её результат.
=== kotlin
suspend fun read(): Int = 7
suspend fun demo(): Int {
    val value = read()
    return value
}
> Kotlin вызывает suspend-функцию без отдельного `await`. C# ставит `await` в месте получения результата.
=== swift
func read() async -> Int { await Task.yield(); return 7 }
let value = await read()
> Код после `await` получает результат завершённой операции. Здесь `value` равен 7.
=== rust
async fn read() -> i32 { 7 }
async fn demo() -> i32 {
    let value = read().await;
    value
}
> Rust ставит `.await` после выражения. В C# `await` пишется перед ним.
```

```work
Два ожидания подряд
Страница ждала профиль, потом заказы, потом скидки: три секунды. Они не зависят друг от друга, запустили вместе, стала одна. На ревью два `await` подряд всегда повод спросить: второму правда нужен ответ первого?
```

## Что запомнить

- До первого незавершённого `await` метод работает как обычный.
- Пауза отдаёт управление вызвавшему коду.
- Чтобы работы шли одновременно, сначала запусти обе, потом жди.
