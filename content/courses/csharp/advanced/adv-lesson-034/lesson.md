# SemaphoreSlim: ограничить операции

Сто запросов разом положили склад. Пусть одновременно идут только пять, а остальные ждут очереди.

## Архив Горизонта

Сто запросов разом положили склад, а после первого сбоя очередь встала навсегда.

## Разрешения

```csharp run
using System.Threading;

using var gate = new SemaphoreSlim(2, 2);
Console.WriteLine(gate.Wait(0));
Console.WriteLine(gate.Wait(0));
Console.WriteLine(gate.Wait(0));
gate.Release();
Console.WriteLine(gate.Wait(0));
```

```text output
True
True
False
True
```

Семафор хранит число свободных разрешений. `Wait(0)` пробует взять разрешение без ожидания и отвечает, получилось ли. `Release` возвращает его.

```quiz csa-q-341
Что означает SemaphoreSlim(2, 2)?
- [x] Одновременно не более двух владельцев
- [ ] Два запроса в секунду
- [ ] Два потока в программе
> Первое число — свободные сейчас, второе — максимум.
```

## Освобождать в finally

```csharp run
using System.Threading;
using System.Threading.Tasks;

using var gate = new SemaphoreSlim(1, 1);
try
{
    await Work(gate);
}
catch (InvalidOperationException)
{
    Console.WriteLine("сбой");
}
Console.WriteLine(gate.CurrentCount);

static async Task Work(SemaphoreSlim gate)
{
    await gate.WaitAsync();
    try
    {
        throw new InvalidOperationException();
    }
    finally
    {
        gate.Release();
    }
}
```

```text output
сбой
1
```

Без `finally` разрешение потерялось бы, и следующий вызов ждал бы вечно. `WaitAsync` не занимает поток во время ожидания.

```quiz csa-q-342
Где вызывать Release?
- [x] В finally после успешного WaitAsync
- [ ] До WaitAsync
- [ ] Только при успехе
> Сбой не должен отнимать разрешение.
```

```bug csa-q-343
После отмены ожидания лимит вырос. Какая строка стоит не на месте?
---
async Task Work(CancellationToken token)
{
    try
    {
        await gate.WaitAsync(token); <-
        await Send();
    }
    finally
    {
        gate.Release();
    }
}
> Если ожидание отменили, разрешение не получено, но `finally` всё равно его вернёт. `WaitAsync` ставят перед `try`.
```

## Ограничения

Семафор не запоминает владельца: лишний `Release` увеличит счётчик или бросит исключение. Он ограничивает число операций, а не скорость в секунду.

```work
Чужой сервис просил не больше пяти
У многих API есть предел, и нарушителя отключают на час. `SemaphoreSlim(5)` вокруг вызова решает это внутри одного процесса. Но серверов у тебя три, и запросов уже пятнадцать. Общий счёт держат в Redis или у самого шлюза.
```

## Что запомнить

- Число разрешений задаёт параллельность.
- `Release` — в `finally`.
- Асинхронно ждут через `WaitAsync`.
