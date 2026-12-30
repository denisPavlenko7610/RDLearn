# WhenAny: первый ответ и остальные

Запрос ушёл на два сервера сразу. Берём тот ответ, что пришёл раньше, но не забываем о втором.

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

Цикл с `WhenAny` каждый раз заново подписывается на все оставшиеся задачи. В .NET 9 для этого появился `Task.WhenEach`: он отдаёт задачи по мере завершения.

```csharp run
using System.Threading.Tasks;

var tasks = new[]
{
    Task.FromException<string>(new InvalidOperationException("сервер 1")),
    Task.FromResult("сервер 2")
};
await foreach (var done in Task.WhenEach(tasks))
    Console.WriteLine(done.IsCompletedSuccessfully ? $"ответ: {done.Result}" : "сбой");
```

```text output
сбой
ответ: сервер 2
```

```order csa-q-283
Запрос отправлен на два сервера, быстрый ответил. Что дальше?
1. убедиться, что первая задача завершилась успешно
2. взять её результат
3. отменить вторую через токен
4. дождаться второй и посмотреть на её исключение
> Без последнего шага ошибка медленного сервера останется незамеченной.
```

## Остальные задачи

Проигравшие не останавливаются сами: отмени их токеном и посмотри, не упали ли они, иначе ошибка потеряется.

## Ограничения

`WhenAny` в цикле на тысяче задач делает около полумиллиона подписок. Для больших списков бери `Task.WhenEach`.

```work
Второй шанс, а не гонка
Приём из больших сервисов: если ответ не пришёл за обычное время, посылают второй запрос и берут первый ответ. Называется **hedging**. Хвост медленных ответов исчезает, а лишней нагрузки пара процентов. Но только для чтения: оплату дважды не посылают.
```

## Что запомнить

- Первый — не значит успешный.
- Проигравших отменяют и проверяют.
- Результат ждут ещё раз.
