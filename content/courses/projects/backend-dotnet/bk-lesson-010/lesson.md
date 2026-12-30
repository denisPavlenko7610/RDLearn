# Один честный запрос

Сделать запрос — одна строка. Сделать запрос, который не зависнет навсегда, не соврёт про здоровье сайта и не уйдёт в твою внутреннюю сеть, — работа на целый урок. Она же и есть сердце Маяка.

## Архив Горизонта

Рен проверял связь с дальней антенной: спрашивал и ждал. Однажды антенна не ответила, и Рен прождал до ужина. Остальные антенны в тот день никто не проверил.

«Ждать, — записал Рен, — тоже нужно уметь прекращать».

## Что может пойти не так

Запрос к чужому сайту проходит пять ступеней, и сломаться может каждая. Человеку, которого разбудили ночью, важно знать, какая именно: «сервер ответил кодом 500» и «имя сайта не находится» чинят разные люди.

```diagram
Имя <step> | DNS | станция → 93.184…
Соединение <step> | TCP | кто-то открыл дверь
Защита <step> | TLS | сертификат в порядке

Ответ <step> | код | 200, 404, 500
Содержание <step> | текст | то ли это
---
Имя -> Соединение
Соединение -> Защита
Защита -> Ответ
Ответ -> Содержание
> Чем раньше сломалось, тем меньше сервер вообще знает о нас.
```

На любой ступени можно ещё и **зависнуть**. Соединение открыто, а ответа нет и не будет. Поэтому у каждого ожидания должен быть предел. В .NET предел несёт `CancellationToken`: его передают в метод, и по сигналу ожидание прерывается.

```csharp run
using System.Threading;
using System.Threading.Tasks;

async Task<string> Ask(int answersIn, int patience)
{
    using var timeout = new CancellationTokenSource(patience);
    try
    {
        await Task.Delay(answersIn, timeout.Token);
        return "ответил";
    }
    catch (OperationCanceledException)
    {
        return "не дождались, идём дальше";
    }
}

Console.WriteLine($"быстрый сайт: {await Ask(answersIn: 10, patience: 300)}");
Console.WriteLine($"молчащий сайт: {await Ask(answersIn: 60_000, patience: 50)}");
```

```text output
быстрый сайт: ответил
молчащий сайт: не дождались, идём дальше
```

```pairs bk-q-101
На какой ступени поломка?
Забыли продлить домен = имя
Сервер выключен = соединение
Сертификат истёк вчера = защита
Приложение упало с ошибкой = ответ
Открылась страница «Сайт на ремонте» с кодом 200 = содержание
> Последний случай самый коварный: для сети всё хорошо. Поэтому владелец может задать слова, которые обязаны быть на странице.
```

## Ответ проверки

Результат — это данные, а не исключение. Чужой сайт не ответил, и для нас это нормальный день: ради таких дней мы и работаем.

```csharp file src/Beacon/Checks/CheckResult.cs
namespace Beacon.Checks;

/// <param name="StatusCode">Empty when it did not come to an answer.</param>
/// <param name="Problem">What to tell the person on duty; empty when everything is fine.</param>
public sealed record CheckResult(int? StatusCode, int Milliseconds, string? Problem)
{
    public bool Succeeded => Problem is null;
}
```

Настройки проверок соберём в класс. Атрибуты проверят их при запуске: лучше сервис не поднимется с понятной ошибкой, чем ночью выяснится, что время ожидания равно нулю.

```csharp file src/Beacon/Checks/CheckOptions.cs
using System.ComponentModel.DataAnnotations;

namespace Beacon.Checks;

public sealed class CheckOptions
{
    public const string Section = "Checks";

    [Range(typeof(TimeSpan), "00:00:01", "00:01:00")]
    public TimeSpan Timeout { get; set; } = TimeSpan.FromSeconds(10);

    /// <summary>Only for a Beacon that watches its own network. Closed by default: see lesson 4.</summary>
    public bool AllowPrivateNetwork { get; set; }
}
```

```quiz bk-q-102
Почему неверная настройка должна остановить сервис при запуске?
- [x] Ошибку увидят сразу, при выпуске, пока рядом тот, кто её сделал
- [ ] Чтобы никто не менял настройки
- [ ] Иначе не скомпилируется
> Правило «падай рано» работает для настроек, а не для чужих сайтов. Свою ошибку показываем громко, чужую — спокойно записываем.
```

## Вторая дверь

В четвёртом уроке мы закрыли внутренние адреса при вводе и обещали вернуться. Имя `site.example` может сначала вести наружу, а через минуту — на `10.0.0.5`. Значит, проверять нужно **число**, к которому подключаемся, в самый последний момент.

`SocketsHttpHandler` позволяет вмешаться ровно там: `ConnectCallback` вызывается вместо обычного соединения. Мы сами спрашиваем DNS, выбрасываем внутренние адреса и подключаемся к тому, что осталось. Между проверкой и соединением больше нет щели: подключаемся к тому самому числу, которое проверили.

```csharp file src/Beacon/Checks/OutsideConnection.cs
using System.Net;
using System.Net.Sockets;
using Beacon.Core;

namespace Beacon.Checks;

/// <summary>Opens connections for checks and never leads them into our own network.</summary>
public static class OutsideConnection
{
    public static SocketsHttpHandler CreateHandler(bool allowPrivateNetwork) => new()
    {
        // A new connection every time: an old one would hide a broken name or an expired certificate.
        PooledConnectionLifetime = TimeSpan.Zero,
        AutomaticDecompression = DecompressionMethods.All,
        MaxAutomaticRedirections = 5,
        UseCookies = false,
        UseProxy = false,
        ConnectCallback = (context, cancel) => Connect(context.DnsEndPoint, allowPrivateNetwork, cancel),
    };

    private static async ValueTask<Stream> Connect(DnsEndPoint target, bool allowPrivateNetwork, CancellationToken cancel)
    {
        var addresses = await Dns.GetHostAddressesAsync(target.Host, cancel);
        if (!allowPrivateNetwork)
            addresses = [.. addresses.Where(PublicNetwork.Contains)];
        if (addresses.Length == 0)
            throw new PrivateNetworkException();

        var socket = new Socket(SocketType.Stream, ProtocolType.Tcp) { NoDelay = true };
        try
        {
            await socket.ConnectAsync(addresses, target.Port, cancel);
            return new NetworkStream(socket, ownsSocket: true);
        }
        catch
        {
            socket.Dispose();
            throw;
        }
    }
}

public sealed class PrivateNetworkException() : IOException("The name leads into a private network.");
```

Эта дверь ловит и **перенаправления**. Чужой сайт может ответить «иди по адресу http://169.254.169.254», и `HttpClient` послушно пойдёт. Но любое новое соединение проходит через тот же `Connect`, и там его остановят.

Обычно соединения берегут: открыть новое дорого. Для наблюдателя всё наоборот. Старое соединение может работать, хотя новые посетители уже не могут войти: имя испортилось, сертификат истёк. Поэтому `PooledConnectionLifetime = TimeSpan.Zero`.

```bug bk-q-103
Одна из настроек превращает проверку в обман. Какая?
---
new SocketsHttpHandler
{
    MaxAutomaticRedirections = 5,
    PooledConnectionLifetime = TimeSpan.FromHours(1),  <-
    UseCookies = false,
};
> Час по старому соединению: сертификат истёк, люди не могут зайти, а Маяк спокоен.
```

## Сама проверка

```csharp file src/Beacon/Checks/SiteChecker.cs
using System.Text;
using Microsoft.Extensions.Options;

namespace Beacon.Checks;

/// <summary>Visits a site once and says in human words what is wrong.</summary>
public sealed class SiteChecker(HttpClient http, IOptions<CheckOptions> options, TimeProvider time)
{
    /// <summary>Enough for any page; protects the memory from an endless answer.</summary>
    private const int MaxPageBytes = 1024 * 1024;

    public async Task<CheckResult> Check(string address, string? expectedText, CancellationToken cancel)
    {
        long started = time.GetTimestamp();
        using var timeout = new CancellationTokenSource(options.Value.Timeout, time);
        using var either = CancellationTokenSource.CreateLinkedTokenSource(cancel, timeout.Token);

        int? status = null;
        string? problem = null;
        try
        {
            using var response = await http.GetAsync(address, HttpCompletionOption.ResponseHeadersRead, either.Token);
            status = (int)response.StatusCode;
            if (!response.IsSuccessStatusCode)
                problem = $"Сервер ответил кодом {status}.";
            else if (expectedText is not null && !await Contains(response, expectedText, either.Token))
                problem = "На странице нет нужного текста.";
        }
        catch (OperationCanceledException) when (!cancel.IsCancellationRequested)
        {
            problem = $"Нет ответа за {options.Value.Timeout.TotalSeconds:0} с.";
        }
        catch (Exception error) when (error is HttpRequestException or IOException)
        {
            problem = Explain(error);
        }
        return new CheckResult(status, (int)time.GetElapsedTime(started).TotalMilliseconds, problem);
    }

    private static async Task<bool> Contains(HttpResponseMessage response, string text, CancellationToken cancel)
    {
        await using var stream = await response.Content.ReadAsStreamAsync(cancel);
        var page = new byte[MaxPageBytes];
        int length = await stream.ReadAtLeastAsync(page, page.Length, throwOnEndOfStream: false, cancel);
        return Encoding.UTF8.GetString(page, 0, length).Contains(text, StringComparison.OrdinalIgnoreCase);
    }

    private static string Explain(Exception error) => error switch
    {
        { InnerException: PrivateNetworkException } => "Адрес ведёт во внутреннюю сеть.",
        HttpRequestException { HttpRequestError: HttpRequestError.NameResolutionError } => "Имя сайта не находится.",
        HttpRequestException { HttpRequestError: HttpRequestError.ConnectionError } => "Не удаётся соединиться.",
        HttpRequestException { HttpRequestError: HttpRequestError.SecureConnectionError } =>
            "Не получилось защищённое соединение: проверьте сертификат.",
        _ => "Ответ оборвался или непонятен.",
    };
}
```

**Два повода остановиться.** `cancel` приходит, когда закрывается сам Маяк. `timeout` — когда истекло наше терпение. Снаружи обе выглядят как `OperationCanceledException`, но смысл разный: первую нужно пропустить дальше, вторую — записать как поломку сайта. Фильтр `when (!cancel.IsCancellationRequested)` их различает. Без него при каждом выпуске новой версии пятьсот сайтов «упали» бы одновременно.

**`ResponseHeadersRead`.** Без этого слова `HttpClient` сначала скачает весь ответ в память. Кто-то даст адрес бесконечного потока или файла в сорок гигабайт, и сервис умрёт. Мы ждём только заголовки, а тело читаем сами и не больше мегабайта.

**Время.** `GetTimestamp` и `GetElapsedTime` меряют длительность по монотонным часам. `DateTime.UtcNow` для этого не годится: часы сервера подводят, и длительность может оказаться отрицательной.

```predict bk-q-104
Маяк закрывается во время проверки. Что запишет код без фильтра `when`?
---
bool serviceIsStopping = true;
string result;
try
{
    throw new OperationCanceledException();
}
catch (OperationCanceledException)
{
    result = "сайт не ответил";
}
Console.WriteLine(serviceIsStopping ? $"{result} (неправда)" : result);
= сайт не ответил (неправда)
> Сайт ни при чём: остановились мы. С фильтром исключение ушло бы дальше, и в историю ничего не попало бы.
```

```fill bk-q-105
Чем мерить, сколько длился запрос?
---
long started = [[time.GetTimestamp()|DateTime.Now.Ticks|time.GetUtcNow().Ticks]];
await http.GetAsync(address);
var elapsed = time.GetElapsedTime(started);
> Монотонные часы только идут вперёд. Обычные могут прыгнуть назад при синхронизации.
```

## HttpClient без ловушек

Про `HttpClient` на собеседовании спрашивают всегда, потому что у него две ловушки, и они противоположны. Создаёшь новый на каждый запрос — кончаются порты: закрытое соединение ещё минуты держит порт. Держишь один вечно — он помнит старый адрес, хотя сайт переехал. `IHttpClientFactory` решает обе: клиенты дешёвые, а обработчики под ними живут ограниченное время и используются снова.

```csharp file src/Beacon/Checks/CheckServices.cs
using Microsoft.Extensions.Options;

namespace Beacon.Checks;

public static class CheckServices
{
    public static IServiceCollection AddChecks(this IServiceCollection services)
    {
        services.AddOptions<CheckOptions>()
            .BindConfiguration(CheckOptions.Section)
            .ValidateDataAnnotations()
            .ValidateOnStart();

        services.AddHttpClient<SiteChecker>(client =>
            {
                // SiteChecker watches the time itself and tells a slow site from a stopping service.
                client.Timeout = Timeout.InfiniteTimeSpan;
                client.DefaultRequestHeaders.UserAgent.ParseAdd("Beacon/1.0");
            })
            .ConfigurePrimaryHttpMessageHandler(provider =>
                OutsideConnection.CreateHandler(provider.GetRequiredService<IOptions<CheckOptions>>().Value.AllowPrivateNetwork))
            .RemoveAllLoggers();
        return services;
    }
}
```

`RemoveAllLoggers` убирает стандартные записи: по четыре строки на каждый запрос. При восьми проверках в секунду это три миллиона строк в день ни о чём. Свои, осмысленные, добавим в уроке о наблюдении.

Имя `Beacon/1.0` в заголовке `User-Agent` — вежливость. Владелец сайта увидит в журнале, кто к нему ходит каждую минуту.

Теперь дадим попробовать. Кнопка «проверить сейчас» пригодится и на панели.

```csharp change src/Beacon/Sites/SiteEndpoints.cs
 using System.ComponentModel.DataAnnotations;
+using Beacon.Checks;
 using Beacon.Data;
```

```csharp change src/Beacon/Sites/SiteEndpoints.cs
         sites.MapDelete("/{id:guid}", Delete);
+        sites.MapPost("/{id:guid}/check", CheckNow);
     }
```

```csharp change src/Beacon/Sites/SiteEndpoints.cs
             ? TypedResults.NoContent()
             : TypedResults.NotFound();
 
+    private static async Task<Results<Ok<CheckResult>, NotFound>> CheckNow(
+        Guid id,
+        BeaconDb db,
+        SiteChecker checker,
+        CancellationToken cancel) =>
+        await db.Sites.AsNoTracking().SingleOrDefaultAsync(site => site.Id == id, cancel) is { } site
+            ? TypedResults.Ok(await checker.Check(site.Address, site.ExpectedText, cancel))
+            : TypedResults.NotFound();
+
     /// <summary>Turns the refusals of the database that a person can do something about into an answer.</summary>
```

```csharp change src/Beacon/Program.cs
+using Beacon.Checks;
 using Beacon.Data;
 using Beacon.Sites;
```

```csharp change src/Beacon/Program.cs
 builder.Services.AddSingleton(TimeProvider.System);
+builder.Services.AddChecks();
```

```quiz bk-q-106
Сервис создаёт `new HttpClient()` на каждую проверку, восемь раз в секунду. Что случится через час?
- [ ] Ничего, сборщик мусора всё уберёт
- [x] Могут кончиться свободные порты: закрытые соединения ещё какое-то время их держат
- [ ] Запросы станут быстрее
> Состояние называется TIME_WAIT. Его видно командой `ss -s`, и после первого такого вечера её не забывают.
```

## Проверяем проверяльщика

Чужой интернет в тестах использовать нельзя: сайт упадёт, и твоя сборка вместе с ним. Поднимем свой маленький сервер на свободном порту и научим его плохо себя вести: молчать, падать, обрывать, отправлять внутрь.

```csharp file tests/Beacon.Tests/BadSite.cs
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;

namespace Beacon.Tests;

/// <summary>A small site on a real port that knows how to fail in every way we care about.</summary>
public sealed class BadSite : IAsyncLifetime
{
    private readonly WebApplication _app;

    public BadSite()
    {
        var builder = WebApplication.CreateSlimBuilder();
        builder.WebHost.UseUrls("http://127.0.0.1:0");
        builder.Logging.ClearProviders();
        _app = builder.Build();
        _app.MapGet("/good", () => "Поезд 12 прибывает");
        _app.MapGet("/broken", () => Results.StatusCode(500));
        _app.MapGet("/moved", () => Results.Redirect("/good"));
        _app.MapGet("/silent", (CancellationToken cancel) => Task.Delay(Timeout.Infinite, cancel));
        _app.MapGet("/endless", async (HttpContext context) =>
        {
            while (!context.RequestAborted.IsCancellationRequested)
                await context.Response.WriteAsync(new string('x', 4096), context.RequestAborted);
        });
    }

    public string Address => _app.Urls.First();

    public async ValueTask InitializeAsync() => await _app.StartAsync();

    public ValueTask DisposeAsync() => _app.DisposeAsync();
}
```

```csharp file tests/Beacon.Tests/SiteCheckerTests.cs
using Beacon.Checks;
using Microsoft.Extensions.Options;

namespace Beacon.Tests;

public sealed class SiteCheckerTests(BadSite site) : IClassFixture<BadSite>
{
    private readonly CancellationToken _cancel = TestContext.Current.CancellationToken;

    [Theory]
    [InlineData("/good", null)]
    [InlineData("/good", "поезд 12")]
    [InlineData("/moved", "прибывает")]
    public async Task A_healthy_site_has_no_problem(string path, string? expectedText)
    {
        var result = await Checker().Check(site.Address + path, expectedText, _cancel);

        Assert.Null(result.Problem);
        Assert.Equal(200, result.StatusCode);
    }

    [Theory]
    [InlineData("/broken", null, "Сервер ответил кодом 500.")]
    [InlineData("/good", "Поезд 14", "На странице нет нужного текста.")]
    [InlineData("/endless", "Поезд 14", "На странице нет нужного текста.")]
    [InlineData("/silent", null, "Нет ответа за 1 с.")]
    public async Task Every_failure_is_explained(string path, string? expectedText, string problem)
    {
        var result = await Checker().Check(site.Address + path, expectedText, _cancel);

        Assert.False(result.Succeeded);
        Assert.Equal(problem, result.Problem);
    }

    [Theory]
    [InlineData("http://127.0.0.1:1/", "Не удаётся соединиться.")]
    [InlineData("http://no-such-site.invalid/", "Имя сайта не находится.")]
    public async Task Without_an_answer_there_is_no_status_code(string address, string problem)
    {
        var result = await Checker().Check(address, null, _cancel);

        Assert.Null(result.StatusCode);
        Assert.Equal(problem, result.Problem);
    }

    [Fact]
    public async Task The_way_into_our_own_network_is_closed_at_the_last_moment()
    {
        var result = await Checker(allowPrivateNetwork: false).Check(site.Address + "/good", null, _cancel);

        Assert.Equal("Адрес ведёт во внутреннюю сеть.", result.Problem);
    }

    [Fact]
    public async Task A_stopping_service_does_not_blame_the_site()
    {
        using var stopping = CancellationTokenSource.CreateLinkedTokenSource(_cancel);
        var check = Checker().Check(site.Address + "/silent", null, stopping.Token);

        await stopping.CancelAsync();

        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => check);
    }

    private static SiteChecker Checker(bool allowPrivateNetwork = true) => new(
        new HttpClient(OutsideConnection.CreateHandler(allowPrivateNetwork)),
        Options.Create(new CheckOptions { Timeout = TimeSpan.FromSeconds(1) }),
        TimeProvider.System);
}
```

Каждый способ сломаться — строка в таблице. Встретишь в жизни новый, добавь его в `BadSite`, и он больше не застанет врасплох. Адрес `no-such-site.invalid` выбран не случайно: окончание `.invalid` зарезервировано, такого сайта не будет никогда.

```order bk-q-107
Что делает проверка страницы, где нужен текст «Поезд 12»?
1. Спрашивает у DNS числа и выбрасывает внутренние
2. Соединяется и отправляет запрос
3. Ждёт заголовки, смотрит код ответа
4. Читает не больше мегабайта тела
5. Ищет текст и возвращает результат
> На каждом шаге может истечь время. Для нас это один и тот же ответ: сайт не справился вовремя.
```

## В реальной разработке

```work
Время ожидания, которого не было
Большая часть крупных аварий «всё лежит» начинается с запроса без ограничения по времени. Один сосед задумался, потоки и соединения заняты ожиданием, встают остальные. По умолчанию `HttpClient` ждёт сто секунд, а запрос к базе — тридцать. Для страницы, которую человек закроет через пять, это вечность.
> В проверке кода ищи каждый запрос наружу и спрашивай: сколько ждём и что делаем, когда не дождались?
```

## Что запомнить

- Поломка чужого сайта — это данные, а не исключение. Причину пиши словами для человека.
- Отличай «истекло время» от «закрываемся сами».
- Ограничивай всё, что приходит снаружи: время, размер, число перенаправлений.
- Адрес проверяют в момент соединения: `ConnectCallback` видит число, а не имя.
- `IHttpClientFactory` спасает и от кончившихся портов, и от устаревших адресов.
- Тестовый сервер, который умеет ломаться, честнее чужого интернета.
