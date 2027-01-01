# Task: работа, которая ещё не закончена

Запрос по сети длится в миллионы раз дольше сложения. Ждать его, ничего не делая, расточительно. `Task` — это расписка: результат будет, но не сейчас.

## Архив Горизонта

Аравинд работает из другого города. Его ответы идут через спутник, и пока станция ждёт один, весь пульт замирает.

## Уже готовая и ещё нет

```csharp run
using System.Threading.Tasks;

Task<int> ready = Task.FromResult(40);
Console.WriteLine(ready.IsCompleted);

var signal = new TaskCompletionSource<int>();
Task<int> waiting = signal.Task;
Console.WriteLine(waiting.IsCompleted);

signal.SetResult(75);
Console.WriteLine(waiting.IsCompleted);
Console.WriteLine(await waiting);
```

```text output
True
False
True
75
```

`Task<int>` обещает `int`. `TaskCompletionSource` — пульт к такому обещанию: мы сами решаем, когда оно исполнится. В настоящей программе это делают сеть, диск или таймер. Здесь пульт удобен тем, что ничего не нужно ждать и порядок событий всегда одинаков.

```quiz csi-q-071
Что лежит в `Task<string> answer = LoadAsync();` сразу после вызова?
- [ ] Строка
- [ ] `null`, пока ответ не придёт
- [x] Объект, который расскажет, готова ли строка, и отдаст её позже
> Саму строку даёт `await answer`.
```

## Async-метод возвращает Task

```csharp run
using System.Threading.Tasks;

int charge = await ReadAsync("A7");
Console.WriteLine(charge + 1);

static async Task<int> ReadAsync(string robot)
{
    Console.WriteLine($"asking {robot}");
    int raw = await Task.FromResult(80);
    return raw / 2;
}
```

```text output
asking A7
41
```

В методе `return` пишет `int`, а снаружи виден `Task<int>`: обёртку создаёт `async`. Имена таких методов по соглашению заканчиваются на `Async`. Метод без результата обычно возвращает `Task`, чтобы вызывающий код мог дождаться завершения и обработать ошибку через `await`.

## Почему в браузере без пауз

В обычной программе паузу делает `await Task.Delay(1000)`. Раннер курса работает в браузере в одном потоке и настоящих пауз не поддерживает, поэтому в примерах ответ либо готов сразу, либо приходит по команде `SetResult`. Правила `async` и `await` от этого не меняются.

## Task — не поток

`Task` описывает ход и результат операции, но сам по себе не является потоком.

| Ситуация                                            | Что происходит                                                                                  | Потоки                                                                            |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Ожидание ответа: `await client.GetStringAsync(url)` | Метод приостанавливается, пока сеть получает данные; после ответа продолжится следующая строка. | На время ожидания не требуется отдельный поток, который заблокирован и ждёт сеть. |
| Вычисление: `int score = Calculate(data)`           | Метод считает результат прямо сейчас.                                                           | Вычисление занимает текущий поток и процессорное время.                           |

В обычном .NET-приложении `Task.Run(() => Calculate(data))` ставит вычисление в пул потоков. Это отдельное решение о планировании работы, а не свойство любого `Task`; число потоков зависит от приложения и среды. Эти фрагменты поясняют модели и не запускаются в однопоточном браузерном раннере.

## Где ловить ошибку

У `async Task` вызывающий код получает задачу: ошибка сохраняется в ней и проявляется при `await`, поэтому её можно поймать в окружающем `try/catch`. У `async void` задачи для вызывающего кода нет — он не может дождаться завершения и поймать асинхронную ошибку таким способом. Такие методы оставляют обработчикам событий, а ошибку обрабатывают внутри обработчика:

```csharp run
using System;
using System.Threading.Tasks;

try
{
    await SaveAsync();
}
catch (InvalidOperationException)
{
    Console.WriteLine("caught by await");
}

static async Task SaveAsync()
{
    await Task.CompletedTask;
    throw new InvalidOperationException();
}
```

```text output
caught by await
```

```csharp
async void SaveButton_Click(object sender, EventArgs args)
{
    try
    {
        await SaveAsync();
    }
    catch (Exception error)
    {
        ShowError(error);
    }
}
```

Саму операцию лучше вынести в `async Task SaveAsync()`: её можно дождаться и проверить отдельно.

```predict csi-q-072
Что выведет программа?
---
using System.Threading.Tasks;
Task<int> task = GetAsync();
Console.WriteLine("after call");
Console.WriteLine(await task);
static async Task<int> GetAsync()
{
    Console.WriteLine("inside");
    return await Task.FromResult(7);
}
= inside
= after call
= 7
> Async-метод начинает работать сразу при вызове, а не на `await`.
```

```work
Async до самого верха
Вызвал `.Result` на задаче, и программа с окном замерла навсегда. Если внизу `await`, выше тоже лучше дождаться результата через `await`. Метод `async void` оставляют обработчикам событий: вызывающий код не получает задачу, поэтому асинхронную ошибку нужно обрабатывать внутри обработчика.
```

## Что запомнить

- `Task<T>` — обещание значения, `await` достаёт само значение.
- Async-метод начинает работать в момент вызова.
- Возвращай `Task`, а не `void`.
