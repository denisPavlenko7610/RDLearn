# Тесты на настоящей базе

Гонку двух правок и уникальный индекс нельзя проверить на подделке. К концу урока у тестов будет настоящая PostgreSQL: своя, чистая, с теми же миграциями, что поедут на сервер.

## Архив Горизонта

Кай учил расписание на бумажной модели станции. На бумаге все стрелки переводились мгновенно. На настоящей станции одна заедала.

«Модель хороша, — сказал Кай. — Пока не забудешь, что это модель».

## Чем плоха подделка

EF умеет хранить данные в памяти: `UseInMemoryDatabase`. Быстро и без настройки, но это **другая база**. Она не знает об уникальных индексах, транзакциях, частичных индексах и языке запросов. Тест на дубли в ней пройдёт, а в работе появятся две одинаковые строки. SQLite в памяти ближе, но у неё свои типы и свои правила.

Тест, который врёт, хуже отсутствующего: он даёт уверенность, которой нет. Microsoft и сама советует не брать хранилище в памяти для проверок.

```pairs bk-q-091
Что поймает только настоящая PostgreSQL?
Два одинаковых адреса в один момент = уникальный индекс
Запрос, который EF не смог перевести в SQL = ошибка перевода
Правка с устаревшей ревизией = изменено ноль строк
Миграция, которая не применяется к чистой базе = ошибка при запуске тестов
> Каждая строка — настоящая поломка, которую подделка пропускает.
```

## Одна база на запуск

План такой. Перед первым тестом создаём базу со случайным именем, накатываем миграции, после последнего — удаляем. Сервер берём тот же, что поднял `docker compose`, поэтому ждать нечего.

Есть готовая библиотека Testcontainers: она сама поднимает контейнер на время тестов. Хороший выбор для команды, где ни у кого не настроен PostgreSQL. Мы обойдёмся без неё: меньше движущихся частей, и тесты начинаются за секунду. На сервере сборки база придёт из настроек CI через переменную `BEACON_TEST_SERVER`.

```csharp file tests/Beacon.Tests/BeaconApp.cs
using Beacon.Data;
using Beacon.Tests;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

[assembly: AssemblyFixture(typeof(BeaconApp))]

namespace Beacon.Tests;

/// <summary>The whole application on its own database that lives as long as the tests run.</summary>
public sealed class BeaconApp : WebApplicationFactory<Program>, IAsyncLifetime
{
    private static readonly string TestServer =
        Environment.GetEnvironmentVariable("BEACON_TEST_SERVER") ?? "Host=localhost;Username=beacon;Password=beacon";

    private readonly string _connection = $"{TestServer};Database=beacon_test_{Guid.NewGuid():N}";

    public async ValueTask InitializeAsync() => await UseDatabase(db => db.Database.MigrateAsync());

    public override async ValueTask DisposeAsync()
    {
        await UseDatabase(db => db.Database.EnsureDeletedAsync());
        await base.DisposeAsync();
    }

    /// <summary>Looks into the database past the API, the way another program would.</summary>
    public async Task<T> Read<T>(Func<BeaconDb, Task<T>> read)
    {
        await using var scope = Services.CreateAsyncScope();
        return await read(scope.ServiceProvider.GetRequiredService<BeaconDb>());
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("ConnectionStrings:Beacon", _connection);
        builder.UseSetting("Logging:LogLevel:Default", "Warning");
    }

    private async Task UseDatabase(Func<BeaconDb, Task> use) =>
        await Read(async db =>
        {
            await use(db);
            return true;
        });
}
```

`AssemblyFixture` создаёт `BeaconApp` один раз на весь запуск и отдаёт каждому тесту, который попросит его в конструкторе. Поднимать приложение и базу на каждый класс было бы раз в десять дольше.

`MigrateAsync`, а не `EnsureCreatedAsync`: второй строит таблицы прямо из классов и миграции не трогает. Нам же нужно проверить именно их, ведь на сервер поедут они.

```quiz bk-q-092
Тесты идут одновременно в одной базе. Как им не мешать друг другу?
- [ ] Запускать по одному
- [x] Каждому тесту свои данные: уникальные адреса, а не «в таблице ровно три строки»
- [ ] Очищать таблицы после каждого теста
> Очистка одного теста сотрёт данные соседа. Пиши проверки так, будто в базе уже живёт кто-то ещё. В работе так и есть.
```

## Помощник для запросов

В тестах много раз создаётся сайт, а суть у каждого своя. Повторяющееся уберём в маленький помощник, чтобы в тесте осталась только его история.

```csharp file tests/Beacon.Tests/Http.cs
using System.Net.Http.Json;
using System.Text.Json;
using Beacon.Sites;

namespace Beacon.Tests;

internal static class Http
{
    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    /// <summary>Every test gets an address of its own, so tests may share one database.</summary>
    public static string NewAddress() => $"https://{Guid.NewGuid():N}.example/";

    public static async Task<SiteView> AddSite(this HttpClient client, string? address = null, string name = "Табло")
    {
        var response = await client.PostAsJsonAsync("/api/sites", new { name, address = address ?? NewAddress() }, Cancel);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<SiteView>(Cancel))!;
    }

    public static async Task<JsonElement> Json(this HttpResponseMessage response) =>
        await response.Content.ReadFromJsonAsync<JsonElement>(Cancel);
}
```

## Проверяем договор

Тест говорит с приложением так же, как чужая программа: по HTTP и JSON. Он не знает о классах внутри, поэтому переживёт любую переделку, пока договор цел.

```csharp file tests/Beacon.Tests/SitesApiTests.cs
using System.Net;
using System.Net.Http.Json;
using Beacon.Data;
using Beacon.Sites;
using Microsoft.EntityFrameworkCore;

namespace Beacon.Tests;

public sealed class SitesApiTests(BeaconApp app)
{
    private readonly HttpClient _client = app.CreateClient();
    private readonly CancellationToken _cancel = TestContext.Current.CancellationToken;

    [Fact]
    public async Task A_new_site_can_be_opened_by_its_address()
    {
        var response = await _client.PostAsJsonAsync("/api/sites", new { name = " Табло ", address = "Board.example" }, _cancel);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var site = await _client.GetFromJsonAsync<SiteView>(response.Headers.Location, _cancel);
        Assert.Equal("Табло", site!.Name);
        Assert.Equal("https://board.example/", site.Address);
        Assert.Equal("up", site.Status);
    }

    [Fact]
    public async Task Every_wrong_field_gets_its_own_reason()
    {
        var bad = new { name = "", address = "http://127.0.0.1", intervalSeconds = 1 };

        var response = await _client.PostAsJsonAsync("/api/sites", bad, _cancel);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var errors = (await response.Json()).GetProperty("errors");
        Assert.Equal(["Name", "IntervalSeconds"], errors.EnumerateObject().Select(error => error.Name));
    }

    [Fact]
    public async Task An_address_of_our_own_network_is_refused()
    {
        var response = await _client.PostAsJsonAsync("/api/sites", new { name = "Чужое", address = "http://10.0.0.5" }, _cancel);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("внутреннюю сеть", (await response.Json()).GetProperty("errors").GetProperty("Address")[0].GetString());
    }

    [Fact]
    public async Task Of_two_equal_addresses_only_one_survives_even_at_the_same_moment()
    {
        var input = new { name = "Табло", address = Http.NewAddress() };

        var responses = await Task.WhenAll(
            Enumerable.Range(0, 8).Select(_ => _client.PostAsJsonAsync("/api/sites", input, _cancel)));

        Assert.Single(responses, response => response.StatusCode == HttpStatusCode.Created);
        Assert.Equal(7, responses.Count(response => response.StatusCode == HttpStatusCode.Conflict));
        Assert.Equal(1, await app.Read(db => db.Sites.CountAsync(site => site.Address == input.address, _cancel)));
    }

    [Fact]
    public async Task A_late_edit_does_not_erase_the_first_one()
    {
        var site = await _client.AddSite();
        object Edit(string name) => new { name, address = site.Address, revision = site.Revision };

        var first = await _client.PutAsJsonAsync($"/api/sites/{site.Id}", Edit("Время исправлено"), _cancel);
        var second = await _client.PutAsJsonAsync($"/api/sites/{site.Id}", Edit("Платформа исправлена"), _cancel);

        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, second.StatusCode);
        var saved = await _client.GetFromJsonAsync<SiteView>($"/api/sites/{site.Id}", _cancel);
        Assert.Equal("Время исправлено", saved!.Name);
        Assert.Equal(site.Revision + 1, saved.Revision);
    }

    [Fact]
    public async Task Pages_show_every_site_once()
    {
        var added = new List<Guid>();
        for (int i = 0; i < 5; i++)
            added.Add((await _client.AddSite()).Id);

        var seen = new List<Guid>();
        Guid? after = null;
        do
        {
            var address = "/api/sites?limit=2" + (after is null ? "" : $"&after={after}");
            var page = await _client.GetFromJsonAsync<Page<SiteView>>(address, _cancel);
            Assert.InRange(page!.Items.Count, 0, 2);
            seen.AddRange(page.Items.Select(site => site.Id));
            after = page.Next;
        }
        while (after is not null);

        Assert.Equal(added, seen.Where(added.Contains));
        Assert.Equal(seen.Count, seen.Distinct().Count());
    }

    [Theory]
    [InlineData("limit=0")]
    [InlineData("limit=1000")]
    [InlineData("after=nonsense")]
    public async Task A_strange_page_is_a_mistake_of_the_caller(string query) =>
        Assert.Equal(HttpStatusCode.BadRequest, (await _client.GetAsync($"/api/sites?{query}", _cancel)).StatusCode);

    [Fact]
    public async Task A_deleted_site_is_gone()
    {
        var site = await _client.AddSite();

        Assert.Equal(HttpStatusCode.NoContent, (await _client.DeleteAsync($"/api/sites/{site.Id}", _cancel)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await _client.DeleteAsync($"/api/sites/{site.Id}", _cancel)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await _client.GetAsync($"/api/sites/{site.Id}", _cancel)).StatusCode);
    }
}
```

Самый интересный тест — про восемь одинаковых запросов сразу. Он бьёт ровно в ту миллисекунду между «есть ли такой?» и «добавь». Убери уникальный индекс из `SiteTable`, создай миграцию и запусти: тест покраснеет. На хранилище в памяти он бы врал.

В тесте с неверными полями посмотри, что вернулись только `Name` и `IntervalSeconds`, хотя адрес тоже плохой. Метод `Validate` вызывают, лишь когда все атрибуты довольны. Поэтому причину про адрес проверяет отдельный тест. Мы узнали об этом не из документации, а из упавшей проверки: тест рассказывает, как библиотека ведёт себя на самом деле.

```quiz bk-q-093
Тест на гонку проходит. Доказал ли он, что гонки нет?
- [ ] Да, он зелёный
- [x] Нет: он мог не попасть в нужный момент. Гарантию даёт индекс, а тест лишь проверяет, что индекс на месте
- [ ] Нужно запустить его тысячу раз, тогда докажет
> Одновременность не доказывают тестами, её обеспечивают устройством. Тест ловит грубые поломки.
```

```predict bk-q-094
Восемь одновременных вставок с проверкой «есть ли такой?» и без индекса. Сколько строк может появиться?
---
using System.Collections.Generic;
using System.Linq;

var table = new List<string>();
var answers = Enumerable.Range(0, 8).Select(_ => table.Contains("a.example")).ToArray();
foreach (bool exists in answers)
    if (!exists)
        table.Add("a.example");
Console.WriteLine(table.Count);
= 8
> Все спросили раньше, чем кто-то добавил. Здесь мы разложили гонку на два шага, чтобы увидеть худший случай.
```

## «Готов» возвращается

Теперь можно честно проверить обе стороны: с базой сервис готов, без базы жив, но не готов.

```csharp file tests/Beacon.Tests/HealthTests.cs
using System.Net;
using Microsoft.AspNetCore.Mvc.Testing;

namespace Beacon.Tests;

public sealed class HealthTests(BeaconApp app)
{
    private readonly CancellationToken _cancel = TestContext.Current.CancellationToken;

    [Fact]
    public async Task With_a_database_the_service_is_alive_and_ready()
    {
        var client = app.CreateClient();

        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/health/live", _cancel)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/health/ready", _cancel)).StatusCode);
    }

    [Fact]
    public async Task Without_a_database_the_service_is_alive_but_not_ready()
    {
        await using var alone = new WebApplicationFactory<Program>().WithWebHostBuilder(host =>
            host.UseSetting("ConnectionStrings:Beacon", "Host=localhost;Port=1;Timeout=1"));
        var client = alone.CreateClient();

        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/health/live", _cancel)).StatusCode);
        Assert.Equal(HttpStatusCode.ServiceUnavailable, (await client.GetAsync("/health/ready", _cancel)).StatusCode);
    }

    [Fact]
    public async Task An_unknown_address_answers_with_a_problem()
    {
        var response = await app.CreateClient().GetAsync("/nothing-here", _cancel);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    }
}
```

```order bk-q-095
В каком порядке живёт тестовая база?
1. BeaconApp придумывает имя базы
2. Приложение получает строку подключения с этим именем
3. Миграции строят таблицы с нуля
4. Идут все тесты, каждый со своими данными
5. База удаляется
> Миграции проверяются при каждом запуске тестов, хотя отдельного теста на них нет.
```

## Когда тест мигает

Однажды тест упадёт, а при повторе пройдёт. Такой тест называют **нестабильным**, и первое желание — запустить ещё раз и забыть. Не поддавайся: мигающий тест либо сам написан с гонкой, либо нашёл настоящую.

Частые причины: ожидание «примерно секунду» вместо события, зависимость от порядка, общие данные, текущее время и конец месяца. Лечат причину. А пока не нашли, тест отключают с пометкой и сроком, иначе команда привыкает к красному.

```csharp run
double oneTest = 0.001;

foreach (int tests in new[] { 1, 100, 1000 })
{
    double red = 1 - Math.Pow(1 - oneTest, tests);
    Console.WriteLine($"{tests} тестов мигают раз в тысячу: сборка красная в {red * 100:F1}% запусков");
}
```

```text output
1 тестов мигают раз в тысячу: сборка красная в 0.1% запусков
100 тестов мигают раз в тысячу: сборка красная в 9.5% запусков
1000 тестов мигают раз в тысячу: сборка красная в 63.2% запусков
```

Один ненадёжный тест почти незаметен. Тысяча таких — и две сборки из трёх падают просто так.

```bug bk-q-096
Этот тест проходит днём и падает ночью. Какая строка виновата?
---
var created = await client.AddSite();
var today = DateTime.Today;  <-
Assert.Equal(today, created.NextCheckAt.Date);
> `DateTime.Today` — это местная дата, а сервис отвечает по Гринвичу. С полуночи до трёх в Киеве ещё вчера. Время в тестах задают, а не спрашивают у часов.
```

## Часть готова

Адреса переживают перезапуск, договор API закреплён тестами. Закоммить и посмотри на историю: каждый шаг понятен и собирается.

```bash
dotnet test
git add .
git commit -m "Add the sites API with tests on a real database"
```

```quiz bk-q-097
Собеседующий: «Почему тесты ходят в базу? Это же медленно». Что ответишь?
- [ ] Иначе не умею
- [x] Проверяю там, где живёт поломка: индексы, транзакции, перевод в SQL. База одна на запуск, правила проверяются отдельно и быстро
- [ ] Потому что так написано в курсе
> Назови число: у нас весь запуск занимает секунды. Число убеждает лучше принципа.
```

## В реальной разработке

```work
Двадцать минут до зелёного
В большом проекте тесты с базой однажды начинают занимать двадцать минут. Помогает не удаление, а устройство: одна заготовленная база-шаблон, из которой PostgreSQL копирует новую за доли секунды, данные у каждого теста свои, запуск в несколько потоков. А медленные сценарии через браузер оставляют для десятка главных путей.
> Правило: разработчик должен получить ответ раньше, чем успеет открыть почту.
```

## Что запомнить

- Подделка базы не знает индексов, транзакций и настоящего SQL. Проверяй на той же базе, что в работе.
- Одна база на запуск, миграции вместо `EnsureCreated`, у каждого теста свои данные.
- Тест говорит с приложением по договору, а не лезет внутрь.
- Одновременность обеспечивают устройством. Тест проверяет, что устройство на месте.
- Мигающий тест — это найденная, но не понятая ошибка.
