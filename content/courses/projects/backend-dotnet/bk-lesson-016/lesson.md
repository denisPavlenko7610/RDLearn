# Telegram и подпись

Труба готова, пора ставить краны. Сделаем два: сообщение человеку в Telegram и запрос чужой программе, который она сможет проверить. В конце урока твой телефон зазвонит сам.

## Архив Горизонта

Даша получила записку: «Срочно открой ангар. Вера». Почерк похож, но Вера в тот день была на другой станции.

С тех пор на каждой записке стоит печать. Подделать почерк может любой, а печать лежит у Веры в кармане.

## Бот за пять минут

Бот в Telegram — это программа, которая говорит по обычному HTTP. Напиши в Telegram боту `@BotFather` команду `/newbot`, придумай имя, и он пришлёт **токен** — длинную строку, по которой Telegram узнаёт, что пишешь именно ты.

Токен — это пароль. Кто его знает, тот пишет от имени бота. В репозиторий он не попадает никогда. Для своей машины у .NET есть хранилище секретов: оно лежит вне папки проекта.

```bash
dotnet user-secrets init --project src/Beacon
dotnet user-secrets set "Telegram:Token" "сюда-токен-от-BotFather" --project src/Beacon
```

Дальше создай группу, добавь туда бота и узнай её номер: напиши что-нибудь в группе и открой в браузере `getUpdates` своего бота. Номер группы отрицательный, это нормально.

```csharp file src/Beacon/Notifications/TelegramMessenger.cs
using System.Net;
using Microsoft.Extensions.Options;

namespace Beacon.Notifications;

public sealed class TelegramOptions
{
    public const string Section = "Telegram";

    /// <summary>A password of the bot. Without it Telegram channels say that they are not set up.</summary>
    public string? Token { get; set; }
}

public sealed class TelegramMessenger(HttpClient http, IOptions<TelegramOptions> options) : IMessenger
{
    public ChannelKind Kind => ChannelKind.Telegram;

    public async Task<Delivery> Send(Channel channel, Message message, CancellationToken cancel)
    {
        if (options.Value.Token is not { Length: > 0 } token)
            return new Delivery("На сервере не задан токен бота Telegram.");

        var body = new { chat_id = channel.Target, text = message.Alert.ToText() };
        using var response = await http.PostAsJsonAsync($"/bot{token}/sendMessage", body, cancel);
        return response.StatusCode switch
        {
            HttpStatusCode.OK => new Delivery(),
            HttpStatusCode.Unauthorized => new Delivery("Telegram не узнаёт токен бота."),
            HttpStatusCode.BadRequest or HttpStatusCode.Forbidden =>
                new Delivery("Telegram не пускает бота в этот чат: проверьте номер и добавьте бота в группу."),
            _ => new Delivery($"Telegram ответил кодом {(int)response.StatusCode}."),
        };
    }
}
```

Посмотри, где стоит токен: **прямо в адресе** запроса. А адреса `HttpClient` охотно пишет в журнал. Через неделю токен лежал бы в десяти системах, куда уходят журналы. Поэтому при регистрации снова `RemoveAllLoggers`, а в текстах ошибок адреса нет нигде.

```quiz bk-q-161
Токен бота всё-таки попал в журнал. Что делать?
- [ ] Удалить эту строку из журнала
- [x] Получить новый токен у BotFather, а потом разбираться с журналом
- [ ] Ничего: журнал видят только свои
> То же правило, что с паролем в Git: секрет, который кто-то мог увидеть, больше не секрет.
```

## Текст для трёх часов ночи

Человек увидит сообщение на заблокированном экране, спросонья. Первая строка обязана сказать всё: что и где. Дальше причина и время. Никаких «Уважаемый пользователь» и номеров инцидентов из тридцати шести знаков.

```csharp change src/Beacon/Notifications/Message.cs
         incident.Problem,
         incident.StartedAt,
         incident.EndedAt);
+
+    /// <summary>Read half asleep on a locked screen, so the first line says everything.</summary>
+    public string ToText() => EndedAt is { } end
+        ? $"✅ {Site} снова работает\nПростой: {Duration(end - StartedAt)}\n{Address}"
+        : $"🔴 {Site} не работает\n{Problem}\nС {StartedAt:HH:mm} UTC\n{Address}";
+
+    private static string Duration(TimeSpan time) => time switch
+    {
+        { TotalMinutes: < 1 } => "меньше минуты",
+        { TotalHours: < 1 } => $"{time.Minutes} мин",
+        _ => $"{(int)time.TotalHours} ч {time.Minutes} мин",
+    };
 }
```

```csharp run
static string Duration(TimeSpan time) => time switch
{
    { TotalMinutes: < 1 } => "меньше минуты",
    { TotalHours: < 1 } => $"{time.Minutes} мин",
    _ => $"{(int)time.TotalHours} ч {time.Minutes} мин",
};

foreach (int seconds in new[] { 40, 1020, 7500, 100_000 })
    Console.WriteLine($"{seconds} с → {Duration(TimeSpan.FromSeconds(seconds))}");
```

```text output
40 с → меньше минуты
1020 с → 17 мин
7500 с → 2 ч 5 мин
100000 с → 27 ч 46 мин
```

Последний случай легко испортить. `time.Hours` показал бы 3, потому что сутки ушли в `Days`. Простой в двадцать семь часов превратился бы в три.

```bug bk-q-162
Сообщение о простое в двадцать пять часов говорит «1 ч». Какая строка виновата?
---
var time = TimeSpan.FromHours(25);
var hours = time.Hours;  <-
Console.WriteLine($"{hours} ч");
> `Hours` — часы внутри суток, от 0 до 23. Все часы целиком — `TotalHours`.
```

## Вебхук

**Вебхук** — это запрос, который отправляем мы, а принимает чужая программа. Клиент хочет сам решать, что делать с поломкой: завести задачу, включить сирену, записать в таблицу. Он даёт адрес, а мы шлём туда JSON.

Но адрес не секрет, и отправить туда похожий JSON может любой. Как получателю отличить нас от шутника? Можно положить в запрос пароль, но тогда каждый, кто увидит один запрос, сможет слать свои.

Решение — **подпись**. У нас с получателем есть общий секрет, который по сети не ходит. Мы берём тело запроса и секрет и считаем HMAC — отпечаток, который без секрета не посчитать. Получатель делает то же и сравнивает. Изменили в теле одну букву — отпечаток другой.

```diagram
Маяк <class> | тело + секрет | считает подпись
Запрос <data> | тело и подпись | секрета в нём нет
Получатель <class> | тело + секрет | считает сам и сравнивает
---
Маяк -> Запрос
Запрос -> Получатель
> Секрет знают оба, но по дороге он не ездит.
```

Остаётся одна дыра. Кто-то подсмотрел настоящий подписанный запрос и отправил его **ещё раз** завтра. Подпись верна. Поэтому в подпись входит время отправки: получатель отбрасывает запросы старше пяти минут. А номер сообщения помогает отбросить повтор внутри этих минут, в том числе наш собственный: помнишь, труба работает «хотя бы один раз».

```pairs bk-q-163
От чего защищает каждая часть?
Подпись тела = кто-то изменил данные или выдумал их
Время внутри подписи = подсмотренный запрос прислали завтра
Номер сообщения = тот же запрос пришёл дважды
HTTPS = кто-то читает запрос по дороге
> Каждая закрывает свою дыру, и ни одна не заменяет другую.
```

```csharp file src/Beacon/Notifications/WebhookSignature.cs
using System.Security.Cryptography;
using System.Text;

namespace Beacon.Notifications;

/// <summary>Proves to the receiver that the message is ours, is whole and was sent a moment ago.</summary>
public static class WebhookSignature
{
    public static string NewSecret() => Convert.ToHexStringLower(RandomNumberGenerator.GetBytes(32));

    public static string Create(string secret, long timestamp, string body) => Convert.ToHexStringLower(
        HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), Encoding.UTF8.GetBytes($"{timestamp}.{body}")));

    /// <summary>What the receiver does. It is here for the tests and as an example for the documentation.</summary>
    public static bool Verify(string secret, long timestamp, string body, string signature, DateTimeOffset now) =>
        Math.Abs(now.ToUnixTimeSeconds() - timestamp) <= 300
        && CryptographicOperations.FixedTimeEquals(
            Encoding.ASCII.GetBytes(Create(secret, timestamp, body)),
            Encoding.ASCII.GetBytes(signature));
}
```

**`RandomNumberGenerator`**, а не `Random`: обычный генератор предсказуем, и по нескольким числам угадывают следующие. Для всего секретного нужен криптографический.

**`FixedTimeEquals`**, а не `==`. Обычное сравнение строк останавливается на первой разнице, и по времени ответа можно подобрать подпись буква за буквой. Это не выдумка, такие атаки проводили через сеть. Метод сравнивает всегда одинаково долго.

```fill bk-q-164
Чем создать секрет для подписи?
---
var secret = Convert.ToHexStringLower([[RandomNumberGenerator.GetBytes(32)|Guid.NewGuid().ToByteArray()|BitConverter.GetBytes(Random.Shared.Next())]]);
> `Guid` уникален, но не обязан быть непредсказуемым. Уникальность и секретность — разные свойства.
```

```csharp file src/Beacon/Notifications/WebhookMessenger.cs
using System.Globalization;
using System.Net.Mime;
using System.Text;
using System.Text.Json;

namespace Beacon.Notifications;

public sealed class WebhookMessenger(HttpClient http, TimeProvider time) : IMessenger
{
    public const string IdHeader = "Beacon-Id";
    public const string TimestampHeader = "Beacon-Timestamp";
    public const string SignatureHeader = "Beacon-Signature";

    public ChannelKind Kind => ChannelKind.Webhook;

    public async Task<Delivery> Send(Channel channel, Message message, CancellationToken cancel)
    {
        var body = JsonSerializer.Serialize(message.Alert, JsonSerializerOptions.Web);
        long timestamp = time.GetUtcNow().ToUnixTimeSeconds();
        using var request = new HttpRequestMessage(HttpMethod.Post, channel.Target)
        {
            Content = new StringContent(body, Encoding.UTF8, MediaTypeNames.Application.Json),
        };
        // The same number for every attempt: the receiver can recognise a repeat.
        request.Headers.Add(IdHeader, message.Id.ToString());
        request.Headers.Add(TimestampHeader, timestamp.ToString(CultureInfo.InvariantCulture));
        request.Headers.Add(SignatureHeader, WebhookSignature.Create(channel.Secret, timestamp, body));

        using var response = await http.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, cancel);
        return response.IsSuccessStatusCode
            ? new Delivery()
            : new Delivery($"Получатель ответил кодом {(int)response.StatusCode}.");
    }
}
```

Мы подписываем **ту же строку**, которую отправляем. Частая ошибка — подписать объект, а потом отдать его `PostAsJsonAsync`: другой порядок полей или пробел, и подпись не сойдётся. Получателю тоже скажи считать подпись по сырому тексту, до разбора JSON.

Адрес вебхука дал чужой человек. Значит, это та же SSRF, что и у проверок. Используем тот же обработчик `OutsideConnection`: вот почему он был отдельным классом.

```csharp file src/Beacon/Notifications/NotificationServices.cs
using Beacon.Checks;
using Microsoft.Extensions.Options;

namespace Beacon.Notifications;

public static class NotificationServices
{
    public static IServiceCollection AddNotifications(this IServiceCollection services)
    {
        services.AddOptions<TelegramOptions>().BindConfiguration(TelegramOptions.Section);
        // The token of the bot is a part of the address, so requests must never be logged.
        services.AddHttpClient<IMessenger, TelegramMessenger>("telegram", client =>
                client.BaseAddress = new Uri("https://api.telegram.org"))
            .RemoveAllLoggers();
        services.AddHttpClient<IMessenger, WebhookMessenger>("webhook")
            .ConfigurePrimaryHttpMessageHandler(provider =>
                OutsideConnection.CreateHandler(provider.GetRequiredService<IOptions<CheckOptions>>().Value.AllowPrivateNetwork))
            .RemoveAllLoggers();

        return services.AddSingleton<MessageRelay>().AddHostedService<MessageWorker>();
    }
}
```

У клиентов разные имена, `"telegram"` и `"webhook"`, и это обязательно. Без имени фабрика назвала бы оба по интерфейсу, `IMessenger`, и смешала настройки: вебхуки ушли бы на адрес Telegram. Такие ошибки не видит компилятор, их ловит тест, который смотрит на настоящий запрос.

## Каналы через API

Добавить, посмотреть, удалить и главное — **проверить сейчас**. Человек должен узнать, что номер чата неверный, в момент настройки, а не ночью, когда сообщение не дошло.

```csharp file src/Beacon/Notifications/ChannelEndpoints.cs
using System.ComponentModel.DataAnnotations;
using Beacon.Core;
using Beacon.Data;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace Beacon.Notifications;

public sealed record ChannelInput(
    [Required(ErrorMessage = "Назовите канал.")]
    [StringLength(Channel.MaxName, ErrorMessage = "Название длиннее 100 знаков.")]
    string Name,
    [EnumDataType(typeof(ChannelKind))] ChannelKind Kind,
    [Required(ErrorMessage = "Укажите номер чата или адрес.")]
    string Target) : IValidatableObject
{
    public IEnumerable<ValidationResult> Validate(ValidationContext context)
    {
        if (Kind == ChannelKind.Webhook && !SiteAddress.TryParse(Target, out _, out var problem))
            yield return new ValidationResult(problem, [nameof(Target)]);
        if (Kind == ChannelKind.Telegram && !long.TryParse(Target, out _))
            yield return new ValidationResult("Номер чата состоит из цифр, у группы он с минусом.", [nameof(Target)]);
    }
}

public sealed record ChannelView(Guid Id, string Name, ChannelKind Kind, string Target)
{
    public static ChannelView From(Channel channel) => new(channel.Id, channel.Name, channel.Kind, channel.Target);
}

/// <param name="Secret">Shown once, when the channel is created. Later it can only be replaced by a new channel.</param>
public sealed record NewChannel(ChannelView Channel, string? Secret);

public static class ChannelEndpoints
{
    public static void MapChannels(this IEndpointRouteBuilder routes)
    {
        var channels = routes.MapGroup("/api/channels").WithTags("Channels");
        channels.MapGet("/", async (BeaconDb db, CancellationToken cancel) =>
            (await db.Channels.AsNoTracking().OrderBy(channel => channel.Id).ToListAsync(cancel)).Select(ChannelView.From));
        channels.MapPost("/", Create);
        channels.MapPost("/{id:guid}/test", Test);
        channels.MapDelete("/{id:guid}", Delete);
    }

    private static async Task<Created<NewChannel>> Create(ChannelInput input, BeaconDb db, CancellationToken cancel)
    {
        var channel = new Channel
        {
            Name = input.Name.Trim(),
            Kind = input.Kind,
            Target = input.Target.Trim(),
            Secret = WebhookSignature.NewSecret(),
        };
        db.Channels.Add(channel);
        await db.SaveChangesAsync(cancel);
        var secret = channel.Kind == ChannelKind.Webhook ? channel.Secret : null;
        return TypedResults.Created($"/api/channels/{channel.Id}", new NewChannel(ChannelView.From(channel), secret));
    }

    /// <summary>Tells the owner right away whether the channel works instead of waiting for the first night alarm.</summary>
    private static async Task<Results<Ok<Delivery>, NotFound>> Test(
        Guid id,
        BeaconDb db,
        IEnumerable<IMessenger> messengers,
        TimeProvider time,
        CancellationToken cancel)
    {
        if (await db.Channels.AsNoTracking().SingleOrDefaultAsync(c => c.Id == id, cancel) is not { } channel)
            return TypedResults.NotFound();

        var now = time.GetUtcNow();
        var message = new Message
        {
            ChannelId = channel.Id,
            Alert = new Alert(Alert.Down, Guid.Empty, "Проверка канала", "https://example.com/", "Всё в порядке, это проба.", now, null),
            CreatedAt = now,
            NextAttemptAt = now,
        };
        try
        {
            return TypedResults.Ok(await messengers.Single(m => m.Kind == channel.Kind).Send(channel, message, cancel));
        }
        catch (HttpRequestException)
        {
            return TypedResults.Ok(new Delivery("Не удалось соединиться."));
        }
    }

    private static async Task<Results<NoContent, NotFound>> Delete(Guid id, BeaconDb db, CancellationToken cancel) =>
        await db.Channels.Where(channel => channel.Id == id).ExecuteDeleteAsync(cancel) > 0
            ? TypedResults.NoContent()
            : TypedResults.NotFound();
}
```

Секрет показываем **один раз**, при создании. В списке каналов его нет: кто получил доступ к чужой вкладке, не сможет подделывать наши сообщения. Так же поступают GitHub, Stripe и любой серьёзный сервис.

Виды каналов в JSON удобнее писать словами. Включим это для всего API сразу.

```csharp change src/Beacon/Program.cs
+using System.Text.Json;
+using System.Text.Json.Serialization;
 using Beacon.Checks;
```

```csharp change src/Beacon/Program.cs
 builder.Services.AddOpenApi();
+builder.Services.ConfigureHttpJsonOptions(options =>
+    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.CamelCase)));
```

```csharp change src/Beacon/Program.cs
 app.MapHistory();
+app.MapChannels();
```

```quiz bk-q-165
Владелец потерял секрет вебхука. Что правильно?
- [ ] Показать секрет ещё раз по кнопке
- [ ] Прислать его на почту
- [x] Создать канал заново с новым секретом
> Кнопка «показать ещё раз» нужна только тому, у кого секрета быть не должно.
```

## Проверяем получателем

В тесте встанем на место чужой программы: возьмём настоящий запрос и проверим подпись так, как проверял бы он. Для этого научим `FakeInternet` запоминать, что ему прислали.

```csharp change tests/Beacon.Tests/FakeInternet.cs
     /// <summary>Something that happens while the site is thinking.</summary>
     public Func<Task> Meanwhile { get; set; } = () => Task.CompletedTask;
 
+    /// <summary>Requests with a body: messages that we have sent.</summary>
+    public ConcurrentQueue<(HttpRequestMessage Request, string Body)> Received { get; } = new();
+
     public void Break(string address) => _answers[address] = HttpStatusCode.InternalServerError;
```

```csharp change tests/Beacon.Tests/FakeInternet.cs
         _visits.Add(address);
+        if (request.Content is not null)
+            Received.Enqueue((request, await request.Content.ReadAsStringAsync(cancel)));
         await Meanwhile();
```

```csharp file tests/Beacon.Tests/MessengerTests.cs
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Beacon.Notifications;

namespace Beacon.Tests;

public sealed class MessengerTests : IAsyncLifetime
{
    private readonly BeaconApp _app = new();
    private readonly CancellationToken _cancel = TestContext.Current.CancellationToken;
    private HttpClient _client = null!;

    public async ValueTask InitializeAsync()
    {
        await _app.InitializeAsync();
        _client = _app.CreateClient();
    }

    public ValueTask DisposeAsync() => _app.DisposeAsync();

    [Fact]
    public async Task The_receiver_can_check_a_webhook_and_a_stranger_cannot_forge_it()
    {
        var created = await AddChannel("webhook", "https://customer.example/hook");
        var secret = created.GetProperty("secret").GetString()!;

        Assert.Null(await Test(created));

        var (request, body) = Assert.Single(_app.Internet.Received);
        long timestamp = long.Parse(request.Headers.GetValues(WebhookMessenger.TimestampHeader).Single());
        var signature = request.Headers.GetValues(WebhookMessenger.SignatureHeader).Single();
        var now = _app.Time.GetUtcNow();
        Assert.True(WebhookSignature.Verify(secret, timestamp, body, signature, now));
        Assert.False(WebhookSignature.Verify(secret, timestamp, body.Replace("down", "up"), signature, now));
        Assert.False(WebhookSignature.Verify(secret, timestamp, body, signature, now.AddMinutes(6)));
        Assert.False(WebhookSignature.Verify(WebhookSignature.NewSecret(), timestamp, body, signature, now));
    }

    [Fact]
    public async Task Telegram_gets_the_chat_and_a_text_for_people()
    {
        Assert.Null(await Test(await AddChannel("telegram", "-100500")));

        var (request, body) = Assert.Single(_app.Internet.Received);
        Assert.Equal("https://api.telegram.org/bottest-token/sendMessage", request.RequestUri!.AbsoluteUri);
        var json = JsonDocument.Parse(body).RootElement;
        Assert.Equal("-100500", json.GetProperty("chat_id").GetString());
        Assert.StartsWith("🔴 Проверка канала не работает", json.GetProperty("text").GetString());
    }

    [Fact]
    public async Task The_owner_hears_about_a_broken_channel_at_once()
    {
        _app.Internet.Break("https://customer.example/hook");

        Assert.Equal("Получатель ответил кодом 500.", await Test(await AddChannel("webhook", "https://customer.example/hook")));
    }

    [Theory]
    [InlineData("webhook", "http://192.168.0.1/hook")]
    [InlineData("telegram", "моя группа")]
    public async Task A_target_that_cannot_work_is_refused(string kind, string target)
    {
        var response = await _client.PostAsJsonAsync("/api/channels", new { name = "Канал", kind, target }, _cancel);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Theory]
    [InlineData(30, "меньше минуты")]
    [InlineData(17 * 60, "17 мин")]
    [InlineData(27 * 3600, "27 ч 0 мин")]
    public void Long_breakdowns_keep_all_their_hours(int seconds, string expected)
    {
        var start = _app.Time.GetUtcNow();
        var alert = new Alert(Alert.Up, Guid.Empty, "Табло", "https://a.example/", "", start, start.AddSeconds(seconds));

        Assert.Contains($"Простой: {expected}\n", alert.ToText());
    }

    private async Task<JsonElement> AddChannel(string kind, string target)
    {
        var response = await _client.PostAsJsonAsync("/api/channels", new { name = "Канал", kind, target }, _cancel);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return await response.Json();
    }

    private async Task<string?> Test(JsonElement created)
    {
        var id = created.GetProperty("channel").GetProperty("id").GetGuid();
        var response = await _client.PostAsync($"/api/channels/{id}/test", null, _cancel);
        return (await response.Json()).GetProperty("problem").GetString();
    }
}
```

```csharp change tests/Beacon.Tests/BeaconApp.cs
         builder.UseSetting("Checks:RunByItself", "false");
+        builder.UseSetting("Telegram:Token", "test-token");
         builder.ConfigureTestServices(services =>
```

```predict bk-q-166
Почему подпись не сошлась?
---
string sent = "{\"event\":\"down\",\"site\":\"Табло\"}";
string received = "{ \"event\": \"down\", \"site\": \"Табло\" }";
Console.WriteLine(sent.Replace(" ", "") == received.Replace(" ", ""));
Console.WriteLine(sent == received);
= True
= False
> Данные те же, а текст другой: получатель разобрал JSON и собрал заново. Подпись считают по сырому тексту запроса.
```

## Собери всё вместе

Запусти сервис, добавь канал со своей группой, нажми проверку. Потом добавь сайт с адресом, который точно не ответит, например `https://no-such-site.invalid`, и подожди минуту. Телефон зазвонит.

```http change src/Beacon/Beacon.http
 ### Список
 GET {{host}}/api/sites?limit=20
+
+### Канал в Telegram: номер своей группы
+POST {{host}}/api/channels
+Content-Type: application/json
+
+{ "name": "Дежурные", "kind": "telegram", "target": "-1001234567890" }
+
+### Каналы
+GET {{host}}/api/channels
```

```order bk-q-167
Что делает получатель вебхука, прежде чем поверить?
1. Читает тело как текст, не разбирая
2. Сверяет время: не старше ли пяти минут
3. Считает подпись сам и сравнивает за постоянное время
4. Проверяет номер: не обрабатывал ли уже
5. Быстро отвечает 200, а работу делает потом
> Последний шаг тоже важен: если думать минуту, отправитель решит, что не дошло, и пришлёт снова.
```

## В реальной разработке

```work
Как подписывают большие
Stripe, GitHub и Slack подписывают вебхуки ровно так: HMAC-SHA256, время в подписи, секрет показывается один раз. Есть и общий стандарт Standard Webhooks, где договорились о названиях заголовков. Если делаешь вебхуки для других, возьми стандартные имена: у получателей уже есть готовые библиотеки.
> Прочитай страницу «Webhook signatures» у Stripe. После этого урока в ней не останется незнакомых слов.
```

## Что запомнить

- Токен — это пароль. Он не попадает ни в Git, ни в журнал, даже внутри адреса.
- Текст тревоги пишут для сонного человека: первая строка говорит, что и где.
- Подпись HMAC доказывает автора и целость. Время внутри неё закрывает повтор завтра.
- Секреты создаёт `RandomNumberGenerator`, а сравнивает `FixedTimeEquals`.
- Подписывай ровно тот текст, который отправляешь.
- Секрет показывают один раз. Канал проверяют при настройке, а не ночью.
