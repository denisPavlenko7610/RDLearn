# Ящик исходящих

Инцидент записан. Осталось сказать людям. Кажется, что это одна строка кода, но именно здесь теряются сообщения в девяти проектах из десяти. Сегодня построим трубу, в которой теряться негде.

## Архив Горизонта

Мира записала в журнал «сообщить на вокзал» и побежала звонить. По дороге её окликнули, а потом в журнале стояла запись, но никто не позвонил. В другой раз она сначала позвонила, а записать забыла, и сменщик позвонил ещё раз.

Теперь на столе стоит ящик. Кладёшь записку вместе с записью в журнале. А звонит тот, кто дежурит у ящика.

## Два действия, которые нельзя разорвать

Когда открывается инцидент, нужно сделать две вещи: записать в базу и отправить сообщение. Транзакция объединяет записи **в базе**, а отправка идёт наружу, и включить её в транзакцию нельзя. Посмотрим, что бывает.

**Сначала сохранить, потом отправить.** Сохранили, и тут сервис перезапустили. Инцидент есть, сообщения нет, и никто об этом не узнает: автомат уже в состоянии «тревога» и второй раз не крикнет.

**Сначала отправить, потом сохранить.** Отправили, а база не приняла запись: оборвалась связь. Человека разбудили из-за поломки, которой в журнале нет. Через двадцать секунд всё повторится.

```predict bk-q-151
Сервис падает между двумя действиями. Что останется?
---
using System.Linq;

foreach (var order in new[] { "сохранить,отправить", "отправить,сохранить" })
{
    var done = order.Split(',').Take(1);
    Console.WriteLine($"{string.Join("", done)} без второго");
}
= сохранить без второго
= отправить без второго
> В первом случае люди не узнают о поломке, во втором узнают о несуществующей. Хорошего порядка нет, нужен другой способ.
```

Способ такой: **не отправлять** в этот момент вообще. Вместо отправки кладём в базу строку «нужно отправить вот это». Она лежит в соседней таблице и записывается той же транзакцией, что инцидент. Либо есть и поломка, и записка, либо нет ни того ни другого. А отдельный работник ходит по таблице и отправляет. Приём называется **transactional outbox**, ящик исходящих, и на собеседованиях по распределённым системам спрашивают о нём почти всегда.

```diagram
Проверка <class> | открывает инцидент | CheckRunner
База <data> | одна транзакция | incidents и messages
Почтальон <class> | берёт и отправляет | MessageRelay

Telegram <step> | может не ответить | внешний мир
---
Проверка -> База: инцидент и записка вместе
Почтальон -> База: что отправить?
Почтальон -> Telegram: отправляет
> Проверка ничего не знает о Telegram. Он может лежать весь день, и на проверках это не отразится.
```

```quiz bk-q-152
Почтальон отправил сообщение и погиб, не успев отметить «отправлено». Что будет?
- [ ] Сообщение потеряется
- [x] Другой почтальон отправит его ещё раз
- [ ] Инцидент откроется заново
> Мы получили «хотя бы один раз». Редкий повтор лучше потери: дважды сказанное «сломалось» неприятно, а несказанное дорого. Как помочь получателю узнать повтор, разберём в следующем уроке.
```

## Куда писать

**Канал** — это место, куда уходят сообщения: чат в Telegram или адрес чужой программы. У разных каналов разный способ отправки, но почтальону всё равно, поэтому способ прячем за интерфейсом.

```csharp file src/Beacon/Notifications/Channel.cs
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Beacon.Notifications;

public enum ChannelKind
{
    Telegram,
    Webhook,
}

/// <summary>A place where people or programs learn about incidents.</summary>
public sealed class Channel
{
    public const int MaxName = 100;
    public const int MaxTarget = 2000;

    public Guid Id { get; init; } = Guid.CreateVersion7();
    public required string Name { get; set; }
    public required ChannelKind Kind { get; init; }

    /// <summary>A chat number for Telegram, an address for a webhook.</summary>
    public required string Target { get; init; }

    /// <summary>Signs webhooks, so that the receiver can tell us from a stranger.</summary>
    public required string Secret { get; init; }
}

public sealed class ChannelTable : IEntityTypeConfiguration<Channel>
{
    public void Configure(EntityTypeBuilder<Channel> channel)
    {
        channel.Property(c => c.Name).HasMaxLength(Channel.MaxName);
        channel.Property(c => c.Kind).HasConversion<string>().HasMaxLength(20);
        channel.Property(c => c.Target).HasMaxLength(Channel.MaxTarget);
        channel.Property(c => c.Secret).HasMaxLength(100);
    }
}
```

`HasConversion<string>` хранит вид канала словом. С числом кто-нибудь однажды вставит новый вид в середину перечисления, и все старые каналы сменят смысл. А ещё слово читается глазами прямо в базе.

## Записка

Записка хранит всё, что нужно для отправки: кому, что случилось и сколько раз пробовали. Содержание кладём **снимком** в JSON. Если завтра сайт переименуют или удалят, сообщение всё равно расскажет о том, что было.

```csharp file src/Beacon/Notifications/Message.cs
using Beacon.Incidents;
using Beacon.Sites;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Beacon.Notifications;

/// <summary>What has happened, as it was at that moment. Receives the same words even if the site is renamed later.</summary>
public sealed record Alert(
    string Event,
    Guid IncidentId,
    string Site,
    string Address,
    string Problem,
    DateTimeOffset StartedAt,
    DateTimeOffset? EndedAt)
{
    public const string Down = "down";
    public const string Up = "up";

    public static Alert From(Site site, Incident incident) => new(
        incident.EndedAt is null ? Down : Up,
        incident.Id,
        site.Name,
        site.Address,
        incident.Problem,
        incident.StartedAt,
        incident.EndedAt);
}

/// <summary>A note in the outbox. It is saved together with the incident and sent later by somebody else.</summary>
public sealed class Message
{
    public Guid Id { get; init; } = Guid.CreateVersion7();
    public required Guid ChannelId { get; init; }
    public required Alert Alert { get; init; }
    public required DateTimeOffset CreatedAt { get; init; }
    public required DateTimeOffset NextAttemptAt { get; set; }
    public int Attempts { get; private set; }
    public DateTimeOffset? SentAt { get; set; }
    public string? LastProblem { get; set; }

    public Channel? Channel { get; init; }
}

public sealed class MessageTable : IEntityTypeConfiguration<Message>
{
    public void Configure(EntityTypeBuilder<Message> message)
    {
        message.ComplexProperty(m => m.Alert, alert => alert.ToJson());
        message.Property(m => m.LastProblem).HasMaxLength(500);
        message.HasOne(m => m.Channel).WithMany().HasForeignKey(m => m.ChannelId).OnDelete(DeleteBehavior.Cascade);
        message.HasIndex(m => m.NextAttemptAt).HasFilter("sent_at IS NULL");
    }
}
```

Индекс снова частичный: отправленных скоро будут тысячи, а искать мы будем только неотправленные. Такой индекс почти всегда пуст и потому мгновенен.

```pairs bk-q-153
Почему записка устроена именно так?
Снимок в JSON = сайт переименуют, а сообщение останется верным
NextAttemptAt = аренда и повторы тем же приёмом, что у проверок
Частичный индекс = отправленные не мешают искать неотправленные
Своя строка на каждый канал = Telegram лежит, а вебхук уже ушёл
> Последнее важно. Одна строка на все каналы означала бы «отправлено наполовину», а такого состояния у нас нет.
```

## Положить в ящик

Инциденты открывает и закрывает `IncidentBook`, и он не сохраняет сам. Значит, стоит добавить записки в тот же `DbContext`, и они попадут в ту же транзакцию.

```csharp change src/Beacon/Incidents/IncidentBook.cs
 using Beacon.Data;
+using Beacon.Notifications;
 using Beacon.Sites;
```

```csharp change src/Beacon/Incidents/IncidentBook.cs
         var startedAt = await StartOfStreak(site.Id, AlertPolicy.Default.FailuresToOpen, now, cancel);
-        db.Incidents.Add(new Incident { SiteId = site.Id, StartedAt = startedAt, Problem = problem });
+        var incident = new Incident { SiteId = site.Id, StartedAt = startedAt, Problem = problem };
+        db.Incidents.Add(incident);
+        await Tell(site, incident, now, cancel);
     }
 
-    public async Task Close(Site site, DateTimeOffset now, CancellationToken cancel) =>
-        await End(site, await StartOfStreak(site.Id, AlertPolicy.Default.SuccessesToClose, now, cancel), cancel);
+    public async Task Close(Site site, DateTimeOffset now, CancellationToken cancel)
+    {
+        var endedAt = await StartOfStreak(site.Id, AlertPolicy.Default.SuccessesToClose, now, cancel);
+        if (await End(site, endedAt, cancel) is { } incident)
+            await Tell(site, incident, now, cancel);
+    }
 
     /// <summary>The owner has paused the site or moved it to another address: nobody will ever see it recover.</summary>
     public Task Abandon(Site site, DateTimeOffset now, CancellationToken cancel) => End(site, now, cancel);
 
-    private async Task End(Site site, DateTimeOffset endedAt, CancellationToken cancel)
+    private async Task<Incident?> End(Site site, DateTimeOffset endedAt, CancellationToken cancel)
     {
         var open = await db.Incidents.SingleOrDefaultAsync(i => i.SiteId == site.Id && i.EndedAt == null, cancel);
         if (open is not null)
             open.EndedAt = endedAt;
+        return open;
+    }
+
+    /// <summary>Puts a note for every channel into the outbox; MessageRelay will send it.</summary>
+    private async Task Tell(Site site, Incident incident, DateTimeOffset now, CancellationToken cancel)
+    {
+        var channels = await db.Channels.Select(channel => channel.Id).ToListAsync(cancel);
+        db.Messages.AddRange(channels.Select(channelId => new Message
+        {
+            ChannelId = channelId,
+            Alert = Alert.From(site, incident),
+            CreatedAt = now,
+            NextAttemptAt = now,
+        }));
     }
```

Если владелец поставил сайт на паузу, инцидент закрывается, но записку мы не кладём: он сам только что нажал кнопку и всё знает. Поэтому `Abandon` не зовёт `Tell`.

```csharp change src/Beacon/Data/BeaconDb.cs
 using Beacon.Incidents;
+using Beacon.Notifications;
 using Beacon.Sites;
```

```csharp change src/Beacon/Data/BeaconDb.cs
     public DbSet<HourStats> HourStats => Set<HourStats>();
+    public DbSet<Channel> Channels => Set<Channel>();
+    public DbSet<Message> Messages => Set<Message>();
```

```bash
dotnet ef migrations add Notifications --project src/Beacon --output-dir Data/Migrations
```

```fill bk-q-154
Когда записка попадёт в базу?
---
await incidents.Open(site, problem, now, cancel);   // добавляет инцидент и записки
await db.SaveChangesAsync(cancel);                  // [[всё вместе|сначала инцидент|только записки]]
await transaction.CommitAsync(cancel);
> Одна транзакция на всё. Поэтому ящик исходящих и называют транзакционным.
```

## Почтальон

Он очень похож на `CheckRunner`: берёт просроченное в аренду, делает, записывает итог. Приём тот же, и это хорошо: понял один раз, узнаёшь везде.

```csharp file src/Beacon/Notifications/IMessenger.cs
namespace Beacon.Notifications;

/// <param name="Problem">Why the message did not arrive; empty when it did.</param>
public sealed record Delivery(string? Problem = null);

/// <summary>Knows how to reach one kind of channel.</summary>
public interface IMessenger
{
    ChannelKind Kind { get; }

    Task<Delivery> Send(Channel channel, Message message, CancellationToken cancel);
}
```

```csharp file src/Beacon/Notifications/MessageRelay.cs
using Beacon.Data;
using Microsoft.EntityFrameworkCore;

namespace Beacon.Notifications;

/// <summary>Takes notes out of the outbox and sends them. A note may arrive twice, but it is never lost.</summary>
public sealed class MessageRelay(IServiceScopeFactory scopes, TimeProvider time, ILogger<MessageRelay> log)
{
    /// <summary>Five messages of ten seconds each still fit into the lease.</summary>
    private const int Portion = 5;
    private static readonly TimeSpan Lease = TimeSpan.FromMinutes(1);
    private static readonly TimeSpan Patience = TimeSpan.FromSeconds(10);

    /// <returns>How many notes were taken.</returns>
    public async Task<int> SendDue(CancellationToken cancel)
    {
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<BeaconDb>();
        var messengers = scope.ServiceProvider.GetServices<IMessenger>().ToDictionary(messenger => messenger.Kind);

        var claims = await Claim(db, cancel);
        foreach (var id in claims)
        {
            var message = await db.Messages.Include(m => m.Channel).SingleOrDefaultAsync(m => m.Id == id, cancel);
            if (message is null)
                continue;
            var delivery = await Send(messengers.GetValueOrDefault(message.Channel!.Kind), message, cancel);
            if (delivery.Problem is null)
                message.SentAt = time.GetUtcNow();
            message.LastProblem = delivery.Problem;
            await db.SaveChangesAsync(cancel);
        }
        return claims.Count;
    }

    private async Task<Delivery> Send(IMessenger? messenger, Message message, CancellationToken cancel)
    {
        if (messenger is null)
            return new Delivery($"Каналы вида {message.Channel!.Kind} пока не поддерживаются.");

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

    /// <summary>The same way as sites are taken for a check: one command, no repeats, and a dead copy gives everything back.</summary>
    private async Task<List<Guid>> Claim(BeaconDb db, CancellationToken cancel)
    {
        var now = time.GetUtcNow();
        var claims = await db.Database.SqlQuery<Guid>($"""
            WITH due AS MATERIALIZED (
                SELECT id FROM messages
                WHERE sent_at IS NULL AND next_attempt_at <= {now}
                ORDER BY next_attempt_at
                LIMIT {Portion}
                FOR UPDATE SKIP LOCKED
            )
            UPDATE messages SET next_attempt_at = {now + Lease}, attempts = attempts + 1
            FROM due WHERE messages.id = due.id
            RETURNING messages.id
            """).ToListAsync(cancel);
        return [.. claims.Order()];
    }
}
```

Почему берём только пять? Каждая отправка может ждать десять секунд, а аренда длится минуту. Взяли бы двадцать — последние успели бы стать «ничьими», и их отправил бы ещё кто-то.

Сортировка в конце не случайна. `RETURNING` отдаёт строки в любом порядке, а номера седьмой версии упорядочены по времени. Без неё «ожил» могло бы уйти раньше, чем «сломался».

Счётчик попыток растёт в момент, когда берём, а не когда отправили. Если отправка роняет весь сервис, так мы это заметим: попытка уже посчитана. Такое сообщение называют **ядовитым**, и без счётчика оно роняло бы сервис вечно.

```csharp file src/Beacon/Notifications/MessageWorker.cs
using Beacon.Checks;
using Microsoft.Extensions.Options;

namespace Beacon.Notifications;

public sealed class MessageWorker(
    MessageRelay relay,
    IOptions<CheckOptions> options,
    TimeProvider time,
    ILogger<MessageWorker> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stop)
    {
        if (!options.Value.RunByItself)
            return;

        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(1), time);
        while (await timer.WaitForNextTickAsync(stop))
        {
            try
            {
                while (await relay.SendDue(stop) > 0)
                {
                }
            }
            catch (Exception error) when (!stop.IsCancellationRequested)
            {
                log.LogError(error, "Could not send messages, the next attempt is in a second");
            }
        }
    }
}
```

```csharp file src/Beacon/Notifications/NotificationServices.cs
namespace Beacon.Notifications;

public static class NotificationServices
{
    public static IServiceCollection AddNotifications(this IServiceCollection services) =>
        services.AddSingleton<MessageRelay>().AddHostedService<MessageWorker>();
}
```

```csharp change src/Beacon/Program.cs
 using Beacon.Incidents;
+using Beacon.Notifications;
 using Beacon.Sites;
```

```csharp change src/Beacon/Program.cs
 builder.Services.AddHistory();
+builder.Services.AddNotifications();
```

```bug bk-q-155
Сообщения теряются, если Telegram ответил ошибкой. Какая строка виновата?
---
var claims = await Claim(db, cancel);
foreach (var message in claims)
{
    message.SentAt = time.GetUtcNow();  <-
    await db.SaveChangesAsync(cancel);
    await messenger.Send(message.Channel, message, cancel);
}
> Отметили раньше, чем отправили. Это режим «не больше одного раза»: годится для рекламы, но не для тревоги.
```

```quiz bk-q-156
Почему почтальон отправляет по одному, а не все сразу?
- [ ] Иначе не скомпилируется
- [x] Так сохраняется порядок, а сообщений мало: десятки в день, а не тысячи в секунду
- [ ] Telegram запрещает
> Одновременность добавляют там, где без неё медленно. Проверок восемь в секунду, а сообщений — единицы в час.
```

## Проверяем трубу

Кранов пока нет, поэтому в тест поставим своего отправителя: он запоминает, что получил, и умеет отказывать. Чтобы подставить его, дадим `BeaconApp` место для добавок.

```csharp change tests/Beacon.Tests/BeaconApp.cs
     public FakeInternet Internet { get; } = new();
 
+    /// <summary>What one particular test wants to replace.</summary>
+    public Action<IServiceCollection> Replace { get; init; } = _ => { };
+
     public async ValueTask InitializeAsync() => await UseDatabase(db => db.Database.MigrateAsync());
```

```csharp change tests/Beacon.Tests/BeaconApp.cs
                 options.HttpMessageHandlerBuilderActions.Add(handler => handler.PrimaryHandler = Internet));
+            Replace(services);
         });
```

```csharp file tests/Beacon.Tests/OutboxTests.cs
using Beacon.Notifications;
using Beacon.Sites;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace Beacon.Tests;

public sealed class OutboxTests : IAsyncLifetime
{
    private readonly FakeMessenger _messenger = new();
    private readonly BeaconApp _app;
    private readonly CancellationToken _cancel = TestContext.Current.CancellationToken;
    private SiteView _site = null!;

    public OutboxTests() => _app = new BeaconApp
    {
        Replace = services => services.RemoveAll<IMessenger>().AddSingleton<IMessenger>(_messenger),
    };

    public async ValueTask InitializeAsync()
    {
        await _app.InitializeAsync();
        _site = await _app.CreateClient().AddSite(name: "Табло");
        await _app.Read(db =>
        {
            db.Channels.Add(new Channel { Name = "Дежурные", Kind = ChannelKind.Webhook, Target = "x", Secret = "x" });
            return db.SaveChangesAsync(_cancel);
        });
    }

    public ValueTask DisposeAsync() => _app.DisposeAsync();

    [Fact]
    public async Task People_hear_about_the_beginning_and_the_end_once()
    {
        await BreakAndRepair();
        await Send();
        await Send();

        Assert.Equal(["down Табло", "up Табло"], _messenger.Received);
    }

    [Fact]
    public async Task A_note_waits_until_the_receiver_is_back()
    {
        _messenger.IsDown = true;
        await BreakAndRepair();
        await Send();
        Assert.Empty(_messenger.Received);

        _messenger.IsDown = false;
        _app.Time.Advance(TimeSpan.FromMinutes(1));
        await Send();

        Assert.Equal(["down Табло", "up Табло"], _messenger.Received);
        Assert.All(await Messages(), message => Assert.Equal(2, message.Attempts));
    }

    [Fact]
    public async Task Two_postmen_do_not_bring_the_same_note()
    {
        await BreakAndRepair();

        await Task.WhenAll(Send(), Send(), Send());

        Assert.Equal(2, _messenger.Received.Count);
    }

    private async Task BreakAndRepair()
    {
        _app.Internet.Break(_site.Address);
        await _app.Pass(times: 3);
        _app.Internet.Repair(_site.Address);
        await _app.Pass(times: 5);
    }

    private Task<int> Send() => _app.Services.GetRequiredService<MessageRelay>().SendDue(_cancel);

    private Task<List<Message>> Messages() => _app.Read(db => db.Messages.AsNoTracking().ToListAsync(_cancel));

    private sealed class FakeMessenger : IMessenger
    {
        private readonly Lock _lock = new();
        private readonly List<string> _received = [];

        public bool IsDown { get; set; }

        public IReadOnlyList<string> Received => _received;

        public ChannelKind Kind => ChannelKind.Webhook;

        public Task<Delivery> Send(Channel channel, Message message, CancellationToken cancel)
        {
            if (IsDown)
                throw new HttpRequestException("Nobody is there");
            lock (_lock)
                _received.Add($"{message.Alert.Event} {message.Alert.Site}");
            return Task.FromResult(new Delivery());
        }
    }
}
```

Второй тест — главный: получатель лежал, инцидент успел начаться и закончиться, но оба сообщения дождались и пришли по порядку. Ни одной строки кода для «а если Telegram не работает» в проверках нет.

```order bk-q-157
Путь сообщения о поломке.
1. Третья неудача: одной транзакцией записаны инцидент и записка
2. Почтальон берёт записку в аренду и считает попытку
3. Отправитель нужного вида стучится к получателю
4. Получатель принял, ставим sent_at
> Упади сервис на любом шаге, работа продолжится с последней записи в базе.
```

## Где ещё пригодится ящик

Как только после записи в базу нужно сделать что-то **снаружи**, у тебя та же задача: письмо после заказа, событие в Kafka, запрос в платёжную систему, обновление поиска. Ящик решает её всегда одинаково. Есть готовые библиотеки — MassTransit, Wolverine, CAP, — и внутри у них та же таблица и тот же почтальон.

```csharp run
using System.Collections.Generic;

var database = new List<string>();
var outbox = new Queue<string>();
var sent = new List<string>();

void Save(string change, string note)
{
    database.Add(change);
    outbox.Enqueue(note);
}

void Relay(bool receiverWorks)
{
    while (receiverWorks && outbox.TryDequeue(out var note))
        sent.Add(note);
}

Save("заказ 17 оплачен", "письмо о заказе 17");
Relay(receiverWorks: false);
Console.WriteLine($"в базе {database.Count}, ждут {outbox.Count}, ушло {sent.Count}");
Relay(receiverWorks: true);
Console.WriteLine($"в базе {database.Count}, ждут {outbox.Count}, ушло {sent.Count}");
```

```text output
в базе 1, ждут 1, ушло 0
в базе 1, ждут 0, ушло 1
```

```quiz bk-q-158
Собеседующий: «Как гарантировать, что событие в Kafka уйдёт, если заказ сохранился?» Что ответишь?
- [ ] Отправлю сразу после сохранения
- [ ] Заверну оба вызова в try/catch
- [x] Запишу событие в таблицу той же транзакцией, отдельный процесс отправит, а получатель переживёт повтор
> Три части ответа: одна транзакция, отдельная отправка, безвредный повтор. Без третьей ответ неполный.
```

## В реальной разработке

```work
Письма, которых ждали три дня
Магазин отправлял письма прямо в обработчике заказа. Почтовый сервис задумался на минуту, запросы покупателей повисли вслед за ним, и сайт перестал принимать заказы. Из-за писем. Ящик исходящих решил сразу обе беды: покупатель больше не ждёт почту, а письма доходят, когда почта оживает.
> Всё, чего человек не должен ждать, уноси из запроса.
```

## Что запомнить

- Запись в базу и отправка наружу не объединяются в одну транзакцию.
- Клади в той же транзакции записку, а отправляет её отдельный работник.
- Отмечай «отправлено» после ответа получателя. Повтор лучше потери.
- Храни в записке снимок того, что было, а не ссылку на то, что изменится.
- Считай попытку до отправки, чтобы заметить ядовитое сообщение.
- Одна строка на одного получателя.
