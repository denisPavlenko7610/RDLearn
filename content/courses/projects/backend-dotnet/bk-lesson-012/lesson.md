# Две копии и ни одного повтора

Одна копия сервиса — это одна точка, где всё может остановиться. Запустим две, и сразу появится вопрос, который любят задавать на Senior: как двум работникам не взяться за одно дело, если они друг о друге не знают?

## Архив Горизонта

На складе завели второго кладовщика. В первый же день оба привезли одну и ту же коробку, а за другой не поехал никто: каждый решил, что её взял напарник.

Тимур повесил доску с карточками. Берёшь дело — снимаешь карточку. Нет карточки — дело уже у кого-то.

## Что сломается прямо сейчас

Посмотри на наш проход. Он читает просроченные сайты, потом проверяет, потом двигает время. Между чтением и записью проходит до десяти секунд. Вторая копия за это время прочтёт **тот же** список. Каждый сайт проверят дважды, счётчик неудач вырастет вдвое быстрее, а людям уйдёт два сообщения.

```predict bk-q-121
Две копии читают один список. Сколько проверок получится?
---
using System.Collections.Generic;
using System.Linq;

var due = new List<string> { "табло", "касса" };
var first = due.ToList();
var second = due.ToList();
int visits = 0;
foreach (var site in first) { visits++; due.Remove(site); }
foreach (var site in second) { visits++; due.Remove(site); }
Console.WriteLine(visits);
= 4
> Обе копии успели прочитать список раньше, чем кто-то из него вычеркнул. Беда не в скорости, а в промежутке между «прочитал» и «отметил».
```

Можно назначить главную копию: работает она, вторая ждёт. Это лечит повторы, но половина мощности простаивает, а выборы главного — отдельная сложная тема. Есть способ проще: пусть **каждый** работает, но дела снимает с доски одним движением.

```pairs bk-q-122
Какой способ чем плох или хорош?
Замок в памяти, lock = не видит вторую копию: у неё своя память
Главная копия = нужны выборы, вторая простаивает
Очередь сообщений = решает задачу, но это ещё один сервис
Строки в базе с SKIP LOCKED = ничего нового ставить не нужно
> На собеседовании перечисли варианты вслух и выбери один с причиной.
```

## Взять одним движением

PostgreSQL умеет закрывать строки: `SELECT … FOR UPDATE` держит их до конца транзакции. Второй, кто захочет ту же строку, будет ждать. А со словами `SKIP LOCKED` он не ждёт, а **перешагивает** и берёт следующую свободную. Именно так строят очереди внутри базы.

```sql
WITH due AS MATERIALIZED (
    SELECT id FROM sites
    WHERE NOT is_paused AND next_check_at <= now()
    ORDER BY next_check_at
    LIMIT 100
    FOR UPDATE SKIP LOCKED
)
UPDATE sites SET next_check_at = now() + interval '1 minute'
FROM due WHERE sites.id = due.id
RETURNING sites.*;
```

Прочитаем по частям. Верхняя часть находит до ста свободных просроченных сайтов и закрывает их. Нижняя сразу двигает им время вперёд. `RETURNING` отдаёт изменённые строки. Всё это — **одна команда**, поэтому промежутка между «прочитал» и «отметил» больше нет. Как только она закончилась, строки открыты, но их время уже в будущем, и никто другой их не увидит.

Слово `MATERIALIZED` выглядит лишним, но оно страхует. Планировщик вправе выполнить внутренний запрос несколько раз, и тогда `LIMIT 100` превратится в двести. С этим словом он выполнится ровно однажды.

```walk
UPDATE sites
SET next_check_at = now() + interval '1 minute'
WHERE id IN (выбранные)
RETURNING *
---
Меняем сразу, а не после проверки
> 1
Время уезжает в будущее: для остальных сайт больше не просрочен
> 2
Только те строки, что достались нам
> 3
И сразу узнаём, что именно досталось
> 4
```

```quiz bk-q-123
Две копии одновременно выполнили эту команду, просрочено 150 сайтов. Что получит каждая?
- [ ] Обе по одному и тому же списку из ста
- [x] Одна сто, другая оставшиеся пятьдесят
- [ ] Вторая будет ждать, пока закончит первая
> Вторая перешагнула закрытые строки и взяла свободные. Никто никого не ждал.
```

## Аренда, а не владение

Посмотри, на сколько мы двигаем время: на минуту. Это не время следующей проверки, а **срок аренды**. Копия говорит: «беру до 12:01». Если за минуту она справилась, то сама запишет настоящее время. Если её выключили из розетки, никто ничего не чинит: в 12:01 сайт снова просрочен, и его возьмёт другая.

Сравни с флажком `is_being_checked = true`. Копия умерла — флажок остался навсегда, и сайт больше никто не проверяет. Любую блокировку, которую ставит программа, спрашивай: а кто её снимет, если программа исчезнет?

```diagram
Просрочен <step> | время в прошлом
В аренде <step> | время через минуту
Назначен <step> | время следующей проверки
---
Просрочен -> В аренде: взяли одной командой
В аренде -> Назначен: проверили, записали
Назначен -> Просрочен: время пришло
> Если копия погибла в аренде, срок истечёт сам, и сайт вернётся в «просрочен». Стрелку рисовать не нужно: её рисуют часы.
```

Срок выбирают с запасом. Проверка длится до десяти секунд, но сайт мог ждать своей очереди внутри копии. Минута с лишним запасом и всё ещё укладывается в обещание «тревога за две минуты» даже после гибели копии.

```fill bk-q-124
Копия взяла сайт и погибла. Через сколько его проверит другая?
---
UPDATE sites SET next_check_at = now() + interval '1 minute' ...
-- не позже чем через [[минуту|десять секунд|сутки]]
> Аренда истекла, и сайт снова просрочен. Никакого кода «для аварий» писать не пришлось.
```

## Опоздавший результат

Остался тонкий случай. Копия А взяла сайт и зависла на две минуты: перегруженный сервер, длинная сборка мусора. Аренда кончилась, копия Б взяла сайт, проверила, всё записала. Тут А просыпается и пишет свой старый результат поверх. Она не знает, что опоздала.

Поэтому перед записью мы спрашиваем: «аренда всё ещё моя?». У нас уже есть чем спросить — значение `next_check_at`, которое мы сами поставили. Если в базе другое, кто-то был здесь после нас: Б взяла сайт, или владелец поменял адрес, или поставил на паузу. Результат выбрасываем. Приём называют **ограждающим жетоном**, fencing token.

```csharp change src/Beacon/Checks/CheckOptions.cs
+    /// <summary>For how long a taken site belongs to one copy. A dead copy gives it back by itself.</summary>
+    [Range(typeof(TimeSpan), "00:00:30", "00:10:00")]
+    public TimeSpan Lease { get; set; } = TimeSpan.FromMinutes(1);
+
     /// <summary>Tests switch the clock off and ask for every pass themselves.</summary>
```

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
        var claims = await Claim(cancel);
        var parallel = new ParallelOptions { MaxDegreeOfParallelism = options.Value.Parallel, CancellationToken = cancel };
        await Parallel.ForEachAsync(claims, parallel, async (claim, stop) =>
        {
            try
            {
                await Visit(claim, stop);
            }
            catch (Exception error) when (!stop.IsCancellationRequested)
            {
                log.LogError(error, "Could not check site {SiteId}", claim.Id);
            }
        });
        return claims.Count;
    }

    /// <summary>
    /// Takes overdue sites and moves their time to the end of the lease in one command, so no other copy gets them.
    /// If this copy dies, the lease runs out and the sites are overdue again.
    /// </summary>
    private async Task<List<Site>> Claim(CancellationToken cancel)
    {
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<BeaconDb>();
        var now = time.GetUtcNow();
        var leaseEnd = now + options.Value.Lease;
        int limit = options.Value.Parallel * 2;
        return await db.Sites
            .FromSql($"""
                WITH due AS MATERIALIZED (
                    SELECT id FROM sites
                    WHERE NOT is_paused AND next_check_at <= {now}
                    ORDER BY next_check_at
                    LIMIT {limit}
                    FOR UPDATE SKIP LOCKED
                )
                UPDATE sites SET next_check_at = {leaseEnd}
                FROM due WHERE sites.id = due.id
                RETURNING sites.*
                """)
            .AsNoTracking()
            .ToListAsync(cancel);
    }

    private async Task Visit(Site claim, CancellationToken cancel)
    {
        await using var scope = scopes.CreateAsyncScope();
        var checker = scope.ServiceProvider.GetRequiredService<SiteChecker>();
        var result = await checker.Check(claim.Address, claim.ExpectedText, cancel);
        await Save(scope.ServiceProvider.GetRequiredService<BeaconDb>(), claim, result, cancel);
    }

    private async Task Save(BeaconDb db, Site claim, CheckResult result, CancellationToken cancel)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancel);
        var site = (await db.Sites
            .FromSql($"SELECT * FROM sites WHERE id = {claim.Id} FOR UPDATE")
            .ToListAsync(cancel)).SingleOrDefault();
        if (site is null || site.NextCheckAt != claim.NextCheckAt)
        {
            log.LogInformation("The result for site {SiteId} came too late and is dropped", claim.Id);
            return;
        }

        var now = time.GetUtcNow();
        var (state, _) = AlertPolicy.Default.Next(site.Alert, result.Succeeded);
        site.Alert = state;
        site.NextCheckAt = CheckSchedule.Next(now, TimeSpan.FromSeconds(site.IntervalSeconds), state);
        db.Checks.Add(new Check
        {
            SiteId = site.Id,
            At = now,
            Milliseconds = result.Milliseconds,
            StatusCode = result.StatusCode,
            Problem = result.Problem,
        });
        await db.SaveChangesAsync(cancel);
        await transaction.CommitAsync(cancel);
    }
}
```

Метод `Save` держит короткую транзакцию: закрыл строку, сравнил жетон, записал проверку и новое состояние, отпустил. Запрос в интернет в неё **не входит**. Держать транзакцию открытой, пока отвечает чужой сайт, — верный способ остановить базу: пятьдесят соединений заняты ожиданием.

Состояние тревоги теперь берём из свежей строки, а не из той, что прочли десять секунд назад. Проверка и изменение сайта либо запишутся вместе, либо не запишутся вовсе.

```bug bk-q-125
При нагрузке база жалуется, что кончились соединения. Какую строку нужно вынести из транзакции?
---
await using var transaction = await db.Database.BeginTransactionAsync(cancel);
var site = await Lock(db, id);
var result = await checker.Check(site.Address, null, cancel);  <-
site.Alert = Next(site.Alert, result.Succeeded);
await transaction.CommitAsync(cancel);
> Чужой сервер отвечает десять секунд, и всё это время мы держим соединение и закрытую строку. Внутри транзакции место только работе с базой.
```

```quiz bk-q-126
Почему бы не поставить тайм-аут аренды в пять секунд, чтобы погибшие дела возвращались быстрее?
- [ ] PostgreSQL не умеет так мало
- [x] Живая, но медленная копия не успеет, и сайт начнут проверять дважды
- [ ] Станет больше строк
> Аренда должна быть длиннее самой долгой честной работы. Жетон спасёт данные, но лишняя работа останется.
```

## Проверяем толпой

Запустим четыре прохода одновременно на сорок сайтов. Если дела раздаются честно, каждый сайт навестят ровно один раз. И второй случай: пока сайт отвечает, владелец его меняет.

```csharp change tests/Beacon.Tests/FakeInternet.cs
     private readonly ConcurrentBag<string> _visits = [];
 
+    /// <summary>Something that happens while the site is thinking.</summary>
+    public Func<Task> Meanwhile { get; set; } = () => Task.CompletedTask;
+
     public void Break(string address) => _answers[address] = HttpStatusCode.InternalServerError;
```

```csharp change tests/Beacon.Tests/FakeInternet.cs
-    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancel)
+    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancel)
     {
         var address = request.RequestUri!.AbsoluteUri;
         _visits.Add(address);
-        return Task.FromResult(new HttpResponseMessage(_answers.GetValueOrDefault(address, HttpStatusCode.OK)));
+        await Meanwhile();
+        return new HttpResponseMessage(_answers.GetValueOrDefault(address, HttpStatusCode.OK));
     }
```

```csharp change tests/Beacon.Tests/CheckRunnerTests.cs
     [Fact]
     public async Task A_paused_site_is_left_in_peace()
+    {
+        var client = _app.CreateClient();
+        var site = await client.AddSite();
+        await Pause(client, site);
+
+        Assert.Equal(0, await Run());
+        Assert.Equal(0, _app.Internet.VisitsTo(site.Address));
+    }
+
+    [Fact]
+    public async Task Several_copies_share_the_work_without_repeating_it()
+    {
+        var client = _app.CreateClient();
+        var sites = await Task.WhenAll(Enumerable.Range(0, 40).Select(_ => client.AddSite()));
+
+        var visited = await Task.WhenAll(Run(), Run(), Run(), Run());
+
+        Assert.Equal(40, visited.Sum());
+        Assert.All(sites, site => Assert.Equal(1, _app.Internet.VisitsTo(site.Address)));
+    }
+
+    [Fact]
+    public async Task Work_of_a_dead_copy_is_picked_up_when_its_lease_ends()
+    {
+        var site = await _app.CreateClient().AddSite();
+        _app.Internet.Meanwhile = () => throw new InvalidOperationException("The copy is gone");
+        await Run();
+        _app.Internet.Meanwhile = () => Task.CompletedTask;
+
+        Assert.Equal(0, await Run());
+        _app.Time.Advance(TimeSpan.FromMinutes(1));
+        Assert.Equal(1, await Run());
+        Assert.Equal(1, await CountChecks(site));
+    }
+
+    [Fact]
+    public async Task A_result_that_came_too_late_is_dropped()
     {
         var client = _app.CreateClient();
         var site = await client.AddSite();
-        await _app.Read(db => db.Sites.ExecuteUpdateAsync(set => set.SetProperty(s => s.IsPaused, true), _cancel));
+        _app.Internet.Meanwhile = () => Pause(client, site);
 
-        Assert.Equal(0, await Run());
-        Assert.Equal(0, _app.Internet.VisitsTo(site.Address));
+        await Run();
+
+        Assert.Equal(0, await CountChecks(site));
+        Assert.True((await Load(site)).IsPaused);
     }
 
     private Task<int> Run() => _app.Services.GetRequiredService<CheckRunner>().RunDue(_cancel);
 
+    private async Task Pause(HttpClient client, SiteView site)
+    {
+        _app.Time.Advance(TimeSpan.FromSeconds(1));
+        var change = new { name = site.Name, address = site.Address, revision = site.Revision, isPaused = true };
+        (await client.PutAsJsonAsync($"/api/sites/{site.Id}", change, _cancel)).EnsureSuccessStatusCode();
+    }
+
+    private Task<int> CountChecks(SiteView site) =>
+        _app.Read(db => db.Checks.CountAsync(check => check.SiteId == site.Id, _cancel));
+
```

```csharp change tests/Beacon.Tests/CheckRunnerTests.cs
+using System.Net.Http.Json;
 using Beacon.Checks;
```

Гибель копии мы изобразили исключением посреди запроса: проверка не записана, аренда осталась. Через минуту сайт вернулся сам. Никакого кода восстановления в проекте нет, и это лучшее, что о нём можно сказать.

Проверь и руками. Запусти сервис дважды на разных портах и посмотри в базу: у каждого сайта одна проверка в минуту, а не две.

```bash
dotnet run --project src/Beacon --urls http://localhost:5080
dotnet run --project src/Beacon --urls http://localhost:5081
```

```order bk-q-127
Копия А взяла сайт и зависла. Восстанови события.
1. А ставит next_check_at на минуту вперёд и начинает проверку
2. А зависает
3. Минута прошла, сайт снова просрочен
4. Б берёт его, проверяет и записывает результат
5. А просыпается, видит чужое время и выбрасывает свой ответ
> Каждая копия опирается только на базу. Друг с другом они не разговаривали ни разу.
```

## Ровно один раз не бывает

Можно ли гарантировать, что сайт проверят **ровно** один раз? Нет. А могла сделать запрос и погибнуть до записи. Со стороны это неотличимо от «не успела начать». Остаётся выбор: «не больше одного раза» — иногда пропустим, или «хотя бы один раз» — иногда повторим.

Мы выбрали «хотя бы один» и сделали повтор безвредным: лишний визит на сайт ничего не портит, а запись закрыта жетоном. Это главный приём распределённых систем: не бороться с повторами, а сделать их безопасными. С сообщениями людям будет сложнее, и туда мы дойдём через два урока.

```csharp run
using System.Collections.Generic;

var done = new HashSet<string>();
int notified = 0;

void Handle(string messageId)
{
    if (!done.Add(messageId))
        return;
    notified++;
}

foreach (var delivery in new[] { "i-1", "i-2", "i-1", "i-1", "i-3" })
    Handle(delivery);

Console.WriteLine($"пришло 5 раз, сделано {notified}");
```

```text output
пришло 5 раз, сделано 3
```

Работа, которую можно повторить без вреда, называется **идемпотентной**. Слово стоит выучить: на собеседованиях оно звучит чаще, чем «полиморфизм».

## В реальной разработке

```work
Рассылка, которая ушла трижды
Интернет-магазин запускал рассылку по расписанию внутри сервиса. Копий было три, и каждый клиент получил по три письма. Починили за час: таблица заданий и `FOR UPDATE SKIP LOCKED`. Ошибку не поймали раньше, потому что на тестовом сервере копия была одна.
> Любую фоновую работу представляй себе запущенной дважды одновременно. Если страшно, она ещё не готова.
```

## Что запомнить

- «Прочитал, потом отметил» — гонка. Бери дело одной командой: `UPDATE … RETURNING` с `FOR UPDATE SKIP LOCKED`.
- Аренда со сроком лучше флажка: погибший работник сам вернёт дело.
- Перед записью проверь жетон: вдруг ты опоздал.
- Внутри транзакции нет места запросам наружу.
- «Ровно один раз» не бывает. Делай хотя бы один и чтобы повтор был безвреден.
- Любую фоновую работу мысленно запускай в двух копиях.
