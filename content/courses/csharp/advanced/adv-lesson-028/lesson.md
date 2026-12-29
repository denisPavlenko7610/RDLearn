# WhenAny: первый ответ и остальные

Ты научишься брать первый готовый результат и не терять остальные задачи.

## Архив Горизонта

Запрос ушёл на два сервера, ответил быстрый, а ошибка медленного никому не досталась.

## Первый завершившийся

```csharp run
using System.Threading.Tasks;

var near = new TaskCompletionSource<string>();
var far = new TaskCompletionSource<string>();
var race = Task.WhenAny(near.Task, far.Task);
far.SetResult("дальний");
Task<string> winner = await race;
Console.WriteLine(await winner);
Console.WriteLine(near.Task.IsCompleted);
```

```text output
дальний
False
```

`WhenAny` возвращает задачу, которая закончилась первой, и её результат берут отдельным `await`. Остальные продолжают работать.

```quiz csa-q-281
Что возвращает Task.WhenAny?
- [x] Первую завершившуюся задачу
- [ ] Её результат
- [ ] Все результаты
> Саму задачу потом ждут ещё раз.
```

## Первый успешный

Первая завершившаяся задача может быть упавшей. Тогда ждут следующую.

```csharp run
using System.Collections.Generic;
using System.Threading.Tasks;

var tasks = new List<Task<string>>
{
    Task.FromException<string>(new InvalidOperationException("сервер 1")),
    Task.FromResult("сервер 2")
};
while (tasks.Count > 0)
{
    var done = await Task.WhenAny(tasks);
    tasks.Remove(done);
    if (done.IsCompletedSuccessfully)
    {
        Console.WriteLine(done.Result);
        break;
    }
    Console.WriteLine(done.Exception!.InnerException!.Message);
}
```

```text output
сервер 1
сервер 2
```

```quiz csa-q-282
Что делать, если первая завершившаяся задача упала?
- [x] Убрать её и ждать остальные
- [ ] Считать всё неудачным
- [ ] Бросить остальные задачи
> Ответ ещё может прийти.
```

## Остальные задачи

Проигравшие не останавливаются сами: отмените их токеном и посмотрите, не упали ли они, иначе ошибка потеряется.

## Ограничения

`WhenAny` в цикле на большом списке создаёт много подписок. Для потока результатов есть `Task.WhenEach` в новых версиях .NET.

## Что запомнить

- Первый — не значит успешный.
- Проигравших отменяют и проверяют.
- Результат ждут ещё раз.
