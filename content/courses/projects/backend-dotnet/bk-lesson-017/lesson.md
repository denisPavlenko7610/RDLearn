# Повторить, подождать, сдаться

Получатель молчит. Сейчас мы стучимся к нему раз в минуту, вечно, и один молчун задерживает остальных. Сделаем повторы, за которые не стыдно: всё реже, со случайностью, с уважением к просьбе «подожди» и с честным концом.

## Архив Горизонта

Кай вызывал диспетчера, а линия была перегружена. Он нажал кнопку ещё раз. И ещё. Сорок машинистов делали то же самое, и линия не освободилась до вечера.

Диспетчер потом сказал: «Если бы каждый подождал и позвонил реже, я бы ответил всем за десять минут».

## Почему нельзя просто повторять

Представь: чужой сервис упал под нагрузкой и поднимается. Тысяча клиентов повторяет запрос каждую секунду. Едва он ожил, на него обрушилось всё сразу, и он упал снова. Это называют **штормом повторов**: лекарство добивает больного.

Помогают три правила. **Реже с каждым разом**: пауза растёт в несколько раз, это экспоненциальная задержка. **С разбросом**: к паузе добавляют случайность, иначе тысяча клиентов, упавших вместе, и вернутся вместе. **С потолком и концом**: пауза не растёт бесконечно, а попытки когда-нибудь кончаются.

```csharp run
using System.Linq;

var random = new Random(7);
double pause = 10;
double total = 0;

for (int attempt = 1; attempt <= 8; attempt++)
{
    double real = pause * (0.8 + random.NextDouble() * 0.4);
    total += real;
    string shown = real < 60 ? $"{real:F0} с" : $"{real / 60:F0} мин";
    Console.WriteLine($"после попытки {attempt} ждём {shown}, всего прошло {total / 60:F0} мин");
    pause = Math.Min(pause * 3, 3600);
}
```

```text output
после попытки 1 ждём 10 с, всего прошло 0 мин
после попытки 2 ждём 34 с, всего прошло 1 мин
после попытки 3 ждём 2 мин, всего прошло 2 мин
после попытки 4 ждём 4 мин, всего прошло 6 мин
после попытки 5 ждём 13 мин, всего прошло 19 мин
после попытки 6 ждём 43 мин, всего прошло 62 мин
после попытки 7 ждём 49 мин, всего прошло 111 мин
после попытки 8 ждём 71 мин, всего прошло 182 мин
```

Первые повторы быстрые: большинство сбоев длится секунды. Потом мы всё терпеливее, и за сутки набирается всего пара десятков попыток вместо полутора тысяч.

```quiz bk-q-171
Зачем к паузе добавляют случайность?
- [ ] Чтобы запутать получателя
- [x] Чтобы клиенты, у которых сбой случился в один миг, не вернулись в один миг
- [ ] Чтобы пауза была короче
> Без разброса волны запросов приходят строем: через 10 секунд, через 30, через 90. Разброс превращает волну в ровный поток.
```

## Правило в Core

Расчёт паузы не знает ни о базе, ни о Telegram. Значит, ему место рядом с остальными правилами. Случайность передаём **снаружи** числом от нуля до единицы: тогда тест сам решает, что выпадет.

```csharp file src/Beacon.Core/RetryPolicy.cs
namespace Beacon.Core;

/// <summary>When to try again: soon at first, then less and less often, and one day never.</summary>
public static class RetryPolicy
{
    public static readonly TimeSpan GiveUpAfter = TimeSpan.FromDays(1);

    private static readonly TimeSpan First = TimeSpan.FromSeconds(10);
    private static readonly TimeSpan Longest = TimeSpan.FromHours(1);

    /// <param name="attempts">How many attempts have already failed, at least one.</param>
    /// <param name="asked">How long the receiver asked us to wait, if it did.</param>
    /// <param name="chance">From 0 to 1. Spreads the attempts of those who failed together.</param>
    public static TimeSpan Pause(int attempts, TimeSpan? asked, double chance)
    {
        double grown = First.TotalSeconds * Math.Pow(3, Math.Min(attempts, 20) - 1);
        var pause = TimeSpan.FromSeconds(Math.Min(grown, Longest.TotalSeconds) * (0.8 + 0.4 * chance));
        return asked > pause ? asked.Value : pause;
    }
}
```

Мелочь, на которой падают: `Math.Pow(3, attempts)` при сотой попытке — число с сорока семью нулями, и `TimeSpan.FromSeconds` от него бросит исключение. Поэтому показатель ограничен. Ошибка проявилась бы через неделю после выпуска, в самом старом сообщении.

```csharp file tests/Beacon.Tests/RetryPolicyTests.cs
using Beacon.Core;

namespace Beacon.Tests;

public sealed class RetryPolicyTests
{
    [Theory]
    [InlineData(1, 10)]
    [InlineData(2, 30)]
    [InlineData(3, 90)]
    [InlineData(6, 2430)]
    [InlineData(7, 3600)]
    [InlineData(1000, 3600)]
    public void The_pause_grows_three_times_up_to_an_hour(int attempts, int seconds) =>
        Assert.Equal(seconds, RetryPolicy.Pause(attempts, asked: null, chance: 0.5).TotalSeconds, precision: 3);

    [Fact]
    public void Chance_moves_the_pause_a_little_both_ways()
    {
        Assert.Equal(8, RetryPolicy.Pause(1, null, chance: 0).TotalSeconds, precision: 3);
        Assert.Equal(12, RetryPolicy.Pause(1, null, chance: 1).TotalSeconds, precision: 3);
    }

    [Fact]
    public void A_request_to_wait_longer_is_respected()
    {
        Assert.Equal(TimeSpan.FromMinutes(5), RetryPolicy.Pause(1, TimeSpan.FromMinutes(5), 0.5));
        Assert.Equal(10, RetryPolicy.Pause(1, TimeSpan.FromSeconds(1), 0.5).TotalSeconds, precision: 3);
    }
}
```

```predict bk-q-172
Пауза утраивается от десяти секунд, но не больше ста. Какой будет четвёртая?
---
using System.Linq;

int pause = 10;
for (int attempt = 1; attempt < 4; attempt++)
    pause = Math.Min(pause * 3, 100);
Console.WriteLine(pause);
= 100
> 10, 30, 90, а дальше потолок. Без него десятая пауза длилась бы больше двух суток.
```

## Не всякую ошибку повторяют

Ошибки делятся на два вида, и путать их дорого.

**Временные**: нет связи, код 500, код 503, «слишком много запросов» 429. Попробуй позже, может получиться.

**Безнадёжные**: бота выгнали из чата, адреса не существует, запрос составлен неверно. Повторять бессмысленно: сотая попытка закончится так же. Здесь нужен человек, и чем раньше он узнает, тем лучше.

А код 429 часто приходит вместе с просьбой: «подожди 30 секунд», в заголовке `Retry-After` или, у Telegram, прямо в теле ответа. Просьбу выполняют. Кто её игнорирует, того блокируют совсем.

```csharp file src/Beacon/Notifications/IMessenger.cs
namespace Beacon.Notifications;

/// <param name="Problem">Why the message did not arrive; empty when it did.</param>
/// <param name="IsHopeless">Another attempt will end the same way: a person has to change something.</param>
/// <param name="RetryAfter">The receiver asked to wait this long.</param>
public sealed record Delivery(string? Problem = null, bool IsHopeless = false, TimeSpan? RetryAfter = null);

/// <summary>Knows how to reach one kind of channel.</summary>
public interface IMessenger
{
    ChannelKind Kind { get; }

    Task<Delivery> Send(Channel channel, Message message, CancellationToken cancel);
}
```

```pairs bk-q-173
Повторять или звать человека?
503, сервис на обслуживании = повторять
429 с Retry-After = повторять, но не раньше, чем просят
403, бота удалили из группы = звать человека
410, такого адреса больше нет = тоже звать: сам он не вернётся
> Вопрос всегда один: изменится ли ответ, если просто подождать?
```

```csharp change src/Beacon/Notifications/TelegramMessenger.cs
+using System.Globalization;
 using System.Net;
+using System.Text.Json;
 using Microsoft.Extensions.Options;
```

```csharp change src/Beacon/Notifications/TelegramMessenger.cs
             HttpStatusCode.OK => new Delivery(),
             HttpStatusCode.Unauthorized => new Delivery("Telegram не узнаёт токен бота."),
             HttpStatusCode.BadRequest or HttpStatusCode.Forbidden =>
-                new Delivery("Telegram не пускает бота в этот чат: проверьте номер и добавьте бота в группу."),
+                new Delivery(
+                    "Telegram не пускает бота в этот чат: проверьте номер и добавьте бота в группу.",
+                    IsHopeless: true),
+            HttpStatusCode.TooManyRequests =>
+                new Delivery("Telegram просит писать реже.", RetryAfter: await ReadPause(response, cancel)),
             _ => new Delivery($"Telegram ответил кодом {(int)response.StatusCode}."),
         };
     }
+
+    /// <summary>Telegram puts the pause into the body: {"parameters":{"retry_after":30}}.</summary>
+    private static async Task<TimeSpan?> ReadPause(HttpResponseMessage response, CancellationToken cancel)
+    {
+        var text = await response.Content.ReadAsStringAsync(cancel);
+        try
+        {
+            var seconds = JsonDocument.Parse(text).RootElement.GetProperty("parameters").GetProperty("retry_after").GetInt32();
+            return TimeSpan.FromSeconds(seconds);
+        }
+        catch (Exception error) when (error is JsonException or KeyNotFoundException or InvalidOperationException)
+        {
+            return null;
+        }
+    }
 }
```

Неверный токен мы не считаем безнадёжным: это настройка сервера, владелец канала тут ни при чём. Поправят токен, и всё накопленное уйдёт.

```csharp change src/Beacon/Notifications/WebhookMessenger.cs
+using System.Net;
 using System.Net.Mime;
```

```csharp change src/Beacon/Notifications/WebhookMessenger.cs
         return response.IsSuccessStatusCode
             ? new Delivery()
-            : new Delivery($"Получатель ответил кодом {(int)response.StatusCode}.");
+            : new Delivery(
+                $"Получатель ответил кодом {(int)response.StatusCode}.",
+                IsHopeless: response.StatusCode is HttpStatusCode.NotFound or HttpStatusCode.Gone,
+                RetryAfter: response.Headers.RetryAfter?.Delta);
     }
```

## Порядок и соседи

С растущими паузами появляется новая беда. «Сломалось» не дошло и ждёт пять минут. Тем временем сайт ожил, «снова работает» создано только что и уходит **сразу**. Человек получает сначала «ожил», а потом «сломался», и едет чинить исправное.

Поэтому внутри одного канала сообщения идут строго по очереди: пока старшее ждёт повтора, младшее не трогаем. Плата понятна: одно застрявшее держит весь канал. Для тревог это правильный выбор, порядок здесь важнее скорости.

А вот **разные** каналы друг друга держать не должны. Молчащий вебхук, у которого каждая попытка длится десять секунд, не повод задерживать Telegram. Каналы обслуживаем одновременно, внутри канала идём по порядку. Такое разделение называют переборками, bulkhead, как на корабле: пробоина топит один отсек.

```diagram
Очередь <data> | записки обоих каналов
Telegram <step> | 1, 2, 3 по порядку
Вебхук <step> | 1 ждёт, 2 и 3 за ней
---
Очередь -> Telegram: свой отсек
Очередь -> Вебхук: свой отсек
> Вебхук застрял, Telegram этого даже не заметил.
```

```csharp change src/Beacon/Notifications/Message.cs
     public DateTimeOffset? SentAt { get; set; }
+
+    /// <summary>Nobody will try again until a person asks for it.</summary>
+    public DateTimeOffset? GaveUpAt { get; set; }
+
     public string? LastProblem { get; set; }
```

```csharp change src/Beacon/Notifications/Message.cs
-        message.HasIndex(m => m.NextAttemptAt).HasFilter("sent_at IS NULL");
+        message.HasIndex(m => new { m.ChannelId, m.Id }).HasFilter("sent_at IS NULL AND gave_up_at IS NULL");
```

```csharp file src/Beacon/Notifications/MessageRelay.cs
using Beacon.Core;
using Beacon.Data;
using Microsoft.EntityFrameworkCore;

namespace Beacon.Notifications;

/// <summary>
/// Takes notes out of the outbox and sends them. A note may arrive twice, but it is never lost silently.
/// Notes of one channel go strictly one after another; channels do not wait for each other.
/// </summary>
public sealed class MessageRelay(IServiceScopeFactory scopes, TimeProvider time, ILogger<MessageRelay> log)
{
    private static readonly TimeSpan Lease = TimeSpan.FromMinutes(1);
    private static readonly TimeSpan Patience = TimeSpan.FromSeconds(10);

    /// <returns>How many notes were taken.</returns>
    public async Task<int> SendDue(CancellationToken cancel)
    {
        var claims = await Claim(cancel);
        await Parallel.ForEachAsync(claims, cancel, async (id, stop) =>
        {
            try
            {
                await Deliver(id, stop);
            }
            catch (Exception error) when (!stop.IsCancellationRequested)
            {
                log.LogError(error, "Could not handle message {MessageId}", id);
            }
        });
        return claims.Count;
    }

    /// <summary>Only the oldest waiting note of every channel: "it works again" must not overtake "it is down".</summary>
    private async Task<List<Guid>> Claim(CancellationToken cancel)
    {
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<BeaconDb>();
        var now = time.GetUtcNow();
        return await db.Database.SqlQuery<Guid>($"""
            WITH due AS MATERIALIZED (
                SELECT id FROM messages AS message
                WHERE sent_at IS NULL AND gave_up_at IS NULL AND next_attempt_at <= {now}
                    AND NOT EXISTS (
                        SELECT 1 FROM messages AS older
                        WHERE older.channel_id = message.channel_id AND older.id < message.id
                            AND older.sent_at IS NULL AND older.gave_up_at IS NULL)
                LIMIT 50
                FOR UPDATE SKIP LOCKED
            )
            UPDATE messages SET next_attempt_at = {now + Lease}, attempts = attempts + 1
            FROM due WHERE messages.id = due.id
            RETURNING messages.id
            """).ToListAsync(cancel);
    }

    private async Task Deliver(Guid id, CancellationToken cancel)
    {
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<BeaconDb>();
        var message = await db.Messages.Include(m => m.Channel).SingleOrDefaultAsync(m => m.Id == id, cancel);
        if (message is null)
            return;

        var messenger = scope.ServiceProvider.GetServices<IMessenger>().Single(m => m.Kind == message.Channel!.Kind);
        var delivery = await Send(messenger, message, cancel);

        var now = time.GetUtcNow();
        message.LastProblem = delivery.Problem;
        if (delivery.Problem is null)
        {
            message.SentAt = now;
        }
        else if (delivery.IsHopeless || now - message.CreatedAt > RetryPolicy.GiveUpAfter)
        {
            message.GaveUpAt = now;
            log.LogError("Gave up on message {MessageId}: {Problem}", id, delivery.Problem);
        }
        else
        {
            message.NextAttemptAt = now + RetryPolicy.Pause(message.Attempts, delivery.RetryAfter, Random.Shared.NextDouble());
        }
        await db.SaveChangesAsync(cancel);
    }

    private async Task<Delivery> Send(IMessenger messenger, Message message, CancellationToken cancel)
    {
        using var timeout = new CancellationTokenSource(Patience, time);
        using var either = CancellationTokenSource.CreateLinkedTokenSource(cancel, timeout.Token);
        try
        {
            return await messenger.Send(message.Channel!, message, either.Token);
        }
        catch (Exception error) when (!cancel.IsCancellationRequested)
        {
            log.LogWarning(error, "Message {MessageId} did not go out", message.Id);
            return new Delivery("Получатель не отвечает.");
        }
    }
}
```

Берём **только самую старую** записку каждого канала, об этом говорит `NOT EXISTS`. Сортировать больше нечего, порядок обеспечен самим запросом. А раз из канала одновременно берётся одна записка, разные каналы можно спокойно обслуживать параллельно.

Работник вызывает `SendDue` снова и снова, пока есть что брать, поэтому «сломалось» и «ожило» уйдут подряд за одну секунду.

```bug bk-q-174
«Снова работает» приходит раньше, чем «сломалось». Чего не хватает запросу?
---
SELECT id FROM messages AS message
WHERE sent_at IS NULL AND next_attempt_at <= now()  <-
LIMIT 50
> Старшая записка ждёт повтора, и её `next_attempt_at` в будущем, а младшая готова. Нужна проверка, что старших неотправленных нет.
```

## Сдались — скажи

Через сутки мы перестаём пытаться. Главное теперь — чтобы это не осталось тайной. Дадим список несостоявшихся сообщений и кнопку «попробовать ещё раз». Место, куда складывают то, что не удалось, называют **очередью мёртвых писем**, dead letter queue, и за ней обязательно кто-то смотрит.

```csharp file src/Beacon/Notifications/MessageEndpoints.cs
using Beacon.Data;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace Beacon.Notifications;

public sealed record MessageView(
    Guid Id,
    string Channel,
    string Event,
    string Site,
    DateTimeOffset CreatedAt,
    int Attempts,
    string? Problem,
    bool GaveUp);

public static class MessageEndpoints
{
    public static void MapMessages(this IEndpointRouteBuilder routes)
    {
        var messages = routes.MapGroup("/api/messages").WithTags("Messages");
        messages.MapGet("/stuck", Stuck);
        messages.MapPost("/{id:guid}/retry", Retry);
    }

    /// <summary>Everything that has not arrived: both what still waits and what we have given up on.</summary>
    private static async Task<List<MessageView>> Stuck(BeaconDb db, CancellationToken cancel) =>
        await db.Messages
            .Where(message => message.SentAt == null && message.LastProblem != null)
            .OrderByDescending(message => message.Id)
            .Take(100)
            .Select(message => new MessageView(
                message.Id,
                message.Channel!.Name,
                message.Alert.Event,
                message.Alert.Site,
                message.CreatedAt,
                message.Attempts,
                message.LastProblem,
                message.GaveUpAt != null))
            .ToListAsync(cancel);

    private static async Task<Results<Accepted, NotFound>> Retry(
        Guid id,
        BeaconDb db,
        TimeProvider time,
        CancellationToken cancel)
    {
        var now = time.GetUtcNow();
        int changed = await db.Messages
            .Where(message => message.Id == id && message.SentAt == null)
            .ExecuteUpdateAsync(
                set => set
                    .SetProperty(message => message.GaveUpAt, (DateTimeOffset?)null)
                    .SetProperty(message => message.NextAttemptAt, now),
                cancel);
        return changed > 0 ? TypedResults.Accepted((string?)null) : TypedResults.NotFound();
    }
}
```

Код 202, `Accepted`, честнее, чем 200: просьбу приняли, но сделана она будет чуть позже. Отправляет по-прежнему только почтальон, и второго пути наружу в сервисе нет.

```csharp change src/Beacon/Program.cs
 app.MapChannels();
+app.MapMessages();
```

```bash
dotnet ef migrations add Retries --project src/Beacon --output-dir Data/Migrations
```

Обнови тесты ящика: паузы теперь другие, и появились новые обещания.

```csharp change tests/Beacon.Tests/OutboxTests.cs
         await BreakAndRepair();
-        await Send();
-        await Send();
+        await SendAll();
 
         Assert.Equal(["down Табло", "up Табло"], _messenger.Received);
     }
 
     [Fact]
-    public async Task A_note_waits_until_the_receiver_is_back()
+    public async Task Notes_wait_until_the_receiver_is_back_and_keep_their_order()
     {
         _messenger.IsDown = true;
         await BreakAndRepair();
-        await Send();
+        await SendAll();
         Assert.Empty(_messenger.Received);
 
         _messenger.IsDown = false;
-        _app.Time.Advance(TimeSpan.FromMinutes(1));
-        await Send();
+        await SendAll();
+        Assert.Empty(_messenger.Received);
+
+        _app.Time.Advance(TimeSpan.FromSeconds(13));
+        await SendAll();
 
         Assert.Equal(["down Табло", "up Табло"], _messenger.Received);
-        Assert.All(await Messages(), message => Assert.Equal(2, message.Attempts));
+        Assert.Equal([2, 1], (await Messages()).Select(message => message.Attempts));
     }
 
     [Fact]
     public async Task Two_postmen_do_not_bring_the_same_note()
     {
         await BreakAndRepair();
 
-        await Task.WhenAll(Send(), Send(), Send());
+        await Task.WhenAll(SendAll(), SendAll(), SendAll());
 
         Assert.Equal(2, _messenger.Received.Count);
     }
 
+    [Fact]
+    public async Task After_a_day_we_give_up_and_a_person_may_ask_to_try_again()
+    {
+        _messenger.IsDown = true;
+        await BreakAndRepair();
+        for (int hour = 0; hour < 27; hour++)
+        {
+            await SendAll();
+            _app.Time.Advance(TimeSpan.FromHours(1.3));
+        }
+
+        var client = _app.CreateClient();
+        var stuck = await client.GetFromJsonAsync<List<MessageView>>("/api/messages/stuck", _cancel);
+        Assert.All(stuck!, message => Assert.True(message.GaveUp));
+        Assert.Equal(["up", "down"], stuck!.Select(message => message.Event));
+
+        _messenger.IsDown = false;
+        await client.PostAsync($"/api/messages/{stuck![1].Id}/retry", null, _cancel);
+        await SendAll();
+        Assert.Equal(["down Табло"], _messenger.Received);
+    }
+
+    [Fact]
+    public async Task A_hopeless_answer_is_not_repeated()
+    {
+        _messenger.Answer = new Delivery("Чата больше нет.", IsHopeless: true);
+        await BreakAndRepair();
+
+        await SendAll();
+
+        Assert.All(await Messages(), message => Assert.Equal(1, message.Attempts));
+        Assert.All(await Messages(), message => Assert.NotNull(message.GaveUpAt));
+    }
+
     private async Task BreakAndRepair()
```

```csharp change tests/Beacon.Tests/OutboxTests.cs
-    private Task<int> Send() => _app.Services.GetRequiredService<MessageRelay>().SendDue(_cancel);
+    private async Task SendAll()
+    {
+        var relay = _app.Services.GetRequiredService<MessageRelay>();
+        while (await relay.SendDue(_cancel) > 0)
+        {
+        }
+    }
 
-    private Task<List<Message>> Messages() => _app.Read(db => db.Messages.AsNoTracking().ToListAsync(_cancel));
+    private Task<List<Message>> Messages() =>
+        _app.Read(db => db.Messages.AsNoTracking().OrderBy(message => message.Id).ToListAsync(_cancel));
```

```csharp change tests/Beacon.Tests/OutboxTests.cs
         public bool IsDown { get; set; }
 
+        public Delivery Answer { get; set; } = new();
+
         public IReadOnlyList<string> Received => _received;
```

```csharp change tests/Beacon.Tests/OutboxTests.cs
             lock (_lock)
                 _received.Add($"{message.Alert.Event} {message.Alert.Site}");
-            return Task.FromResult(new Delivery());
+            return Task.FromResult(Answer);
```

```csharp change tests/Beacon.Tests/OutboxTests.cs
+using System.Net.Http.Json;
 using Beacon.Notifications;
```

```quiz bk-q-175
Очередь мёртвых писем завели, а смотреть на неё некому. Что получилось?
- [ ] Надёжная система
- [x] Аккуратный способ терять сообщения
- [ ] Резервная копия
> Поэтому дальше в проекте её размер станет числом на графике, и рост вызовет тревогу.
```

## Предохранитель

Есть ещё один приём, о котором спросят: **автоматический выключатель**, circuit breaker. Если сосед провалил десять запросов подряд, на минуту перестаём к нему ходить совсем и отвечаем отказом сразу. Потом пробуем один раз: ответил — включаем обратно.

Нужен ли он нам? У почтальона уже есть растущие паузы и свой отсек на канал, и запрос человека никого не ждёт. Предохранитель нужен там, где на соседа **смотрит живой запрос**: страница не должна по десять секунд ждать мёртвый сервис. В .NET всё это есть готовым: пакет `Microsoft.Extensions.Http.Resilience` добавляет к `HttpClient` повторы, ограничение времени и выключатель одной строкой.

Почему мы не взяли его здесь? Он повторяет **внутри одного запроса**, пока сервис жив. Нам нужны повторы часами, через перезапуски, а такие живут только в базе.

```pairs bk-q-176
Какой приём от чего спасает?
Растущая пауза = добиваем того, кто пытается подняться
Разброс = все возвращаются одновременно
Переборки = один больной задерживает здоровых
Автоматический выключатель = люди ждут ответа от мёртвого соседа
> На собеседовании назови приём и беду, от которой он лечит. Название без беды ничего не стоит.
```

```order bk-q-177
Вебхук молчит сутки. Что с сообщением?
1. Попытка, потом пауза около десяти секунд
2. Паузы растут втрое, пока не дойдут до часа
3. Каждый час ещё по попытке
4. Прошли сутки: ставим gave_up_at и пишем в журнал
5. Владелец видит его в списке и нажимает «ещё раз»
> Ни на одном шаге сообщение не исчезло молча.
```

## Часть готова

Уведомления доведены до конца: не теряются, не путают порядок, не добивают соседей и честно сдаются. Для портфолио это, пожалуй, самая сильная часть проекта: о ней можно говорить полчаса.

```bash
dotnet test
git add .
git commit -m "Send notifications through an outbox with retries"
```

```quiz bk-q-178
Собеседующий: «Расскажите о самом интересном месте проекта». Что рассказать об уведомлениях?
- [ ] Что бот умеет писать в Telegram
- [x] Беду, решение и цену: запись и отправка не в одной транзакции, поэтому ящик, повторы с паузой и порядок внутри канала, а цена — возможный повтор, который получатель узнаёт по номеру
- [ ] Сколько там классов
> Беда, решение, цена. По этой схеме можно рассказать о любом месте проекта.
```

## В реальной разработке

```work
Повторы, которые умножились
Сервис А повторял запрос к Б три раза, Б — к В три раза, В — к базе три раза. Одна медленная база получила двадцать семь запросов вместо одного и легла окончательно. Повторы ставят на **одном** уровне, обычно на самом верхнем, а остальные просто честно говорят «не вышло».
> Увидев повторы в коде, проверь, не повторяет ли тот, кто тебя вызвал.
```

## Что запомнить

- Пауза растёт, имеет потолок и случайный разброс.
- Просьбу `Retry-After` выполняют.
- Временную ошибку повторяют, о безнадёжной говорят человеку сразу.
- Порядок внутри получателя, независимость между получателями.
- Сдаваться можно, молчать об этом нельзя: у мёртвых писем должен быть читатель.
- Повторы ставят на одном уровне, иначе они перемножаются.
