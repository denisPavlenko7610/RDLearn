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

В методе `return` пишет `int`, а снаружи виден `Task<int>`: обёртку создаёт `async`. Имена таких методов по соглашению заканчиваются на `Async`. Метод без результата возвращает `Task`, а не `void`: иначе его нельзя дождаться и нельзя поймать его ошибку.

## Почему в браузере без пауз

В обычной программе паузу делает `await Task.Delay(1000)`. Раннер курса работает в браузере в одном потоке и настоящих пауз не поддерживает, поэтому в примерах ответ либо готов сразу, либо приходит по команде `SetResult`. Правила `async` и `await` от этого не меняются.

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
Вызвал `.Result` на задаче, и программа с окном замерла навсегда. Правило звучит скучно и спасает: если внизу `await`, то и выше везде `await`. Метод `async void` оставляют только обработчикам кнопок, его ошибку никто не поймает.
```

## Что запомнить

- `Task<T>` — обещание значения, `await` достаёт само значение.
- Async-метод начинает работать в момент вызова.
- Возвращай `Task`, а не `void`.
