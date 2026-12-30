# Работа, которую никто не просил

До сих пор сервис отвечал на вопросы. Сегодня он начнёт действовать сам: раз в секунду смотреть, кого пора проверить, проверять десятки сайтов одновременно и записывать, что увидел.

## Архив Горизонта

Сэм обходил столики раз в час. За час чай успевал остыть у всех. Тогда он стал ходить чаще, но подолгу стоял у каждого и ждал, пока допьют. Последние столики чая так и не увидели.

«Ходить надо часто, — понял Сэм, — а ждать одновременно».

## Таймер или список дел

Первая мысль: завести на каждый сайт свой таймер. Пятьсот сайтов — пятьсот таймеров в памяти. Сервис перезапустился, и все пятьсот забыты. Добавили сайт через API в другой копии сервиса, а эта о нём не знает.

Поэтому время следующей проверки лежит **в базе**. Сервис раз в секунду спрашивает: «у кого `next_check_at` уже наступил?». Перезапуск ничего не теряет: дела, которые пропустили, просто окажутся первыми в списке. А индекс из седьмого урока отвечает на этот вопрос за доли миллисекунды.

```diagram
Список дел <data> | таблица sites | next_check_at
Работник <class> | раз в секунду | CheckWorker
Проверки <step> | до 50 сразу | SiteChecker
---
Работник -> Список дел: кого пора?
Работник -> Проверки: разом
Проверки -> Список дел: когда снова
> Память сервиса пуста. Всё, что нужно помнить, лежит в таблице.
```

```quiz bk-q-111
Сервис был выключен пять минут. Что будет после запуска?
- [ ] Проверки продолжатся с того места, где остановились таймеры
- [x] У всех сайтов время уже прошло, и они окажутся в списке первыми
- [ ] Придётся добавить сайты заново
> Просроченные дела сами встают в начало очереди. Отдельного кода для восстановления нет.
```

## Когда проверить снова

В пятом уроке мы обещали: после первой неудачи проверять чаще, чтобы три неудачи подряд уложились в минуту. Это правило предметной области, поэтому место ему в `Beacon.Core`.

```csharp file src/Beacon.Core/CheckSchedule.cs
namespace Beacon.Core;

/// <summary>Says when to look again: often while something is changing, calmly the rest of the time.</summary>
public static class CheckSchedule
{
    public static readonly TimeSpan WhenInDoubt = TimeSpan.FromSeconds(20);

    public static DateTimeOffset Next(DateTimeOffset now, TimeSpan interval, AlertState state)
    {
        bool inDoubt = state.Streak > 0;
        return now + (inDoubt && interval > WhenInDoubt ? WhenInDoubt : interval);
    }
}
```

«В сомнении» — это когда последние ответы спорят с тем, что мы думаем: сайт считался живым, а проверка не прошла, или наоборот. Именно тогда хочется узнать правду скорее. Если сайт лежит уже час и всё так же молчит, спешить некуда.

```csharp run
var plain = TimeSpan.FromSeconds(60);
var quick = TimeSpan.FromSeconds(20);

Console.WriteLine($"каждую минуту:   тревога через {2 * plain.TotalSeconds} с после первой неудачи");
Console.WriteLine($"чаще в сомнении: тревога через {2 * quick.TotalSeconds} с после первой неудачи");
Console.WriteLine($"худший случай:   {plain.TotalSeconds + 2 * quick.TotalSeconds} с от самой поломки");
```

```text output
каждую минуту:   тревога через 120 с после первой неудачи
чаще в сомнении: тревога через 40 с после первой неудачи
худший случай:   100 с от самой поломки
```

Сто секунд в худшем случае. В требованиях из первого урока стояло «не позже двух минут», и мы уложились. Вот так числа из README становятся кодом.

## Что запоминаем

Каждую проверку записываем строкой. Она мала, но их будет двести шестьдесят миллионов в год, поэтому лишних полей здесь нет, а номер — обычный растущий `bigint`: восемь байт вместо шестнадцати.

```csharp file src/Beacon/Checks/Check.cs
using Beacon.Sites;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Beacon.Checks;

/// <summary>One visit to a site. There are hundreds of millions of these, so every column has to earn its place.</summary>
public sealed class Check
{
    public long Id { get; private set; }
    public required Guid SiteId { get; init; }
    public required DateTimeOffset At { get; init; }
    public required int Milliseconds { get; init; }
    public int? StatusCode { get; init; }

    /// <summary>Empty when the check succeeded.</summary>
    public string? Problem { get; init; }
}

public sealed class CheckTable : IEntityTypeConfiguration<Check>
{
    public void Configure(EntityTypeBuilder<Check> check)
    {
        check.Property(c => c.Problem).HasMaxLength(200);
        check.HasOne<Site>().WithMany().HasForeignKey(c => c.SiteId).OnDelete(DeleteBehavior.Cascade);
        check.HasIndex(c => new { c.SiteId, c.At });
    }
}
```

Индекс составной: сначала сайт, потом время. Он годится для вопроса «проверки этого сайта за последний час» и не годится для «все проверки за последний час». Порядок колонок в индексе — как в телефонной книге: по фамилии ищешь мгновенно, по имени листаешь всю.

```csharp change src/Beacon/Data/BeaconDb.cs
+using Beacon.Checks;
 using Beacon.Sites;
```

```csharp change src/Beacon/Data/BeaconDb.cs
     public DbSet<Site> Sites => Set<Site>();
+    public DbSet<Check> Checks => Set<Check>();
```

```bash
dotnet ef migrations add Checks --project src/Beacon --output-dir Data/Migrations
```

```quiz bk-q-112
Индекс по `(site_id, at)`. Какой запрос он ускорит?
- [x] Последние двадцать проверок сайта «Табло»
- [ ] Все неудачные проверки за сегодня по всем сайтам
- [ ] Сайты с самым медленным ответом
> Индекс работает слева направо. Без `site_id` в условии его начало неизвестно.
```

## Один проход

Отделим «что сделать за один раз» от «когда это делать». Класс `CheckRunner` умеет ровно один проход: взял просроченные, проверил, записал. Таймера в нём нет, поэтому в тесте его можно просто вызвать.

```csharp file src/Beacon/Checks/CheckRunner.cs
using Beacon.Core;
using Beacon.Data;
using Beacon.Sites;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Beacon.Checks;

/// <summary>Does everything that is due now. When to come back is not its business.</summary>
public sealed class CheckRunner(
    IServiceScopeFactory scopes,
    IOptions<CheckOptions> options,
    TimeProvider time,
    ILogger<CheckRunner> log)
{
    /// <returns>How many sites were visited.</returns>
    public async Task<int> RunDue(CancellationToken cancel)
    {
        var due = await FindDue(cancel);
        var parallel = new ParallelOptions { MaxDegreeOfParallelism = options.Value.Parallel, CancellationToken = cancel };
        await Parallel.ForEachAsync(due, parallel, async (site, stop) =>
        {
            try
            {
                await Visit(site, stop);
            }
            catch (Exception error) when (!stop.IsCancellationRequested)
            {
                log.LogError(error, "Could not check site {SiteId}", site.Id);
            }
        });
        return due.Count;
    }

    private async Task<List<Site>> FindDue(CancellationToken cancel)
    {
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<BeaconDb>();
        var now = time.GetUtcNow();
        return await db.Sites
            .AsNoTracking()
            .Where(site => !site.IsPaused && site.NextCheckAt <= now)
            .OrderBy(site => site.NextCheckAt)
            .Take(options.Value.Parallel * 2)
            .ToListAsync(cancel);
    }

    private async Task Visit(Site site, CancellationToken cancel)
    {
        await using var scope = scopes.CreateAsyncScope();
        var checker = scope.ServiceProvider.GetRequiredService<SiteChecker>();
        var result = await checker.Check(site.Address, site.ExpectedText, cancel);

        var db = scope.ServiceProvider.GetRequiredService<BeaconDb>();
        var now = time.GetUtcNow();
        db.Checks.Add(new Check
        {
            SiteId = site.Id,
            At = now,
            Milliseconds = result.Milliseconds,
            StatusCode = result.StatusCode,
            Problem = result.Problem,
        });
        await db.SaveChangesAsync(cancel);

        var (state, _) = AlertPolicy.Default.Next(site.Alert, result.Succeeded);
        var next = CheckSchedule.Next(now, TimeSpan.FromSeconds(site.IntervalSeconds), state);
        await db.Sites
            .Where(s => s.Id == site.Id)
            .ExecuteUpdateAsync(
                set => set
                    .SetProperty(s => s.IsDown, state.IsOpen)
                    .SetProperty(s => s.Streak, state.Streak)
                    .SetProperty(s => s.NextCheckAt, next),
                cancel);
    }
}
```

**Область на каждую проверку.** `DbContext` не умеет работать из двух потоков сразу: он помнит прочитанное, и потоки перепутали бы эту память. У запроса HTTP область своя, а в фоне её создаём сами: одна проверка — одна область — один контекст. Ошибка «A second operation was started on this context» почти всегда об этом.

**Ошибка одного не мешает другим.** Исключение внутри `ForEachAsync` остановило бы весь проход. Поэтому ловим его возле каждого сайта и пишем в журнал, с номером, по которому найдём.

**Действие тревоги пока выбрасываем:** подчёркивание в `var (state, _)`. Им займётся тринадцатый урок.

```csharp change src/Beacon/Checks/CheckOptions.cs
     public TimeSpan Timeout { get; set; } = TimeSpan.FromSeconds(10);
+
+    /// <summary>How many sites one copy of the service visits at the same moment.</summary>
+    [Range(1, 500)]
+    public int Parallel { get; set; } = 50;
+
+    /// <summary>Tests switch the clock off and ask for every pass themselves.</summary>
+    public bool RunByItself { get; set; } = true;
```

```pairs bk-q-113
Что случится, если это убрать?
своя область на проверку = два потока возьмутся за один DbContext
catch возле каждого сайта = один сбой остановит весь проход
MaxDegreeOfParallelism = пятьсот соединений разом и нехватка памяти
OrderBy по NextCheckAt = кто-то будет ждать вечно, пока лезут новые
> Последнее называют голоданием: дело есть, а очередь до него не доходит.
```

## Служба

`BackgroundService` — это метод, который запускается вместе с приложением и живёт, пока его не попросят остановиться. `PeriodicTimer` будит нас раз в секунду и, что важно, не накапливает пропущенные удары: если проход занял пять секунд, мы не получим пять вызовов подряд.

```csharp file src/Beacon/Checks/CheckWorker.cs
using Microsoft.Extensions.Options;

namespace Beacon.Checks;

/// <summary>Calls the runner every second and never dies because of one bad pass.</summary>
public sealed class CheckWorker(
    CheckRunner runner,
    IOptions<CheckOptions> options,
    TimeProvider time,
    ILogger<CheckWorker> log) : BackgroundService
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
                await runner.RunDue(stop);
            }
            catch (Exception error) when (!stop.IsCancellationRequested)
            {
                log.LogError(error, "A pass of checks failed, the next one starts in a second");
            }
        }
    }
}
```

`catch` здесь спасает от неприятного поведения: если `ExecuteAsync` бросит исключение, .NET остановит **всё приложение**. База моргнула на секунду, запрос не прошёл — и сервис закрылся целиком. Мы пишем в журнал и пробуем снова через секунду.

Почему в одном месте ошибку глотаем, а в другом учим падать громко? Вопрос в том, есть ли смысл пробовать снова. Неверная настройка сама не исправится. База, скорее всего, вернётся.

```csharp change src/Beacon/Checks/CheckServices.cs
             .RemoveAllLoggers();
+        services.AddSingleton<CheckRunner>();
+        services.AddHostedService<CheckWorker>();
         return services;
```

```bug bk-q-114
Служба отработала один раз и замолчала навсегда, в журнале пусто. Какая строка виновата?
---
protected override async Task ExecuteAsync(CancellationToken stop)
{
    await runner.RunDue(stop);  <-
}
> Без цикла метод просто закончился. Для .NET это не ошибка: служба сделала своё дело.
```

```quiz bk-q-115
Проход занял три секунды, таймер настроен на одну. Что будет?
- [ ] Запустятся три прохода одновременно
- [x] Следующий проход начнётся сразу после этого, и он будет один
- [ ] Таймер сломается
> `PeriodicTimer` ждёт, пока мы сами придём за следующим ударом. С `System.Threading.Timer` проходы наложились бы друг на друга.
```

## Время в руках теста

Проверить «через минуту придёт снова» можно, подождав минуту. Лучше подменить часы. Пакет `Microsoft.Extensions.TimeProvider.Testing` даёт `FakeTimeProvider`: время стоит, пока тест не передвинет его сам. Вот зачем мы везде спрашивали время у `TimeProvider`.

Подменим и интернет: в тестах работника важно не как устроен HTTP, а что записано после ответа. Обработчик-подделка отвечает так, как скажет тест.

```xml change Directory.Packages.props
     <PackageVersion Include="Microsoft.Extensions.Diagnostics.HealthChecks.EntityFrameworkCore" Version="10.0.16" />
+    <PackageVersion Include="Microsoft.Extensions.TimeProvider.Testing" Version="10.11.1" />
```

```xml change tests/Beacon.Tests/Beacon.Tests.csproj
     <PackageReference Include="Microsoft.AspNetCore.Mvc.Testing" />
+    <PackageReference Include="Microsoft.Extensions.TimeProvider.Testing" />
```

```csharp file tests/Beacon.Tests/FakeInternet.cs
using System.Collections.Concurrent;
using System.Net;

namespace Beacon.Tests;

/// <summary>Answers instead of real sites. Everything works until a test breaks it.</summary>
public sealed class FakeInternet : HttpMessageHandler
{
    private readonly ConcurrentDictionary<string, HttpStatusCode> _answers = new();
    private readonly ConcurrentBag<string> _visits = [];

    public void Break(string address) => _answers[address] = HttpStatusCode.InternalServerError;

    public void Repair(string address) => _answers.TryRemove(address, out _);

    public int VisitsTo(string address) => _visits.Count(visited => visited == address);

    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancel)
    {
        var address = request.RequestUri!.AbsoluteUri;
        _visits.Add(address);
        return Task.FromResult(new HttpResponseMessage(_answers.GetValueOrDefault(address, HttpStatusCode.OK)));
    }
}
```

```csharp change tests/Beacon.Tests/BeaconApp.cs
 using Microsoft.AspNetCore.Mvc.Testing;
+using Microsoft.AspNetCore.TestHost;
 using Microsoft.EntityFrameworkCore;
 using Microsoft.Extensions.DependencyInjection;
+using Microsoft.Extensions.Http;
+using Microsoft.Extensions.Time.Testing;
```

```csharp change tests/Beacon.Tests/BeaconApp.cs
     private readonly string _connection = $"{TestServer};Database=beacon_test_{Guid.NewGuid():N}";
 
+    public FakeTimeProvider Time { get; } = new(new DateTimeOffset(2032, 6, 1, 12, 0, 0, TimeSpan.Zero));
+
+    public FakeInternet Internet { get; } = new();
+
     public async ValueTask InitializeAsync() => await UseDatabase(db => db.Database.MigrateAsync());
```

```csharp change tests/Beacon.Tests/BeaconApp.cs
         builder.UseSetting("Logging:LogLevel:Default", "Warning");
+        builder.UseSetting("Checks:RunByItself", "false");
+        builder.ConfigureTestServices(services =>
+        {
+            services.AddSingleton<TimeProvider>(Time);
+            services.ConfigureAll<HttpClientFactoryOptions>(options =>
+                options.HttpMessageHandlerBuilderActions.Add(handler => handler.PrimaryHandler = Internet));
+        });
     }
```

Теперь история целиком: сайт проверили, рано идти снова, прошла минута — пошли. Для этих тестов поднимем **отдельное** приложение со своей базой, потому что проход берёт все просроченные сайты подряд, и чужие ему мешали бы.

```csharp file tests/Beacon.Tests/CheckRunnerTests.cs
using Beacon.Checks;
using Beacon.Sites;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Beacon.Tests;

public sealed class CheckRunnerTests : IAsyncLifetime
{
    private readonly BeaconApp _app = new();
    private readonly CancellationToken _cancel = TestContext.Current.CancellationToken;

    public ValueTask InitializeAsync() => _app.InitializeAsync();

    public ValueTask DisposeAsync() => _app.DisposeAsync();

    [Fact]
    public async Task A_site_is_visited_once_per_interval()
    {
        var site = await _app.CreateClient().AddSite();

        Assert.Equal(1, await Run());
        Assert.Equal(0, await Run());
        _app.Time.Advance(TimeSpan.FromSeconds(60));
        Assert.Equal(1, await Run());

        Assert.Equal(2, _app.Internet.VisitsTo(site.Address));
        Assert.Equal(2, await _app.Read(db => db.Checks.CountAsync(check => check.SiteId == site.Id, _cancel)));
    }

    [Fact]
    public async Task A_failure_brings_the_next_check_closer()
    {
        var site = await _app.CreateClient().AddSite();
        _app.Internet.Break(site.Address);

        await Run();
        _app.Time.Advance(TimeSpan.FromSeconds(20));
        Assert.Equal(1, await Run());
        _app.Time.Advance(TimeSpan.FromSeconds(20));
        Assert.Equal(1, await Run());

        Assert.True((await Load(site)).IsDown);
    }

    [Fact]
    public async Task A_paused_site_is_left_in_peace()
    {
        var client = _app.CreateClient();
        var site = await client.AddSite();
        await _app.Read(db => db.Sites.ExecuteUpdateAsync(set => set.SetProperty(s => s.IsPaused, true), _cancel));

        Assert.Equal(0, await Run());
        Assert.Equal(0, _app.Internet.VisitsTo(site.Address));
    }

    private Task<int> Run() => _app.Services.GetRequiredService<CheckRunner>().RunDue(_cancel);

    private Task<Site> Load(SiteView site) => _app.Read(db => db.Sites.AsNoTracking().SingleAsync(s => s.Id == site.Id, _cancel));
}
```

Минута проходит за одну строку. Тесты со временем, которые по-настоящему ждут, — первые кандидаты в мигающие: на загруженном сервере сборки «секунда» легко превращается в три.

```predict bk-q-116
Время стоит, пока его не двинут. Что напечатает код?
---
var now = new DateTime(2032, 6, 1, 12, 0, 0);
var next = now.AddSeconds(60);

Console.Write(now >= next ? "пора " : "рано ");
now = now.AddSeconds(59);
Console.Write(now >= next ? "пора " : "рано ");
now = now.AddSeconds(1);
Console.WriteLine(now >= next ? "пора" : "рано");
= рано рано пора
> Проверена сама граница. С настоящими часами попасть ровно в неё нельзя.
```

## Маяк ожил

Запусти сервис, добавь через `Beacon.http` свой сайт и `https://example.com`, подожди минуту. В базе появились строки, а ты ничего не нажимал.

```bash
dotnet ef database update --project src/Beacon
dotnet run --project src/Beacon
docker compose exec db psql -U beacon -c "select at, milliseconds, status_code, problem from checks order by id desc limit 5"
```

```order bk-q-117
Что происходит за один удар таймера?
1. Запрос в базу: у кого время уже наступило
2. До пятидесяти сайтов проверяются одновременно
3. Каждый ответ записывается строкой в checks
4. Политика тревоги считает новое состояние
5. Сайту назначают время следующей проверки
> Всё это укладывается в две сотни строк. Остальное сделали база и .NET.
```

## В реальной разработке

```work
Когда хватает фоновой службы, а когда нет
Для работы внутри одного сервиса `BackgroundService` и таблицы достаточно. Библиотеки Hangfire и Quartz добавляют расписания вида «каждый вторник», повторы и страницу со списком задач. Очередь сообщений нужна, когда работу раздают разным сервисам. Начинают с простого и меняют, когда появилась причина, а не статья в блоге.
> Хороший ответ на «почему не Hangfire»: «мне нужна одна таблица и один запрос, я могу объяснить каждую строку».
```

## Что запомнить

- Время следующего дела храни в базе: перезапуск ничего не теряет.
- Отделяй «один проход» от «когда его делать»: проход легко проверить.
- В фоне область и `DbContext` создают сами, по одному на каждое дело.
- Ошибка одного дела не должна остановить остальные, а ошибка прохода — всё приложение.
- Одновременность ограничивают числом.
- `TimeProvider` позволяет тесту управлять временем.
