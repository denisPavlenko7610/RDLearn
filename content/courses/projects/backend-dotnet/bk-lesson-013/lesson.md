# Инцидент: начало, причина, конец

Проверок — миллионы, а человеку нужно одно: «когда сломалось, что случилось и сколько длилось». Сегодня из потока ответов вырастут инциденты, а из них — честная доступность.

## Архив Горизонта

В старом журнале Веры на одну поломку приходилось тридцать строк: «не отвечает», «всё ещё не отвечает», «не отвечает»… А когда починили, никто не записал.

Вера завела новый журнал. Одна поломка — одна строка. У строки есть начало, причина и пустое место для конца.

## Одна строка на одну поломку

Инцидент — это отрезок времени с причиной. Пока поломка идёт, конец пустой. Вспомни `Outage` из шестого урока: ровно такая форма там и считалась. Правило придумали раньше таблицы, и теперь таблица повторяет правило, а не наоборот.

```csharp file src/Beacon/Incidents/Incident.cs
using Beacon.Core;
using Beacon.Sites;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Beacon.Incidents;

/// <summary>One breakdown from the first failed check to the first good one.</summary>
public sealed class Incident
{
    public Guid Id { get; init; } = Guid.CreateVersion7();
    public required Guid SiteId { get; init; }
    public required DateTimeOffset StartedAt { get; init; }
    public DateTimeOffset? EndedAt { get; set; }

    /// <summary>What the check that raised the alarm has seen.</summary>
    public required string Problem { get; init; }

    public Site? Site { get; init; }

    public Outage AsOutage() => new(StartedAt, EndedAt);
}

public sealed class IncidentTable : IEntityTypeConfiguration<Incident>
{
    public void Configure(EntityTypeBuilder<Incident> incident)
    {
        incident.Property(i => i.Problem).HasMaxLength(200);
        incident.HasOne(i => i.Site).WithMany().HasForeignKey(i => i.SiteId).OnDelete(DeleteBehavior.Cascade);
        incident.HasIndex(i => new { i.SiteId, i.StartedAt });
        incident.HasIndex(i => i.SiteId).IsUnique().HasFilter("ended_at IS NULL");
    }
}
```

Последний индекс — самая важная строка файла. Он **частичный и уникальный**: среди незакрытых инцидентов сайт встречается не больше одного раза. Ошибёмся в коде, запустим лишнюю копию, кто-то полезет в базу руками — вторую открытую поломку база просто не примет.

```quiz bk-q-131
Почему недостаточно проверить в коде, что открытого инцидента ещё нет?
- [ ] Код проверяет медленнее
- [x] Между проверкой и вставкой может вклиниться другая копия, а индекс видит всех
- [ ] В коде нельзя сравнить с null
> Тот же приём, что с одинаковыми адресами в восьмом уроке. Важное «не больше одного» всегда держит база.
```

## Когда началось на самом деле

Тревогу поднимает третья неудача. Но сайт сломался не в этот миг, а раньше, когда не прошла **первая** из трёх. Если записать время третьей, каждая поломка будет казаться на сорок секунд короче, а доступность — лучше правды.

То же с концом: закрываем после второй удачи, а починили к моменту первой. Выходит одно правило в обе стороны: граница — это начало той серии ответов, которая перевесила.

```csharp run
string checks = "+---------++";
int seconds = 20;

int alarm = (checks.IndexOf("---") + 2) * seconds;
int start = checks.IndexOf("---") * seconds;
int end = checks.IndexOf("++", checks.IndexOf("---")) * seconds;

Console.WriteLine($"тревога прозвучала на {alarm}-й секунде");
Console.WriteLine($"если начать с неё, простой {end - alarm} с");
Console.WriteLine($"честно, с первой неудачи, простой {end - start} с");
```

```text output
тревога прозвучала на 60-й секунде
если начать с неё, простой 140 с
честно, с первой неудачи, простой 180 с
```

```predict bk-q-132
Проверки шли каждые двадцать секунд. Когда начало и конец поломки?
---
using System.Linq;

var checks = new (int Second, bool Ok)[]
{
    (0, true), (20, false), (40, false), (60, false), (80, true), (100, true),
};
int start = checks.Where(c => !c.Ok).Take(3).Min(c => c.Second);
int end = checks.Where(c => c.Second > 60 && c.Ok).Take(2).Min(c => c.Second);
Console.WriteLine($"{start}-{end}");
= 20-80
> Тревога прозвучала на шестидесятой секунде, а отбой на сотой. В журнал попали честные 20 и 80.
```

Соберём это в маленький класс. Он работает с тем же `DbContext`, что и сохранение проверки, и сам **ничего не сохраняет**: всё запишется одной транзакцией вместе с проверкой и состоянием сайта. Либо изменится всё, либо ничего.

```csharp file src/Beacon/Incidents/IncidentBook.cs
using Beacon.Core;
using Beacon.Data;
using Beacon.Sites;
using Microsoft.EntityFrameworkCore;

namespace Beacon.Incidents;

/// <summary>Opens and closes incidents. The caller saves, so an incident appears together with the check that caused it.</summary>
public sealed class IncidentBook(BeaconDb db)
{
    public async Task Open(Site site, string problem, DateTimeOffset now, CancellationToken cancel)
    {
        var startedAt = await StartOfStreak(site.Id, AlertPolicy.Default.FailuresToOpen, now, cancel);
        db.Incidents.Add(new Incident { SiteId = site.Id, StartedAt = startedAt, Problem = problem });
    }

    public async Task Close(Site site, DateTimeOffset now, CancellationToken cancel) =>
        await End(site, await StartOfStreak(site.Id, AlertPolicy.Default.SuccessesToClose, now, cancel), cancel);

    /// <summary>The owner has paused the site or moved it to another address: nobody will ever see it recover.</summary>
    public Task Abandon(Site site, DateTimeOffset now, CancellationToken cancel) => End(site, now, cancel);

    private async Task End(Site site, DateTimeOffset endedAt, CancellationToken cancel)
    {
        var open = await db.Incidents.SingleOrDefaultAsync(i => i.SiteId == site.Id && i.EndedAt == null, cancel);
        if (open is not null)
            open.EndedAt = endedAt;
    }

    /// <summary>The change began with the first of the checks that agree with each other; the last of them is happening now.</summary>
    private async Task<DateTimeOffset> StartOfStreak(Guid siteId, int length, DateTimeOffset now, CancellationToken cancel)
    {
        var earlier = await db.Checks
            .Where(check => check.SiteId == siteId)
            .OrderByDescending(check => check.At)
            .Take(length - 1)
            .Select(check => check.At)
            .ToListAsync(cancel);
        return earlier.Append(now).Min();
    }
}
```

```fill bk-q-133
Почему метод не вызывает `SaveChangesAsync` сам?
---
await incidents.Open(site, problem, now, cancel);
db.Checks.Add(check);
await db.SaveChangesAsync(cancel); // запишется [[всё вместе|только инцидент|только проверка]]
> Если бы каждый класс сохранял сам, сбой посередине оставил бы проверку без инцидента. Сохраняет тот, кто видит работу целиком.
```

## Хвосты

Есть ещё два способа закончить поломку, о которых легко забыть. Владелец поставил сломанный сайт **на паузу**: проверок не будет, и инцидент останется открытым навсегда. Или поменял **адрес**: старая поломка к новому адресу не относится. В обоих случаях инцидент закрываем сейчас, а автомат возвращаем в начало.

Это и есть разница между «работает» и «доделано». Ищут такие хвосты простым вопросом: «что будет с начатым делом, если всё поменяется посередине?»

```csharp change src/Beacon/Sites/SiteEndpoints.cs
 using Beacon.Data;
+using Beacon.Incidents;
 using Microsoft.AspNetCore.Http.HttpResults;
```

```csharp change src/Beacon/Sites/SiteEndpoints.cs
         SiteChange input,
         BeaconDb db,
+        IncidentBook incidents,
         TimeProvider time,
```

```csharp change src/Beacon/Sites/SiteEndpoints.cs
         // The database compares this value while saving, so nobody can slip in between.
         db.Entry(site).Property(s => s.Revision).OriginalValue = input.Revision;
         site.Revision = input.Revision + 1;
+        var now = time.GetUtcNow();
+        if (input.IsPaused || input.CleanAddress != site.Address)
+        {
+            await incidents.Abandon(site, now, cancel);
+            site.Alert = default;
+        }
         site.Name = input.Name.Trim();
```

```csharp change src/Beacon/Sites/SiteEndpoints.cs
         site.IsPaused = input.IsPaused;
-        site.NextCheckAt = time.GetUtcNow();
+        site.NextCheckAt = now;
         if (await SaveProblem(db, cancel) is { } problem)
```

Теперь подключим инциденты к проверкам. Подчёркивание, которое мы оставили два урока назад, превращается в `action`.

```csharp change src/Beacon/Checks/CheckRunner.cs
 using Beacon.Data;
+using Beacon.Incidents;
 using Beacon.Sites;
```

```csharp change src/Beacon/Checks/CheckRunner.cs
-        await Save(scope.ServiceProvider.GetRequiredService<BeaconDb>(), claim, result, cancel);
-    }
+        await Save(scope.ServiceProvider, claim, result, cancel);
+    }
 
-    private async Task Save(BeaconDb db, Site claim, CheckResult result, CancellationToken cancel)
+    private async Task Save(IServiceProvider services, Site claim, CheckResult result, CancellationToken cancel)
     {
+        var db = services.GetRequiredService<BeaconDb>();
         await using var transaction = await db.Database.BeginTransactionAsync(cancel);
```

```csharp change src/Beacon/Checks/CheckRunner.cs
-        var (state, _) = AlertPolicy.Default.Next(site.Alert, result.Succeeded);
+        var (state, action) = AlertPolicy.Default.Next(site.Alert, result.Succeeded);
         site.Alert = state;
         site.NextCheckAt = CheckSchedule.Next(now, TimeSpan.FromSeconds(site.IntervalSeconds), state);
+
+        var incidents = services.GetRequiredService<IncidentBook>();
+        if (action == AlertAction.Open)
+            await incidents.Open(site, result.Problem!, now, cancel);
+        else if (action == AlertAction.Close)
+            await incidents.Close(site, now, cancel);
+
         db.Checks.Add(new Check
```

```csharp change src/Beacon/Data/BeaconDb.cs
 using Beacon.Checks;
+using Beacon.Incidents;
 using Beacon.Sites;
```

```csharp change src/Beacon/Data/BeaconDb.cs
     public DbSet<Check> Checks => Set<Check>();
+    public DbSet<Incident> Incidents => Set<Incident>();
```

```bash
dotnet ef migrations add Incidents --project src/Beacon --output-dir Data/Migrations
```

```order bk-q-134
Третья неудача подряд. Что записывается одной транзакцией?
1. Строку сайта закрывают и сверяют жетон аренды
2. Политика отвечает: открыть тревогу
3. Находят время первой неудачи в серии
4. Добавляют инцидент и проверку, меняют состояние сайта
5. Всё сохраняется вместе
> Погасни свет на любом шаге, и в базе не останется половины события.
```

## Показать людям

Дежурному нужен список: свежие сверху, по сайту или по всем. Листаем снова по ключу, только в обратную сторону. И сводка по сайту: доступность за тридцать дней, посчитанная правилом из шестого урока.

```csharp file src/Beacon/Incidents/IncidentEndpoints.cs
using System.ComponentModel.DataAnnotations;
using Beacon.Core;
using Beacon.Data;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace Beacon.Incidents;

/// <param name="EndedAt">Empty while the site is still down.</param>
public sealed record IncidentView(
    Guid Id,
    Guid SiteId,
    string SiteName,
    DateTimeOffset StartedAt,
    DateTimeOffset? EndedAt,
    string Problem);

/// <param name="Availability">Percent of time without incidents; empty for a site that was added this very moment.</param>
/// <param name="Since">The window starts here: thirty days ago or when the site was added.</param>
public sealed record SiteSummary(string? Availability, DateTimeOffset Since, int Incidents, int DowntimeMinutes);

public static class IncidentEndpoints
{
    private static readonly TimeSpan Window = TimeSpan.FromDays(30);

    public static void MapIncidents(this IEndpointRouteBuilder routes)
    {
        routes.MapGet("/api/incidents", List).WithTags("Incidents");
        routes.MapGet("/api/sites/{id:guid}/summary", Summary).WithTags("Incidents");
    }

    private static async Task<Page<IncidentView>> List(
        BeaconDb db,
        CancellationToken cancel,
        Guid? siteId = null,
        Guid? before = null,
        [Range(1, 100)] int limit = 50)
    {
        var rows = await db.Incidents
            .Where(incident => siteId == null || incident.SiteId == siteId)
            .Where(incident => before == null || incident.Id < before)
            .OrderByDescending(incident => incident.Id)
            .Take(limit + 1)
            .Select(incident => new IncidentView(
                incident.Id,
                incident.SiteId,
                incident.Site!.Name,
                incident.StartedAt,
                incident.EndedAt,
                incident.Problem))
            .ToListAsync(cancel);
        return Page<IncidentView>.From(rows, limit, incident => incident.Id);
    }

    private static async Task<Results<Ok<SiteSummary>, NotFound>> Summary(
        Guid id,
        BeaconDb db,
        TimeProvider time,
        CancellationToken cancel)
    {
        var createdAt = await db.Sites
            .Where(site => site.Id == id)
            .Select(site => (DateTimeOffset?)site.CreatedAt)
            .SingleOrDefaultAsync(cancel);
        if (createdAt is null)
            return TypedResults.NotFound();

        var now = time.GetUtcNow();
        var since = createdAt.Value > now - Window ? createdAt.Value : now - Window;
        var incidents = await db.Incidents
            .AsNoTracking()
            .Where(incident => incident.SiteId == id && (incident.EndedAt == null || incident.EndedAt > since))
            .ToListAsync(cancel);

        var outages = incidents.Select(incident => incident.AsOutage()).ToList();
        var percent = Availability.Percent(since, now, outages);
        return TypedResults.Ok(new SiteSummary(
            percent is null ? null : Availability.Format(percent.Value),
            since,
            incidents.Count,
            (int)Math.Ceiling(Availability.Downtime(since, now, outages).TotalMinutes)));
    }
}
```

Запрос `Select` сразу собирает `IncidentView`, и EF превращает `incident.Site!.Name` в `JOIN`. Если бы мы сначала загрузили инциденты, а потом у каждого спросили имя сайта, вышло бы пятьдесят один запрос вместо одного. Это **проблема N+1**, самый частый ответ на вопрос «почему страница медленная?». Увидеть её легко: включи журнал запросов и посчитай строки.

```bug bk-q-135
Список из пятидесяти инцидентов делает пятьдесят один запрос. Какая строка виновата?
---
var incidents = await db.Incidents.Take(50).ToListAsync();
foreach (var incident in incidents)
{
    var site = await db.Sites.FindAsync(incident.SiteId);  <-
    result.Add(new View(incident.Id, site!.Name));
}
> Запрос внутри цикла. Перенеси имя в `Select`, и база соединит таблицы сама.
```

```csharp change src/Beacon/Program.cs
 using Beacon.Data;
+using Beacon.Incidents;
 using Beacon.Sites;
```

```csharp change src/Beacon/Program.cs
 builder.Services.AddChecks();
+builder.Services.AddScoped<IncidentBook>();
```

```csharp change src/Beacon/Program.cs
 app.MapSites();
+app.MapIncidents();
```

## История целиком

Теперь можно сыграть настоящую ночь: сайт ломается, чинится, и мы смотрим, что осталось в журнале. Чтобы не повторять «запусти проход, подвинь часы», вынесем это в `BeaconApp`.

```csharp change tests/Beacon.Tests/BeaconApp.cs
+using Beacon.Checks;
 using Beacon.Data;
 using Beacon.Tests;
```

```csharp change tests/Beacon.Tests/BeaconApp.cs
+    /// <summary>One pass of the worker; then twenty seconds go by, enough for a site in doubt to be due again.</summary>
+    public async Task Pass(int times = 1)
+    {
+        for (int i = 0; i < times; i++)
+        {
+            await Services.GetRequiredService<CheckRunner>().RunDue(TestContext.Current.CancellationToken);
+            Time.Advance(TimeSpan.FromSeconds(20));
+        }
+    }
+
     /// <summary>Looks into the database past the API, the way another program would.</summary>
```

```csharp file tests/Beacon.Tests/IncidentTests.cs
using System.Net.Http.Json;
using Beacon.Data;
using Beacon.Incidents;
using Beacon.Sites;
using Microsoft.EntityFrameworkCore;

namespace Beacon.Tests;

public sealed class IncidentTests : IAsyncLifetime
{
    private readonly BeaconApp _app = new();
    private readonly CancellationToken _cancel = TestContext.Current.CancellationToken;
    private HttpClient _client = null!;
    private SiteView _site = null!;

    public async ValueTask InitializeAsync()
    {
        await _app.InitializeAsync();
        _client = _app.CreateClient();
        _site = await _client.AddSite();
    }

    public ValueTask DisposeAsync() => _app.DisposeAsync();

    [Fact]
    public async Task A_breakdown_is_one_line_with_honest_borders()
    {
        var broken = _app.Time.GetUtcNow();
        _app.Internet.Break(_site.Address);
        await _app.Pass(times: 3);
        await _app.Pass(times: 6);

        var repaired = _app.Time.GetUtcNow();
        _app.Internet.Repair(_site.Address);
        await _app.Pass(times: 5);

        var incident = Assert.Single(await Incidents());
        Assert.Equal(broken, incident.StartedAt);
        Assert.Equal("Сервер ответил кодом 500.", incident.Problem);
        Assert.InRange(incident.EndedAt!.Value, repaired, repaired.AddMinutes(1));
        Assert.Equal("up", (await Load()).Status);
    }

    [Fact]
    public async Task Two_failures_leave_no_trace()
    {
        _app.Internet.Break(_site.Address);
        await _app.Pass(times: 2);
        _app.Internet.Repair(_site.Address);
        await _app.Pass(times: 5);

        Assert.Empty(await Incidents());
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task Pausing_or_moving_a_broken_site_ends_its_incident(bool pause)
    {
        _app.Internet.Break(_site.Address);
        await _app.Pass(times: 3);
        var address = pause ? _site.Address : Http.NewAddress();

        var response = await _client.PutAsJsonAsync(
            $"/api/sites/{_site.Id}",
            new { name = _site.Name, address, revision = _site.Revision, isPaused = pause },
            _cancel);

        response.EnsureSuccessStatusCode();
        Assert.NotNull(Assert.Single(await Incidents()).EndedAt);
        Assert.Equal(pause ? "paused" : "up", (await Load()).Status);
    }

    [Fact]
    public async Task The_database_refuses_a_second_open_incident()
    {
        Incident Open() => new() { SiteId = _site.Id, StartedAt = _app.Time.GetUtcNow(), Problem = "Проверка" };

        await Assert.ThrowsAsync<DbUpdateException>(() => _app.Read(async db =>
        {
            db.Incidents.AddRange(Open(), Open());
            return await db.SaveChangesAsync(_cancel);
        }));
    }

    [Fact]
    public async Task The_summary_counts_time_since_the_site_was_added()
    {
        _app.Internet.Break(_site.Address);
        await _app.Pass(times: 3);
        _app.Time.Advance(TimeSpan.FromMinutes(9));

        var summary = await _client.GetFromJsonAsync<SiteSummary>($"/api/sites/{_site.Id}/summary", _cancel);

        Assert.Equal("0%", summary!.Availability);
        Assert.Equal(1, summary.Incidents);
        Assert.Equal(10, summary.DowntimeMinutes);
        Assert.Equal(_app.Time.GetUtcNow().AddMinutes(-10), summary.Since);
    }

    private async Task<IReadOnlyList<IncidentView>> Incidents() =>
        (await _client.GetFromJsonAsync<Page<IncidentView>>($"/api/incidents?siteId={_site.Id}", _cancel))!.Items;

    private async Task<SiteView> Load() => (await _client.GetFromJsonAsync<SiteView>($"/api/sites/{_site.Id}", _cancel))!;
}
```

В первом тесте после починки пять проходов, а не два. Пока сайт уверенно лежит, мы заглядываем к нему раз в минуту, и первая удача приходит не сразу. Поэтому и конец поломки известен с точностью до минуты: точнее, чем проверяем, знать нельзя.

Читай имена тестов подряд: «поломка — это одна строка с честными границами», «две неудачи не оставляют следа», «пауза заканчивает инцидент». Это готовое описание того, как ведёт себя Маяк, и оно не может устареть незаметно.

```quiz bk-q-136
Собеседующий: «Как вы считаете доступность?» Какой ответ показывает глубину?
- [ ] Делю удачные проверки на все
- [x] По времени: складываю инциденты в окне, сливаю наложения, учитываю начало первой неудачи и округляю вниз
- [ ] Беру число из панели
> Каждое слово этого ответа — решение, которое ты принял и можешь обосновать.
```

## Причина и следствие

Мы записываем то, что **увидел Маяк**: «код 500». Почему это случилось, он не знает. Настоящую причину напишет человек, когда разберётся, и место для неё пригодится: «кончилось место на диске». Хорошее упражнение на вечер: добавь инциденту поле `Note` и адрес `PUT /api/incidents/{id}/note`. Все приёмы у тебя уже есть.

```pairs bk-q-137
Что откуда берётся?
начало инцидента = время первой неудачи в серии
описание = ответ третьей, решающей проверки
конец = время первой удачи в серии
настоящая причина = человек, который всё починил
> Программа честно пишет, что видела. Выводы оставляет людям.
```

## В реальной разработке

```work
Разбор без виноватых
После серьёзной аварии хорошая команда пишет короткий разбор: что видели пользователи, хронология по минутам, причина, что поможет не повторить. Имён виноватых в нём нет. Человек, который ошибся, знает о дыре больше всех, и если за правду ругают, правды не будет. Хронологию почти целиком даёт журнал инцидентов.
> Попроси на собеседовании рассказать о последнем разборе. Если его не было, спроси почему.
```

## Что запомнить

- Инцидент — отрезок времени с причиной. Пока идёт, конец пустой.
- Границы — это первая неудача и первая удача, а не момент тревоги.
- «Не больше одного открытого» держит частичный уникальный индекс.
- Связанные изменения сохраняет одной транзакцией тот, кто видит работу целиком.
- Ищи хвосты: что будет с начатым, если всё поменяется посередине?
- Запрос внутри цикла — это N+1. Имя соседа бери в `Select`.
