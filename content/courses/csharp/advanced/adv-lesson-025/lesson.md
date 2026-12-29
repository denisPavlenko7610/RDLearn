# Task и несколько ошибок

Ты научишься доставать все сбои из группы задач, а не только первый.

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

`await` пробрасывает только первое исключение. Остальные лежат в `all.Exception.InnerExceptions`. Чтобы получить их все, сохраните задачу `WhenAll` в переменную.

```quiz csa-q-252
Как увидеть все ошибки Task.WhenAll?
- [x] Прочитать InnerExceptions у задачи WhenAll
- [ ] Достаточно catch вокруг await
- [ ] Вызвать Result дважды
> await показывает только первую.
```

## Ограничения

Не блокируйте задачу через `.Result` или `.Wait()` в коде с одним потоком: в браузере это остановит выполнение. Пользуйтесь `await`.

## Что запомнить

- Ошибка задачи приходит на `await`.
- `WhenAll` хранит все ошибки.
- Задачу без ожидания не оставляйте.
