# Проект: система уведомлений

Соберём из знакомых частей систему, которая сообщает о тревоге. И ни разу не отправим ничего настоящего.

## Архив Горизонта

Спутник не ответил, и рассылка остановилась на нём. Радио, стоявшее в списке следующим, о пожаре не узнало.

## Требования

- срочное сообщение идёт во все каналы, обычное — только на панель;
- сбой одного канала не мешает остальным;
- спутник часто отвечает со второй попытки, поэтому ему нужны повторы;
- в проверках ничего не отправляется.

```pairs
Соедини требование и решение.
новый канал без правки рассылки = общий интерфейс IChannel
повтор только для спутника = декоратор поверх канала
кому отправлять = правило-функция, переданная снаружи
проверка без отправки = канал в памяти
> Паттерны выбраны по требованиям. Посредник, фабрика и команды здесь не понадобились.
```

## Каналы и повторы

```csharp run
var satellite = new FlakyChannel(failures: 1);
IChannel reliable = new Retry(satellite, attempts: 3);
reliable.Send("дым");
Console.WriteLine($"попыток: {satellite.Attempts}");

interface IChannel
{
    void Send(string text);
}

class FlakyChannel(int failures) : IChannel
{
    public int Attempts { get; private set; }
    public void Send(string text)
    {
        if (++Attempts <= failures)
            throw new InvalidOperationException("нет связи");
        Console.WriteLine($"спутник: {text}");
    }
}

class Retry(IChannel inner, int attempts) : IChannel
{
    public void Send(string text)
    {
        for (int attempt = 1; ; attempt++)
        {
            try
            {
                inner.Send(text);
                return;
            }
            catch (InvalidOperationException) when (attempt < attempts)
            {
            }
        }
    }
}
```

```text output
спутник: дым
попыток: 2
```

`catch … when` ловит ошибку, только если условие верно. На последней попытке условие ложно, и исключение уходит наружу: повтор не скрывает окончательный отказ. Настоящий повтор ещё и ждёт между попытками.

```quiz dp-q-443
Почему `Retry` — отдельный класс, а не цикл внутри рассылки?
- [x] Повторы нужны одному каналу, и рассылка не должна об этом знать
- [ ] Цикл внутри рассылки не скомпилируется
- [ ] Декоратор отправляет быстрее
> Завтра повторы понадобятся почте: хватит обернуть и её.
```

## Рассылка

```csharp run
using System.Collections.Generic;

var panel = new MemoryChannel();
var radio = new MemoryChannel();
var notifier = new Notifier(new (string, IChannel)[]
{
    ("панель", panel), ("спутник", new BrokenChannel()), ("радио", radio)
});
foreach (string line in notifier.Send("дым в отсеке 3", (name, urgent) => urgent || name == "панель", urgent: true))
    Console.WriteLine(line);
Console.WriteLine($"радио получило: {radio.Sent.Count}");

interface IChannel { void Send(string text); }

class MemoryChannel : IChannel
{
    public List<string> Sent { get; } = new();
    public void Send(string text) => Sent.Add(text);
}

class BrokenChannel : IChannel
{
    public void Send(string text) => throw new InvalidOperationException("нет связи");
}

class Notifier((string Name, IChannel Channel)[] channels)
{
    public List<string> Send(string text, Func<string, bool, bool> rule, bool urgent)
    {
        var log = new List<string>();
        foreach (var (name, channel) in channels)
        {
            if (!rule(name, urgent)) continue;
            try
            {
                channel.Send(text);
                log.Add($"{name}: отправлено");
            }
            catch (InvalidOperationException error)
            {
                log.Add($"{name}: {error.Message}");
            }
        }
        return log;
    }
}
```

```text output
панель: отправлено
спутник: нет связи
радио: отправлено
радио получило: 1
```

```diagram
Notifier | рассылает по правилу
  Send(text)
IChannel <interface> | канал связи
  Send(text)

MemoryChannel | панель и радио
Retry | повторяет до 3 раз | Decorator
  inner
FlakyChannel | спутник, бывает занят
---
Notifier -> IChannel: каждому
MemoryChannel => IChannel
Retry => IChannel
FlakyChannel => IChannel
Retry -> FlakyChannel: ещё раз
---
1. Notifier > IChannel: Рассылка обходит каналы и не различает их.
2. IChannel > MemoryChannel: Панель приняла сразу.
3. IChannel > Retry: Вместо спутника стоит обёртка с повторами.
4. Retry > FlakyChannel: Первая попытка сорвалась, вторая прошла. Рассылка об этом не узнала.
> Повторы живут в обёртке, поэтому включаются для любого канала без правок в `Notifier`.
```

```quiz dp-q-444
Все каналы отказали. Что должна сделать рассылка?
- [x] Сообщить об этом вызывающему: журнал покажет, что не дошло никуда
- [ ] Ничего: каждая ошибка уже обработана
- [ ] Повторять, пока один не ответит
> Сбой одного канала — ожидаемое событие, а отказ всех — авария. Для тревоги такой случай обрабатывают отдельно.
```

## Наблюдение за попытками доставки

В тестовом стенде канал channel уже обработал отправку через обёртку повторов. Первый вызов завершился сбоем, второй прошёл успешно. Сколько попыток должен показать экран диагностики после двух обновлений страницы?

```compare aspnet
return Results.Ok(channel.Attempts);
=== express
return res.json(channel.attempts);
> Вызова send здесь нет. Чтение счётчика не должно создавать дополнительную доставку.
=== fastapi
return channel.attempts
> Проверь, что оба чтения дают 2. Отдельно проверь число успешно доставленных сообщений, которое равно 1.
=== django
return JsonResponse({"value": channel.attempts})
> Подставь тот же тестовый канал при обоих чтениях. Новый экземпляр каждый раз показывал бы ноль.
=== spring
return ResponseEntity.ok(channel.attempts());
> Число попыток относится к конкретному каналу. Если он общий для нескольких отправок, для проверки одной рассылки потребуется отдельный счётчик.
```

```work
Чем это доедет до людей
В настоящем проекте уведомления отправляет отдельный работник из очереди: сервис писем медленный и иногда лежит. Повтор делают с растущей паузой, а у каждого письма есть номер, чтобы не прислать его дважды. И ещё важная кнопка: человек может отписаться, и рассылка обязана это уважать.
```

## Что запомнить

- Каждое решение отвечает на одно требование.
- Сбой канала записывают и идут дальше.
- Канал в памяти показывает, что было бы отправлено.
