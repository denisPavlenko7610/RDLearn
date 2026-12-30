# База, которая переживёт перезапуск

Правила есть, но помнить сервис пока не умеет. Сегодня появятся PostgreSQL в контейнере, первая таблица и миграции: история базы, записанная кодом.

## Архив Горизонта

Иона вела каталог по памяти. Когда она заболела, библиотеку закрыли на неделю: книги стояли на местах, а где чьё место, знала только она.

«Память — это не хранилище, — сказала Иона, вернувшись. — Это привычка».

## Почему PostgreSQL

Нам нужны связи между данными, запросы за период, миллионы строк и **одновременная работа нескольких копий** сервиса. Последнее важнее всего: через пару уроков две копии Маяка станут брать задания из одной таблицы, и база должна уметь раздать их без повторов. PostgreSQL делает это одной командой.

SQLite проще, но пишет в один поток и живёт в одном файле на одном сервере. MongoDB удобна, когда у записей разная форма, а у нас она одинаковая. Redis быстр, но держит данные в памяти. Каждый хорош в своём, и сильный ответ на собеседовании звучит именно так: не «PostgreSQL лучше», а «у меня такие требования, и им подходит вот это».

```pairs bk-q-071
Какое требование ведёт к какому выбору?
Одна программа на телефоне, данных немного = SQLite
Связи, отчёты, несколько копий сервиса = PostgreSQL
Ответ нужен за долю миллисекунды, потерять не страшно = Redis
У каждой записи свои поля, схема меняется каждый день = MongoDB
> Начинай с требований. Название базы — последнее слово в рассуждении, а не первое.
```

## База в контейнере

Ставить PostgreSQL прямо на компьютер неудобно: у двух проектов окажутся разные версии, а удалить потом сложно. Файл `compose.yaml` описывает базу словами, и любой в команде поднимет такую же одной командой.

```yaml file compose.yaml
# Для разработки. Как устроен настоящий сервер, описано в папке deploy.
services:
  db:
    image: postgres:19
    environment:
      POSTGRES_USER: beacon
      POSTGRES_PASSWORD: beacon
    ports:
      - "127.0.0.1:5432:5432"
    volumes:
      - data:/var/lib/postgresql
    healthcheck:
      test: ["CMD", "pg_isready", "-U", "beacon"]
      interval: 5s

volumes:
  data:
```

Три детали, о которых забывают. Порт открыт только на `127.0.0.1`: без этого база с паролем `beacon` видна всем в кафе, где ты сидишь. Данные лежат в **томе** `data`, поэтому переживут пересоздание контейнера. Путь тома для PostgreSQL 18 и новее — `/var/lib/postgresql`, без привычного `data` в конце: так база хранит несколько версий рядом при обновлении.

```bash
docker compose up -d
docker compose ps
```

```quiz bk-q-072
Контейнер удалили командой `docker compose down` и подняли снова. Что с данными?
- [x] На месте: том живёт отдельно от контейнера
- [ ] Пропали: контейнер новый
- [ ] Остались только таблицы без строк
> А вот `docker compose down -v` удалит и тома. Буква `v` стоила людям не одного вечера.
```

## Пакеты и инструмент

Добавим три библиотеки. **Npgsql** говорит с PostgreSQL. **EFCore.NamingConventions** называет колонки так, как принято в базе: `next_check_at`, а не `"NextCheckAt"`, который пришлось бы брать в кавычки в каждом запросе. **Design** нужен только при разработке, чтобы создавать миграции.

```xml change Directory.Packages.props
   <ItemGroup>
+    <PackageVersion Include="EFCore.NamingConventions" Version="10.0.1" />
     <PackageVersion Include="Microsoft.AspNetCore.Mvc.Testing" Version="10.0.16" />
     <PackageVersion Include="Microsoft.AspNetCore.OpenApi" Version="10.0.16" />
+    <PackageVersion Include="Microsoft.EntityFrameworkCore.Design" Version="10.0.16" />
+    <PackageVersion Include="Microsoft.Extensions.Diagnostics.HealthChecks.EntityFrameworkCore" Version="10.0.16" />
+    <PackageVersion Include="Npgsql.EntityFrameworkCore.PostgreSQL" Version="10.0.4" />
```

```xml change src/Beacon/Beacon.csproj
   <ItemGroup>
+    <PackageReference Include="EFCore.NamingConventions" />
     <PackageReference Include="Microsoft.AspNetCore.OpenApi" />
+    <PackageReference Include="Microsoft.EntityFrameworkCore.Design" PrivateAssets="all" />
+    <PackageReference Include="Microsoft.Extensions.Diagnostics.HealthChecks.EntityFrameworkCore" />
+    <PackageReference Include="Npgsql.EntityFrameworkCore.PostgreSQL" />
   </ItemGroup>
```

Инструмент `dotnet ef` тоже запишем в проект, вместе с версией. Тогда у коллеги и на сервере сборки будет тот же самый, а ставится он командой `dotnet tool restore`.

```json file .config/dotnet-tools.json
{
  "version": 1,
  "isRoot": true,
  "tools": {
    "dotnet-ef": {
      "version": "10.0.16",
      "commands": ["dotnet-ef"]
    }
  }
}
```

```quiz bk-q-073
Зачем у пакета Design стоит `PrivateAssets="all"`?
- [x] Он нужен только для разработки и не должен попасть в выпуск и в проекты, которые ссылаются на нас
- [ ] Чтобы никто не увидел исходники
- [ ] Так пакет быстрее скачивается
> Чем меньше лишнего в выпуске, тем меньше обновлять и тем меньше дыр.
```

## Что хранить об адресе

Назовём то, за чем следим, словом **сайт**: `Site`. Подумаем, какие у него поля и зачем каждое.

```csharp file src/Beacon/Sites/Site.cs
using Beacon.Core;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Beacon.Sites;

/// <summary>Something that we watch, together with everything the next check needs to know.</summary>
public sealed class Site
{
    public const int MaxName = 100;
    public const int MaxExpectedText = 200;

    public Guid Id { get; init; } = Guid.CreateVersion7();
    public required string Name { get; set; }
    public required string Address { get; set; }

    /// <summary>A page may answer "200 OK" and still be broken, so the owner can name words that must be on it.</summary>
    public string? ExpectedText { get; set; }

    public required int IntervalSeconds { get; set; }
    public bool IsPaused { get; set; }
    public required DateTimeOffset CreatedAt { get; init; }
    public required DateTimeOffset NextCheckAt { get; set; }

    public bool IsDown { get; private set; }
    public int Streak { get; private set; }

    /// <summary>Grows with every edit of the owner; it shows that somebody has been here before us.</summary>
    public int Revision { get; set; } = 1;

    public AlertState Alert
    {
        get => new(IsDown, Streak);
        set => (IsDown, Streak) = (value.IsOpen, value.Streak);
    }
}

public sealed class SiteTable : IEntityTypeConfiguration<Site>
{
    public void Configure(EntityTypeBuilder<Site> site)
    {
        site.Property(s => s.Name).HasMaxLength(Site.MaxName);
        site.Property(s => s.Address).HasMaxLength(SiteAddress.MaxLength);
        site.Property(s => s.ExpectedText).HasMaxLength(Site.MaxExpectedText);
        site.Property(s => s.Revision).IsConcurrencyToken();
        site.Ignore(s => s.Alert);

        site.HasIndex(s => s.Address).IsUnique();
        site.HasIndex(s => s.NextCheckAt).HasFilter("NOT is_paused");
    }
}
```

**`Guid.CreateVersion7()`.** Номер придумывает сама программа, не спрашивая базу, и по нему нельзя угадать соседний, как `/sites/17` → `/sites/18`. Обычный `Guid` случаен целиком, и новые строки ложатся в индекс вразброс. У седьмой версии в начале стоит время, поэтому свежие строки лежат рядом, а сортировка по номеру совпадает с порядком создания. Этим мы воспользуемся в следующем уроке.

```csharp run
using System.Collections.Generic;
using System.Linq;

var random = Enumerable.Range(0, 1000).Select(_ => Guid.NewGuid().ToString()).ToList();
var version7 = new List<string>();
for (int i = 0; i < 1000; i++)
    version7.Add(Guid.CreateVersion7(DateTimeOffset.UnixEpoch.AddMilliseconds(i)).ToString());

Console.WriteLine($"обычные идут по порядку: {random.SequenceEqual(random.Order(StringComparer.Ordinal))}");
Console.WriteLine($"седьмая версия по порядку: {version7.SequenceEqual(version7.Order(StringComparer.Ordinal))}");
```

```text output
обычные идут по порядку: False
седьмая версия по порядку: True
```

**`NextCheckAt`.** Время следующей проверки лежит в базе, а не в таймере. Сервис перезапустился — и знает, что пропустил. Вспомни требование «перезапуск без пропуска проверок»: вот откуда взялось поле.

**`IsDown` и `Streak`.** Это состояние автомата из пятого урока. Снаружи их можно поменять только вместе, через `Alert`, иначе однажды кто-нибудь обновит одно и забудет другое.

**Индекс с условием.** Самый частый запрос сервиса — «кого пора проверить?». Индекс по `next_check_at` отвечает мгновенно, а условие `NOT is_paused` не пускает в него сайты на паузе: они там никогда не понадобятся. Такой индекс называют **частичным**.

```quiz bk-q-074
Почему бы не хранить у сайта ещё и поле «доступность за месяц»?
- [ ] Число не влезет в колонку
- [x] Это вычисляемое: его считают из инцидентов. Копия однажды разойдётся с правдой
- [ ] База не умеет дробные числа
> Храни причину, а следствие считай. Копию заводят осознанно, когда считать стало дорого, и сразу решают, кто её обновляет.
```

```pairs bk-q-075
Зачем какая настройка таблицы?
HasMaxLength = слишком длинный текст остановит сама база
HasIndex по адресу с IsUnique = двух одинаковых сайтов не будет даже при одновременных запросах
HasFilter("NOT is_paused") = индекс меньше и быстрее
IsConcurrencyToken = видно, что строку изменили, пока ты думал
> Приложение проверяет ради понятных слов, база — ради гарантий. Нужны обе проверки.
```

## Контекст

`DbContext` — это разговор с базой: он помнит, какие строки прочитал, замечает изменения и сохраняет их одной транзакцией. Живёт он недолго, один запрос.

```csharp file src/Beacon/Data/BeaconDb.cs
using Beacon.Sites;
using Microsoft.EntityFrameworkCore;

namespace Beacon.Data;

public sealed class BeaconDb(DbContextOptions<BeaconDb> options) : DbContext(options)
{
    public DbSet<Site> Sites => Set<Site>();

    protected override void OnModelCreating(ModelBuilder model) =>
        model.ApplyConfigurationsFromAssembly(typeof(BeaconDb).Assembly);
}
```

`ApplyConfigurationsFromAssembly` сам находит классы вроде `SiteTable`. Каждая таблица описана рядом со своим классом, и контекст не превращается в файл на тысячу строк.

Обрати внимание на папки: `Sites` и `Data`, а не `Models`, `Services`, `Repositories`. Мы раскладываем по **смыслу**, а не по виду классов. Чтобы поменять что-то в сайтах, открываешь одну папку, а не пять. А ещё у нас нет «репозитория» поверх `DbSet`: `DbSet` и есть репозиторий, а обёртка из пяти методов прячет возможности, ради которых мы брали EF.

Подключаем в `Program.cs`.

```csharp change src/Beacon/Program.cs
+using Beacon.Data;
 using Microsoft.AspNetCore.Diagnostics.HealthChecks;
+using Microsoft.EntityFrameworkCore;
 
 var builder = WebApplication.CreateBuilder(args);
 
-builder.Services.AddHealthChecks();
+var connection = builder.Configuration.GetConnectionString("Beacon")
+    ?? throw new InvalidOperationException("The connection string 'Beacon' is not set.");
+builder.Services.AddDbContext<BeaconDb>(options => options.UseNpgsql(connection).UseSnakeCaseNamingConvention());
+builder.Services.AddSingleton(TimeProvider.System);
+builder.Services.AddHealthChecks().AddDbContextCheck<BeaconDb>();
 builder.Services.AddProblemDetails();
```

`AddDbContextCheck` делает проверку «готов» строже: теперь `/health/ready` спрашивает базу. А `/health/live` мы заранее оградили условием `Predicate = _ => false`, и он по-прежнему смотрит только на процесс.

`TimeProvider` — это «который час», но службой. Код спросит время у него, а не у `DateTimeOffset.UtcNow`, и в тестах мы сможем поставить любой час.

Строку подключения для своей машины положим в настройки разработки. Пароль `beacon` от базы, видной только тебе, не секрет. Настоящий придёт из окружения сервера и перекроет этот.

```json file src/Beacon/appsettings.Development.json
{
  "ConnectionStrings": {
    "Beacon": "Host=localhost;Database=beacon;Username=beacon;Password=beacon"
  }
}
```

```bug bk-q-076
Сервис на сервере подключается к чужой базе. Какую строку нельзя было писать?
---
var connection = builder.Configuration.GetConnectionString("Beacon")
    ?? "Host=db.company.example;Database=main;Username=admin";  <-
builder.Services.AddDbContext<BeaconDb>(o => o.UseNpgsql(connection));
> «Запасной» адрес однажды сработает: опечатка в настройке, и тестовый сервис пишет в главную базу. Нет настройки — падай сразу и громко, как делает наш код выше.
```

## Миграции

База не пустеет при каждом выпуске, поэтому её меняют **шагами**. Каждый шаг — файл с кодом: что добавить и как откатить. Он лежит в Git рядом с кодом, которому нужен. EF сравнивает твои классы с прошлым снимком и пишет шаг сам.

```bash
dotnet tool restore
dotnet build
dotnet ef migrations add Sites --project src/Beacon --output-dir Data/Migrations
dotnet ef database update --project src/Beacon
```

Открой появившийся файл `..._Sites.cs` и прочитай. Это обязательная привычка: EF угадывает намерение, но угадывает не всегда. Переименуешь поле — он может решить, что старая колонка удалена, а новая добавлена, и данные исчезнут. Прочитать SQL целиком можно командой `dotnet ef migrations script`.

```order bk-q-077
Как меняют базу, когда поле нужно переименовать, а сервис нельзя останавливать?
1. Добавить новую колонку, старую не трогать
2. Выпустить код, который пишет в обе
3. Скопировать старые данные в новую
4. Выпустить код, который читает новую
5. Удалить старую колонку
> Во время выпуска старая и новая версии работают одновременно. Каждый шаг обязан устраивать обе. Подход называют «расширить и сжать», на собеседованиях его любят.
```

Почему не применять миграции при запуске сервиса, одной строкой? Копий сервиса может быть две, и обе кинутся менять базу. А ещё сервису для этого понадобятся права на изменение таблиц, хотя для работы они ему не нужны. На сервере миграции станут отдельным шагом перед выпуском.

## Тест «готов» подождёт

Проверка `/health/ready` теперь честно падает, если базы нет. Настоящую базу для тестов мы сделаем через урок, а пока оставим в тесте только «жив».

```csharp change tests/Beacon.Tests/HealthTests.cs
-    [Theory]
-    [InlineData("/health/live")]
-    [InlineData("/health/ready")]
-    public async Task The_service_says_that_it_works(string address)
+    [Fact]
+    public async Task The_service_is_alive_even_without_a_database()
     {
-        var response = await _client.GetAsync(address, TestContext.Current.CancellationToken);
+        var response = await _client.GetAsync("/health/live", TestContext.Current.CancellationToken);
```

Этот тест теперь доказывает кое-что важное: пропала база — сервис всё ещё жив, и перезапускать его не станут.

Проверь руками: `dotnet run --project src/Beacon`, открой оба адреса, потом останови базу командой `docker compose stop db` и открой снова. «Готов» ответит кодом 503, а «жив» останется зелёным.

```quiz bk-q-078
Что покажет `/health/ready`, пока база останавливается на обновление?
- [ ] 200, ведь процесс работает
- [x] 503: временно не слать запросы, но и не перезапускать
- [ ] Сервис упадёт
> Ровно то поведение, которое мы описали словами в третьем уроке.
```

## В реальной разработке

```work
Миграция, которая остановила магазин
Команда добавила индекс на таблицу заказов. На их машинах это заняло секунду, а в работе таблица была в тысячу раз больше: PostgreSQL закрыл её на запись на двадцать минут. Для таких случаев есть `CREATE INDEX CONCURRENTLY`: дольше, зато никто не ждёт. Перед выпуском миграцию пробуют на копии настоящей базы.
> Спроси себя о каждой миграции: сколько строк в таблице и что будет с теми, кто пишет в неё прямо сейчас?
```

## Что запомнить

- База выбирается по требованиям: связи, объём, одновременность, цена потери.
- Окружение разработки описывают файлом: база поднимается одной командой.
- Приложение проверяет ради понятных слов, база — ради гарантий: длина, уникальность, связи.
- Раскладывай код по смыслу, а не по виду классов.
- Миграцию читают глазами перед применением и не запускают из самого сервиса.
- Во время выпуска старая и новая версии живут вместе: базу меняют в несколько шагов.
