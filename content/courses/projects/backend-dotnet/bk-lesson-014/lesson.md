# Двести миллионов строк и одна страница

В первом уроке мы насчитали двести шестьдесят миллионов строк в год. Пора с ними встретиться: сжать, проиндексировать, выбросить лишнее. И каждое решение подкрепить числом, а не верой.

## Архив Горизонта

Арсен хранил все записи камер: вдруг пригодятся. Когда понадобилась одна минута с прошлой осени, её искали три дня.

«Хранить всё — значит не найти ничего, — сказал Арсен. — Оставь ответы, а сырьё выброси».

## Какие вопросы задают старым данным

Прежде чем сжимать, спроси, что будут искать. За последний час владелец хочет видеть каждую проверку. За прошлую неделю ему нужен график: сколько было неудач и насколько быстро отвечал сайт **по часам**. Отдельная проверка в 14:03 полгода назад не интересна никому. А инциденты мы храним отдельно и вечно, их мало.

Значит, сырые проверки живут неделю, а из каждых шестидесяти получается одна строка-итог. Этот приём называют **агрегацией**, или свёрткой, а подход целиком — разными сроками хранения.

```csharp run
long raw = 500L * 60 * 24;
long hourly = 500L * 24;

Console.WriteLine($"сырых строк в день: {raw}");
Console.WriteLine($"итогов в день: {hourly}, в {raw / hourly} раз меньше");
Console.WriteLine($"неделя сырых и год итогов: {raw * 7 + hourly * 365}");
Console.WriteLine($"год сырых: {raw * 365}");
```

```text output
сырых строк в день: 720000
итогов в день: 12000, в 60 раз меньше
неделя сырых и год итогов: 9420000
год сырых: 262800000
```

Девять с половиной миллионов вместо двухсот шестидесяти. И в отличие от «удалим старое и забудем», ни один нужный ответ не пропал.

```quiz bk-q-141
Что навсегда потеряется при таком сжатии?
- [ ] Число неудач за час
- [ ] Самый медленный ответ за час
- [x] Возможность задать новый вопрос к старым данным: например, «сколько ответов были дольше секунды?»
> Сжатие отвечает только на вопросы, о которых подумали заранее. Поэтому список вопросов — часть решения, и его пишут словами.
```

## Что складывается, а что нет

Из итогов часов хочется получить итог дня. Количество складывается: `60 + 60`. Максимум берётся из максимумов. Среднее **не** складывается: среднее из 100 и 300 — это 200, только если проверок было поровну. Поэтому вместо среднего храним сумму и количество и делим в конце.

Совсем плохо с **перцентилями**. «Девяносто пять процентов ответов быстрее 300 мс» по двум часам не вычислить из двух таких же чисел никаким способом. Если они понадобятся, хранят гистограмму: сколько ответов попало в каждый промежуток.

```predict bk-q-142
За первый час десять проверок по 100 мс, за второй девяносто по 300 мс. Каково среднее?
---
using System.Linq;

var hours = new (int Count, int Average)[] { (10, 100), (90, 300) };
double wrong = hours.Average(h => h.Average);
double right = hours.Sum(h => (double)h.Count * h.Average) / hours.Sum(h => h.Count);
Console.WriteLine($"{wrong} {right}");
= 200 280
> Среднее из средних соврало на сорок процентов. Ошибка встречается в отчётах крупных компаний.
```

```csharp file src/Beacon/History/HourStats.cs
using Beacon.Sites;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Beacon.History;

/// <summary>What is left of an hour of checks: only numbers that can be added up further.</summary>
public sealed class HourStats
{
    public required Guid SiteId { get; init; }
    public required DateTimeOffset Hour { get; init; }
    public required int Total { get; init; }
    public required int Failed { get; init; }

    /// <summary>The sum and not the average: averages of hours do not give the average of a day.</summary>
    public required long SumMilliseconds { get; init; }

    public required int MaxMilliseconds { get; init; }
}

public sealed class HourStatsTable : IEntityTypeConfiguration<HourStats>
{
    public void Configure(EntityTypeBuilder<HourStats> stats)
    {
        stats.HasKey(s => new { s.SiteId, s.Hour });
        stats.HasOne<Site>().WithMany().HasForeignKey(s => s.SiteId).OnDelete(DeleteBehavior.Cascade);
    }
}
```

Ключ составной: сайт и час. Он сам не даст записать один час дважды и служит индексом для графика.

```pairs bk-q-143
Как получить итог дня из итогов часов?
Число проверок = сложить
Самый долгий ответ = взять наибольший
Средний ответ = сложить суммы и разделить на сложенные количества
95-й перцентиль = никак: нужна гистограмма
> Величины, которые можно складывать, называют аддитивными. Храни именно их.
```

## Свернуть одной командой

Можно прочитать проверки в программу, посчитать и записать обратно. Но это сотни тысяч строк по сети туда и обратно. База сделает всё у себя одной командой: `INSERT … SELECT … GROUP BY`.

Команду будем запускать каждые пять минут, и последний час каждый раз неполный. Поэтому добавляем `ON CONFLICT … DO UPDATE`: строка за этот час уже есть — перепиши новыми числами. Повторный запуск ничего не портит. Знакомое слово: команда **идемпотентна**.

```csharp file src/Beacon/History/HistoryKeeper.cs
using Beacon.Data;
using Microsoft.EntityFrameworkCore;

namespace Beacon.History;

/// <summary>Turns checks into hours and throws away checks that nobody will ask for.</summary>
public sealed class HistoryKeeper(BeaconDb db, TimeProvider time)
{
    public static readonly TimeSpan KeepChecks = TimeSpan.FromDays(7);

    /// <summary>Deleting in portions leaves the table free for everybody else.</summary>
    private const int Portion = 10_000;

    /// <summary>Any number will do, as long as nobody else in this database uses it.</summary>
    private const long LockId = 0x426561636F6E;

    /// <returns>False when another copy is already doing it.</returns>
    public async Task<bool> Tidy(CancellationToken cancel)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancel);
        if (!await TryLock(cancel))
            return false;

        await FoldIntoHours(cancel);
        await transaction.CommitAsync(cancel);
        await DeleteOldChecks(cancel);
        return true;
    }

    /// <summary>Holds until the end of the transaction, even if this copy dies.</summary>
    public Task<bool> TryLock(CancellationToken cancel) =>
        db.Database.SqlQuery<bool>($"SELECT pg_try_advisory_xact_lock({LockId}) AS \"Value\"").SingleAsync(cancel);

    /// <summary>The last known hour is counted again: it was not over the last time.</summary>
    private Task FoldIntoHours(CancellationToken cancel) => db.Database.ExecuteSqlAsync(
        $"""
        INSERT INTO hour_stats (site_id, hour, total, failed, sum_milliseconds, max_milliseconds)
        SELECT site_id, date_trunc('hour', at, 'UTC'), count(*), count(problem), sum(milliseconds), max(milliseconds)
        FROM checks
        WHERE at >= coalesce((SELECT max(hour) FROM hour_stats), '-infinity')
        GROUP BY 1, 2
        ON CONFLICT (site_id, hour) DO UPDATE SET
            total = excluded.total,
            failed = excluded.failed,
            sum_milliseconds = excluded.sum_milliseconds,
            max_milliseconds = excluded.max_milliseconds
        """,
        cancel);

    private async Task DeleteOldChecks(CancellationToken cancel)
    {
        var old = time.GetUtcNow() - KeepChecks;
        while (await db.Checks.Where(check => check.At < old).Take(Portion).ExecuteDeleteAsync(cancel) == Portion)
        {
        }
    }
}
```

**`count(problem)`** считает только непустые значения, а у удачной проверки `problem` пуст. Одно слово вместо условия.

**`date_trunc('hour', at, 'UTC')`** с явным поясом. Без третьего параметра база возьмёт пояс подключения, и в Индии, где сдвиг пять с половиной часов, границы часов съедут на тридцать минут.

**Удаление порциями.** Одна команда на миллион строк — это длинная транзакция, раздутый журнал и подождавшие соседи. Десять тысяч за раз никто не заметит.

**`pg_try_advisory_xact_lock`** — замок по номеру. Он не привязан к строке: мы сами договорились, что это число значит «навожу порядок». Вторая копия получит `false` и спокойно уйдёт. Замок отпустится вместе с транзакцией, даже если копия погибнет.

```quiz bk-q-144
Свёртка уже один раз посчитала текущий час, а в нём прибавилось проверок. Что будет при следующем запуске?
- [ ] Ошибка: такая строка уже есть
- [ ] Числа прибавятся к старым, и всё удвоится
- [x] Час посчитают заново и перепишут правильными числами
> `excluded` — это строка, которую мы пытались вставить. Присваиваем её, а не прибавляем.
```

## Индекс по измерению

Свёртке нужны проверки за последний час по **всем** сайтам. Наш индекс начинается с сайта и здесь не поможет: базе придётся прочитать таблицу целиком. Напрашивается индекс по `at`. Но какой?

Я наполнил таблицу неделей работы: 5 040 000 строк, 328 МБ. И сравнил.

| Что есть | Размер индекса | Проверки за два часа |
|---|---|---|
| ничего по времени | 0 | 117 мс, читается вся таблица |
| обычный индекс (btree) | 35 МБ | быстро |
| BRIN | **32 КБ** | 35 мс |

**BRIN** не помнит каждую строку. Он делит таблицу на куски по сто двадцать восемь страниц и для каждого помнит самое раннее и самое позднее время. Ищешь последний час — остальные куски отпадают сразу. Работает это, потому что строки ложатся в таблицу **по порядку времени**: добавляем всегда в конец. Для журналов и измерений это почти бесплатный индекс, а для таблицы, где порядок случаен, он бесполезен.

```csharp change src/Beacon/Checks/Check.cs
         check.HasIndex(c => new { c.SiteId, c.At });
+
+        // Checks arrive in the order of time, so a tiny BRIN index finds the last hour without reading the whole table.
+        check.HasIndex(c => c.At).HasMethod("brin");
     }
```

Не верь чужим числам, моим тоже. Проверь на своей базе: `EXPLAIN (ANALYZE)` перед запросом покажет, как база его выполняет на самом деле.

```sql
EXPLAIN (ANALYZE, COSTS OFF)
SELECT count(*) FROM checks WHERE at > now() - interval '2 hours';
```

```fill bk-q-145
Для какой таблицы BRIN подойдёт лучше всего?
---
-- таблица, в которую строки [[добавляют по порядку времени|часто обновляют в середине|вставляют со случайным ключом]]
> Порядок на диске совпадает с порядком значений, поэтому «от и до» каждого куска говорят почти всё.
```

```bug bk-q-146
Индекс есть, а запрос читает всю таблицу. Какая строка мешает?
---
SELECT count(*)
FROM checks
WHERE date_trunc('hour', at, 'UTC') = '2032-06-01 12:00+00';  <-
> Индекс построен по `at`, а спрашивают про результат функции. Перепиши границами: `at >= '12:00' AND at < '13:00'`.
```

## По расписанию

Вторая фоновая служба устроена как первая. Общего базового класса не заводим: две похожие штуки — ещё не закономерность, а на третьей станет видно, что у них правда общее.

```csharp file src/Beacon/History/HistoryWorker.cs
using Beacon.Checks;
using Microsoft.Extensions.Options;

namespace Beacon.History;

public sealed class HistoryWorker(
    IServiceScopeFactory scopes,
    IOptions<CheckOptions> options,
    TimeProvider time,
    ILogger<HistoryWorker> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stop)
    {
        if (!options.Value.RunByItself)
            return;

        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(5), time);
        do
        {
            try
            {
                await using var scope = scopes.CreateAsyncScope();
                await scope.ServiceProvider.GetRequiredService<HistoryKeeper>().Tidy(stop);
            }
            catch (Exception error) when (!stop.IsCancellationRequested)
            {
                log.LogError(error, "Could not tidy up the history, the next attempt is in five minutes");
            }
        }
        while (await timer.WaitForNextTickAsync(stop));
    }
}
```

Здесь `do … while`, а не `while`: первый проход делаем сразу. Если сервис перезапускают каждые четыре минуты, пятиминутный таймер не сработал бы никогда, и таблица росла бы молча.

Осталось отдать историю графику.

```csharp file src/Beacon/History/HistoryEndpoints.cs
using System.ComponentModel.DataAnnotations;
using Beacon.Data;
using Microsoft.EntityFrameworkCore;

namespace Beacon.History;

public sealed record HourView(DateTimeOffset Hour, int Total, int Failed, int AverageMilliseconds, int MaxMilliseconds);

public static class HistoryEndpoints
{
    public static IServiceCollection AddHistory(this IServiceCollection services) =>
        services.AddScoped<HistoryKeeper>().AddHostedService<HistoryWorker>();

    public static void MapHistory(this IEndpointRouteBuilder routes) =>
        routes.MapGet("/api/sites/{id:guid}/history", Hours).WithTags("History");

    private static async Task<List<HourView>> Hours(
        Guid id,
        BeaconDb db,
        TimeProvider time,
        CancellationToken cancel,
        [Range(1, 90)] int days = 7)
    {
        var from = time.GetUtcNow().AddDays(-days);
        return await db.HourStats
            .Where(stats => stats.SiteId == id && stats.Hour >= from)
            .OrderBy(stats => stats.Hour)
            .Select(stats => new HourView(
                stats.Hour,
                stats.Total,
                stats.Failed,
                (int)(stats.SumMilliseconds / stats.Total),
                stats.MaxMilliseconds))
            .ToListAsync(cancel);
    }
}
```

```csharp change src/Beacon/Data/BeaconDb.cs
 using Beacon.Checks;
+using Beacon.History;
 using Beacon.Incidents;
```

```csharp change src/Beacon/Data/BeaconDb.cs
     public DbSet<Incident> Incidents => Set<Incident>();
+    public DbSet<HourStats> HourStats => Set<HourStats>();
```

```csharp change src/Beacon/Program.cs
 using Beacon.Data;
+using Beacon.History;
 using Beacon.Incidents;
```

```csharp change src/Beacon/Program.cs
 builder.Services.AddScoped<IncidentBook>();
+builder.Services.AddHistory();
```

```csharp change src/Beacon/Program.cs
 app.MapIncidents();
+app.MapHistory();
```

```bash
dotnet ef migrations add History --project src/Beacon --output-dir Data/Migrations
```

```csharp file tests/Beacon.Tests/HistoryTests.cs
using System.Net.Http.Json;
using Beacon.Checks;
using Beacon.History;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Beacon.Tests;

public sealed class HistoryTests : IAsyncLifetime
{
    private readonly BeaconApp _app = new();
    private readonly CancellationToken _cancel = TestContext.Current.CancellationToken;

    public ValueTask InitializeAsync() => _app.InitializeAsync();

    public ValueTask DisposeAsync() => _app.DisposeAsync();

    [Fact]
    public async Task An_hour_of_checks_becomes_one_line_and_may_be_counted_again()
    {
        var client = _app.CreateClient();
        var site = await client.AddSite();
        await AddChecks(site.Id, (5, 100, null), (6, 300, "Сервер ответил кодом 500."), (65, 50, null));
        await Tidy();
        await AddChecks(site.Id, (66, 150, null));
        await Tidy();

        var hours = await client.GetFromJsonAsync<List<HourView>>($"/api/sites/{site.Id}/history", _cancel);

        var noon = _app.Time.GetUtcNow();
        Assert.Equal([new HourView(noon, 2, 1, 200, 300), new HourView(noon.AddHours(1), 2, 0, 100, 150)], hours);
    }

    [Fact]
    public async Task Old_checks_go_away_but_their_hours_stay()
    {
        var site = await _app.CreateClient().AddSite();
        await AddChecks(site.Id, (0, 100, null), (24 * 60, 100, null));
        await Tidy();

        _app.Time.Advance(HistoryKeeper.KeepChecks + TimeSpan.FromHours(1));
        await Tidy();

        Assert.Equal(1, await _app.Read(db => db.Checks.CountAsync(_cancel)));
        Assert.Equal(2, await _app.Read(db => db.HourStats.CountAsync(_cancel)));
    }

    [Fact]
    public async Task Only_one_copy_tidies_up()
    {
        await _app.Read(async db =>
        {
            await using var transaction = await db.Database.BeginTransactionAsync(_cancel);
            Assert.True(await new HistoryKeeper(db, _app.Time).TryLock(_cancel));
            Assert.False(await Tidy());
            return true;
        });

        Assert.True(await Tidy());
    }

    private async Task<bool> Tidy()
    {
        await using var scope = _app.Services.CreateAsyncScope();
        return await scope.ServiceProvider.GetRequiredService<HistoryKeeper>().Tidy(_cancel);
    }

    private Task AddChecks(Guid siteId, params (int Minute, int Milliseconds, string? Problem)[] checks) =>
        _app.Read(db =>
        {
            db.Checks.AddRange(checks.Select(check => new Check
            {
                SiteId = siteId,
                At = new DateTimeOffset(2032, 6, 1, 12, 0, 0, TimeSpan.Zero).AddMinutes(check.Minute),
                Milliseconds = check.Milliseconds,
                Problem = check.Problem,
            }));
            return db.SaveChangesAsync(_cancel);
        });
}
```

```order bk-q-147
Как принимают решение о большой таблице?
1. Выписать вопросы, которые будут задавать данным
2. Посчитать строки за год
3. Выбрать, что хранить сырым, а что итогом
4. Наполнить таблицу похожими данными и измерить
5. Добавить индекс, который подтвердился числом
> Индекс «на всякий случай» замедляет каждую запись и занимает место. Наш занял тридцать два килобайта.
```

## А если строк ещё больше

Когда удаление порциями перестаёт успевать, таблицу делят на **партиции**: по одной на день. Удалить старый день — значит выбросить кусок целиком, мгновенно. PostgreSQL это умеет, но партиции нужно создавать заранее, и у уникальных ключей появляются ограничения. Для миллиардов строк берут отдельные базы для измерений: TimescaleDB, ClickHouse.

Нам это не нужно, и сказать «не нужно, потому что пять миллионов строк база держит спокойно» — такой же признак опыта, как знать слово «партиция».

```quiz bk-q-148
Собеседующий: «Таблица растёт на миллиард строк в год, что будете делать?» С чего начать?
- [ ] Переехать на ClickHouse
- [ ] Добавить индексов
- [x] Спросить, какие вопросы ей задают и как долго нужны сырые строки
> Часто выясняется, что нужны только итоги, и миллиард превращается в десять миллионов.
```

## В реальной разработке

```work
Удаление, которое не освободило место
Команда удалила половину таблицы, а диск остался занят. PostgreSQL помечает строки мёртвыми, а место переиспользует для новых, файл не уменьшается. Это нормально: таблица в равновесии растёт до постоянного размера. Чтобы вернуть место диску, нужен `VACUUM FULL`, а он закрывает таблицу целиком. Поэтому удалять начинают сразу, а не когда диск кончился.
> Срок хранения назначают в день, когда создают таблицу.
```

## Что запомнить

- Сначала вопросы к данным, потом решение, что хранить.
- Храни величины, которые складываются: сумму и количество, а не среднее.
- `INSERT … ON CONFLICT DO UPDATE` делает повторный запуск безвредным.
- BRIN почти ничего не весит и находит время в таблице, куда пишут по порядку.
- Функция вокруг колонки отключает индекс. Пиши условие границами.
- Удаляй порциями, срок хранения назначай сразу.
- Замок по номеру не даёт двум копиям делать одно и то же.
