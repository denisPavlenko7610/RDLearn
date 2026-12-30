# Отмена: связанные токены

Кнопка «Стоп» ничего не останавливает сама. Она поднимает флаг, а работа должна на него посмотреть.

## Архив Горизонта

Оператор остановил опрос, а обработчик продолжал читать станции ещё минуту.

## Отмена по соглашению

```csharp run
using System.Threading;

using var source = new CancellationTokenSource();
int done = 0;
try
{
    for (int i = 0; i < 10; i++)
    {
        source.Token.ThrowIfCancellationRequested();
        done++;
        if (done == 3)
            source.Cancel();
    }
}
catch (OperationCanceledException)
{
    Console.WriteLine($"отменено после {done}");
}
```

```text output
отменено после 3
```

Токен ничего не прерывает сам. Код проверяет его и сам решает, где остановиться. **Отмена** — это не ошибка, её ловят отдельно.

```quiz csa-q-261
Что происходит после Cancel()?
- [x] Флаг устанавливается, а код должен его проверить
- [ ] Поток принудительно останавливается
- [ ] Метод завершается без проверки
> Отмена в .NET кооперативная.
```

## Связанные токены

```csharp run
using System.Threading;

using var user = new CancellationTokenSource();
using var shutdown = new CancellationTokenSource();
using var linked = CancellationTokenSource.CreateLinkedTokenSource(user.Token, shutdown.Token);
shutdown.Cancel();
Console.WriteLine(linked.IsCancellationRequested);
Console.WriteLine(user.IsCancellationRequested);
```

```text output
True
False
```

Связанный источник отменяется, если отменился любой из родителей. Обратное не работает. Так одна операция слушает и пользователя, и остановку программы.

```quiz csa-q-262
Что случится с родительским токеном, если отменить связанный?
- [x] Ничего
- [ ] Он тоже отменится
- [ ] Отменятся все токены программы
> Связь односторонняя.
```

## Уведомление об отмене

```csharp run
using System.Threading;

using var source = new CancellationTokenSource();
using var registration = source.Token.Register(() => Console.WriteLine("закрываю соединение"));
source.Cancel();
```

```text output
закрываю соединение
```

`Register` подписывает действие на отмену. Регистрацию освобождают, чтобы не держать объекты.

```bug csa-q-263
После нажатия «Стоп» опрос продолжается. Какая строка мешает?
---
async Task Poll(CancellationToken token)
{
    foreach (string station in stations)
    {
        await ReadAsync(station, CancellationToken.None); <-
    }
}
> Токен получили и не передали дальше. `CancellationToken.None` означает «не отменять никогда». Нужно `ReadAsync(station, token)`.
```

## Ограничения

Отмена по времени через `CancelAfter` опирается на таймер, а на сайте настоящего ожидания нет. Передавай токен во все методы, которые могут работать долго.

```work
Два таймера на одну просьбу
У запроса есть срок, и у каждого шага внутри свой. Связанный токен складывает их: сработает тот, кто раньше. Забывают одно: сам источник тоже закрывают, через `using`. Иначе за день работы сервера накопятся тысячи подписок.
```

## Что запомнить

- Код сам проверяет токен.
- Связанный токен слушает нескольких.
- Отмена — отдельный исход, а не сбой.
