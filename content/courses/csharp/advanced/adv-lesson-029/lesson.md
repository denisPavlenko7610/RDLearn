# IAsyncEnumerable: поток телеметрии

Ты научишься читать асинхронный поток по одному элементу.

## Архив Горизонта

Чтобы увидеть первые показания, программа ждала, пока придут все.

## await foreach

```csharp run
using System.Collections.Generic;
using System.Threading.Tasks;

await foreach (var value in Read())
    Console.WriteLine(value);

static async IAsyncEnumerable<int> Read()
{
    for (int i = 1; i <= 3; i++)
    {
        await Task.CompletedTask;
        yield return i * 10;
    }
}
```

```text output
10
20
30
```

Асинхронный итератор соединяет `await` и `yield`. Потребитель получает элемент, как только он готов.

```quiz csa-q-291
Чем IAsyncEnumerable<T> отличается от Task<List<T>>?
- [x] Элементы приходят по одному
- [ ] Он быстрее сортирует
- [ ] Он хранит всё в памяти
> Список надо дождаться целиком.
```

## Отмена в потоке

```csharp run
using System.Collections.Generic;
using System.Runtime.CompilerServices;
using System.Threading;
using System.Threading.Tasks;

using var source = new CancellationTokenSource();
try
{
    await foreach (var value in Read().WithCancellation(source.Token))
    {
        Console.WriteLine(value);
        if (value == 2)
            source.Cancel();
    }
}
catch (OperationCanceledException)
{
    Console.WriteLine("остановлено");
}

static async IAsyncEnumerable<int> Read([EnumeratorCancellation] CancellationToken token = default)
{
    for (int i = 1; i <= 5; i++)
    {
        token.ThrowIfCancellationRequested();
        await Task.CompletedTask;
        yield return i;
    }
}
```

```text output
1
2
остановлено
```

`WithCancellation` передаёт токен в итератор через параметр с `[EnumeratorCancellation]`.

```quiz csa-q-292
Как передать токен в асинхронный итератор из await foreach?
- [x] WithCancellation и параметр с EnumeratorCancellation
- [ ] Переменной вне метода
- [ ] Это невозможно
> Атрибут связывает переданный токен с параметром.
```

## Ограничения

Поток читают один раз: повторное перечисление заново выполнит источник. Обращения к сети в цикле могут быть медленными, их объединяют пачками.

## Что запомнить

- `await foreach` читает по одному.
- Токен передают через `WithCancellation`.
- Всё в список складывать не нужно.
