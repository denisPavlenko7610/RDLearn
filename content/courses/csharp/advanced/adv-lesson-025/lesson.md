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

Не блокируй задачу через `.Result` или `.Wait()` в коде с одним потоком: в браузере это остановит выполнение. Пользуйся `await`.

```work
Все ошибки, а не первая
Из двадцати файлов не загрузились три, а в журнале один. `await` показал первую ошибку, остальные остались внутри задачи. Для отчёта человеку собирают итог по каждому файлу. И тогда повторить можно только упавшие.
```

## Что запомнить

- Ошибка задачи приходит на `await`.
- `WhenAll` хранит все ошибки.
- Задачу без ожидания не оставляют.
