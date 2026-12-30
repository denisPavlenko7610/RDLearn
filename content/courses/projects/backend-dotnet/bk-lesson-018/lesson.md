# Кто ты

Сейчас любой, кто знает адрес сервиса, может удалить все сайты. Сегодня появится вход: с паролями, которые нельзя украсть из базы, с куками, которые нельзя прочесть из страницы, и с правилом «закрыто всё, что не открыто нарочно».

## Архив Горизонта

На новой станции повесили список дверей, которые нужно запирать. Через месяц построили ещё одну дверь, а в список внести забыли. Она стояла открытой до осени.

Аравинд перевернул список. Теперь в нём двери, которые **можно** не запирать. Их три.

## Два вопроса, а не один

**Аутентификация** — кто ты? **Авторизация** — что тебе можно? Слова похожи, а путаница дорогая: «пользователь вошёл» ещё не значит «ему можно удалять чужое». Коды ответов тоже разные: 401 — «не знаю, кто ты», 403 — «знаю, но нельзя».

Сегодня отвечаем на первый вопрос. На второй — через урок.

```pairs bk-q-181
Какой код вернуть?
Запрос без куки и без ключа = 401
Вошёл, но может только смотреть, а хочет удалить = 403
Просит сайт чужой команды = 404
Пароль неверный = тоже 401
> Третья строка любопытна: «нельзя» подсказало бы, что такой сайт существует. Чужое для тебя просто не существует.
```

## Не пиши пароли сам

Хранить пароль нельзя даже зашифрованным: у кого база, у того рано или поздно и ключ. Хранят **отпечаток**: результат медленной функции, которую нельзя обратить. Вошёл человек — посчитали снова и сравнили.

Почему медленной? Обычный SHA-256 видеокарта считает миллиардами в секунду и переберёт все простые пароли за минуты. Функция для паролей нарочно крутится сто тысяч кругов: человеку это доля секунды, а перебору — годы. И у каждого пароля своя **соль**, случайная добавка: два одинаковых пароля дают разные отпечатки, и готовые таблицы бесполезны.

```csharp run
double perSecondFast = 10_000_000_000;
int rounds = 100_000;
double perSecondSlow = perSecondFast / rounds;

foreach (var (name, count) in new[] { ("8 строчных букв", Math.Pow(26, 8)), ("четыре случайных слова", Math.Pow(7776, 4)) })
{
    Console.WriteLine(name);
    Console.WriteLine($"  быстрый отпечаток: {count / perSecondFast / 3600:F2} ч");
    Console.WriteLine($"  медленный: {count / perSecondSlow / 3600 / 24 / 365:F1} лет");
}
```

```text output
8 строчных букв
  быстрый отпечаток: 0.01 ч
  медленный: 0.1 лет
четыре случайных слова
  быстрый отпечаток: 101.56 ч
  медленный: 1159.4 лет
```

Посмотри на вторую пару строк. Длина важнее хитрых значков, поэтому и правила пароля у нас простые: не короче двенадцати знаков, без требования «цифра, заглавная и восклицательный знак». Такое требование рождает `Parol123!`, и это давно признали официальные рекомендации NIST.

Писать всё это самому не нужно. В .NET есть **Identity**: отпечатки, блокировка после ошибок, смена пароля, второй фактор. Наша работа — подключить его и не сломать.

```quiz bk-q-182
База утекла. В ней отпечатки PBKDF2 с солью. Что делать?
- [ ] Ничего: отпечатки необратимы
- [x] Сбросить все сессии и попросить сменить пароли: слабые всё равно подберут
- [ ] Зашифровать базу
> Отпечаток выигрывает время, а не даёт вечную защиту. Пароль `123456789012` подберут и сквозь сто тысяч кругов.
```

```xml change Directory.Packages.props
     <PackageVersion Include="EFCore.NamingConventions" Version="10.0.1" />
+    <PackageVersion Include="Microsoft.AspNetCore.DataProtection.EntityFrameworkCore" Version="10.0.16" />
+    <PackageVersion Include="Microsoft.AspNetCore.Identity.EntityFrameworkCore" Version="10.0.16" />
```

```xml change src/Beacon/Beacon.csproj
     <PackageReference Include="EFCore.NamingConventions" />
+    <PackageReference Include="Microsoft.AspNetCore.DataProtection.EntityFrameworkCore" />
+    <PackageReference Include="Microsoft.AspNetCore.Identity.EntityFrameworkCore" />
```

```csharp file src/Beacon/Access/User.cs
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Beacon.Access;

public sealed class User : IdentityUser<Guid>
{
    public User() => Id = Guid.CreateVersion7();
}

public sealed class UserTables :
    IEntityTypeConfiguration<User>,
    IEntityTypeConfiguration<IdentityUserClaim<Guid>>,
    IEntityTypeConfiguration<IdentityUserLogin<Guid>>,
    IEntityTypeConfiguration<IdentityUserToken<Guid>>
{
    public void Configure(EntityTypeBuilder<User> user) => user.ToTable("users");

    public void Configure(EntityTypeBuilder<IdentityUserClaim<Guid>> claim) => claim.ToTable("user_claims");

    public void Configure(EntityTypeBuilder<IdentityUserLogin<Guid>> login) => login.ToTable("user_logins");

    public void Configure(EntityTypeBuilder<IdentityUserToken<Guid>> token) => token.ToTable("user_tokens");
}
```

```csharp file src/Beacon/Data/BeaconDb.cs
using Beacon.Access;
using Beacon.Checks;
using Beacon.History;
using Beacon.Incidents;
using Beacon.Notifications;
using Beacon.Sites;
using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace Beacon.Data;

public sealed class BeaconDb(DbContextOptions<BeaconDb> options)
    : IdentityUserContext<User, Guid>(options), IDataProtectionKeyContext
{
    public DbSet<Site> Sites => Set<Site>();
    public DbSet<Check> Checks => Set<Check>();
    public DbSet<Incident> Incidents => Set<Incident>();
    public DbSet<HourStats> HourStats => Set<HourStats>();
    public DbSet<Channel> Channels => Set<Channel>();
    public DbSet<Message> Messages => Set<Message>();

    /// <summary>All copies of the service read each other's cookies with these keys.</summary>
    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();

    protected override void OnModelCreating(ModelBuilder model)
    {
        base.OnModelCreating(model);
        model.ApplyConfigurationsFromAssembly(typeof(BeaconDb).Assembly);
    }
}
```

## Кука, а не токен

После входа нужно как-то помнить человека. Два обычных способа: **кука**, которую браузер сам прикладывает к запросам, и **токен** JWT, который страница хранит и прикладывает сама.

Для своего сайта, который живёт на том же адресе, кука лучше. Токен лежит там, куда дотянется любой скрипт страницы, и одна уязвимость отдаёт его чужому. Куку с пометкой `HttpOnly` скрипт прочитать не может. А ещё токен нельзя отозвать: он действует, пока не истечёт. JWT хорош между разными сервисами и для мобильных приложений.

У куки свои правила, и каждая пометка закрывает конкретную дыру.

```csharp file src/Beacon/Access/AccessServices.cs
using Beacon.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;

namespace Beacon.Access;

public static class AccessServices
{
    public static IServiceCollection AddAccess(this IServiceCollection services)
    {
        services.AddDataProtection().SetApplicationName("Beacon").PersistKeysToDbContext<BeaconDb>();

        services.AddIdentityCore<User>(options =>
            {
                options.User.RequireUniqueEmail = true;
                // Length protects better than a forced exclamation mark.
                options.Password.RequiredLength = 12;
                options.Password.RequireDigit = false;
                options.Password.RequireLowercase = false;
                options.Password.RequireUppercase = false;
                options.Password.RequireNonAlphanumeric = false;
                options.Lockout.MaxFailedAccessAttempts = 5;
                options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(5);
            })
            .AddEntityFrameworkStores<BeaconDb>()
            .AddSignInManager();

        services.AddAuthentication(IdentityConstants.ApplicationScheme).AddIdentityCookies();
        services.ConfigureApplicationCookie(cookie =>
        {
            cookie.Cookie.Name = "__Host-beacon";
            cookie.Cookie.HttpOnly = true;
            cookie.Cookie.SecurePolicy = CookieSecurePolicy.Always;
            cookie.Cookie.SameSite = SameSiteMode.Lax;
            cookie.ExpireTimeSpan = TimeSpan.FromDays(14);
            cookie.SlidingExpiration = true;
            // This is an API: it answers with a code and does not send anyone to a page.
            cookie.Events.OnRedirectToLogin = context => Answer(context.Response, StatusCodes.Status401Unauthorized);
            cookie.Events.OnRedirectToAccessDenied = context => Answer(context.Response, StatusCodes.Status403Forbidden);
        });

        // Everything is closed until an endpoint says otherwise.
        services.AddAuthorizationBuilder()
            .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());
        return services;
    }

    private static Task Answer(HttpResponse response, int code)
    {
        response.StatusCode = code;
        return Task.CompletedTask;
    }
}
```

```pairs bk-q-183
Какая пометка от чего защищает?
HttpOnly = скрипт на странице украдёт вход
Secure = куку увидят по дороге без шифрования
SameSite Lax = чужой сайт отправит запрос от твоего имени
Имя с __Host- = поддомен подсунет свою куку
> Последнее правило выполняет сам браузер: куку с таким именем он примет только по HTTPS, для всего сайта и без поддоменов.
```

**Ключи в базе.** Кука зашифрована, и ключ для этого ASP.NET Core по умолчанию держит в папке на диске. У второй копии сервиса папка своя: человек вошёл на одной, следующий запрос попал на другую, и та его не узнаёт. То же случится после перезапуска контейнера. `PersistKeysToDbContext` кладёт ключи в общую базу.

**Закрыто по умолчанию.** `SetFallbackPolicy` — самая важная строка файла. Любой адрес без особой пометки требует входа. Забыть теперь можно только **открыть**, и это заметят сразу, а не через полгода.

```bug bk-q-184
Вход работает на твоей машине, а на сервере с двумя копиями человека выбрасывает через раз. Чего не хватает?
---
services.AddDataProtection();  <-
services.AddIdentityCore<User>().AddEntityFrameworkStores<BeaconDb>();
> Ключи у каждой копии свои. Их нужно хранить в общем месте: `PersistKeysToDbContext`.
```

## Кого пускать

Открытая регистрация для сервиса с тревогами не нужна: придут роботы. Сделаем так: **первый**, кто открыл свежий сервис, создаёт себе запись. Остальных он пригласит в следующем уроке. Пока в базе есть хоть один человек, регистрация закрыта.

И снова гонка: двое открыли пустой сервис одновременно. Спрашивать «есть ли кто-нибудь?» и потом создавать нельзя. Возьмём знакомый замок по номеру: внутри него проверка и создание неразделимы.

```csharp file src/Beacon/Access/AccountEndpoints.cs
using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Beacon.Data;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Beacon.Access;

public sealed record Credentials(
    [Required(ErrorMessage = "Введите почту.")]
    [EmailAddress(ErrorMessage = "Это не похоже на почту.")]
    string Email,
    [Required(ErrorMessage = "Введите пароль.")]
    [StringLength(200, ErrorMessage = "Пароль длиннее 200 знаков.")]
    string Password);

public sealed record Me(string Email);

public static class AccountEndpoints
{
    /// <summary>Any number that nobody else in this database uses.</summary>
    private const long FirstUserLock = 0x66697273742E;

    public static void MapAccount(this IEndpointRouteBuilder routes)
    {
        var account = routes.MapGroup("/api/account").WithTags("Account");
        account.MapPost("/register", Register).AllowAnonymous();
        account.MapPost("/login", Login).AllowAnonymous();
        account.MapPost("/logout", async (SignInManager<User> signIn) =>
        {
            await signIn.SignOutAsync();
            return TypedResults.NoContent();
        });
        account.MapGet("/me", (ClaimsPrincipal user) => new Me(user.FindFirstValue(ClaimTypes.Email)!));
    }

    /// <summary>The first person sets the service up. After that the door is closed.</summary>
    private static async Task<Results<NoContent, ProblemHttpResult, ValidationProblem>> Register(
        Credentials input,
        BeaconDb db,
        UserManager<User> users,
        SignInManager<User> signIn,
        CancellationToken cancel)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancel);
        await db.Database.ExecuteSqlAsync($"SELECT pg_advisory_xact_lock({FirstUserLock})", cancel);
        if (await db.Users.AnyAsync(cancel))
            return TypedResults.Problem(statusCode: StatusCodes.Status403Forbidden, title: "Регистрация закрыта");

        var user = new User { UserName = input.Email, Email = input.Email };
        var result = await users.CreateAsync(user, input.Password);
        if (!result.Succeeded)
            return Explain(result);

        await transaction.CommitAsync(cancel);
        await signIn.SignInAsync(user, isPersistent: true);
        return TypedResults.NoContent();
    }

    private static async Task<Results<NoContent, ProblemHttpResult>> Login(
        Credentials input,
        SignInManager<User> signIn)
    {
        var result = await signIn.PasswordSignInAsync(input.Email, input.Password, isPersistent: true, lockoutOnFailure: true);
        if (result.Succeeded)
            return TypedResults.NoContent();
        return TypedResults.Problem(
            statusCode: StatusCodes.Status401Unauthorized,
            title: result.IsLockedOut ? "Слишком много попыток, подождите пять минут" : "Почта или пароль не подходят");
    }

    private static ValidationProblem Explain(IdentityResult result) => TypedResults.ValidationProblem(
        result.Errors
            .GroupBy(error => error.Code.Contains("Password") ? nameof(Credentials.Password) : nameof(Credentials.Email))
            .ToDictionary(group => group.Key, group => group.Select(Translate).Distinct().ToArray()));

    private static string Translate(IdentityError error) => error.Code switch
    {
        nameof(IdentityErrorDescriber.PasswordTooShort) => "Пароль короче 12 знаков.",
        nameof(IdentityErrorDescriber.DuplicateEmail) or nameof(IdentityErrorDescriber.DuplicateUserName) =>
            "Такая почта уже есть.",
        _ => "Это значение не подходит.",
    };
}
```

Ответ «почта **или** пароль не подходят» один на оба случая. Напиши мы «такой почты нет», и сервис превратился бы в справочную: перебирай адреса и узнавай, кто у нас есть. Это называют перечислением пользователей.

Время ответа тоже может выдать: для несуществующей почты отпечаток не считают, и ответ приходит быстрее. Совсем закрыть эту щель трудно, поэтому через урок мы ограничим число попыток.

```quiz bk-q-185
Почему нельзя ответить «такой почты нет»?
- [ ] Это невежливо
- [x] Перебирая адреса, чужой узнает, у кого здесь есть запись
- [ ] Так длиннее
> По той же причине «забыли пароль» всегда отвечает «если такая почта есть, мы отправили письмо».
```

```csharp change src/Beacon/Program.cs
 using System.Text.Json.Serialization;
+using Beacon.Access;
 using Beacon.Checks;
```

```csharp change src/Beacon/Program.cs
 builder.Services.AddNotifications();
+builder.Services.AddAccess();
```

```csharp change src/Beacon/Program.cs
 app.UseExceptionHandler();
 app.UseStatusCodePages();
+app.UseAuthentication();
+app.UseAuthorization();
 
-app.MapHealthChecks("/health/live", new HealthCheckOptions { Predicate = _ => false });
-app.MapHealthChecks("/health/ready");
-app.MapOpenApi();
+app.MapHealthChecks("/health/live", new HealthCheckOptions { Predicate = _ => false }).AllowAnonymous();
+app.MapHealthChecks("/health/ready").AllowAnonymous();
+app.MapOpenApi().AllowAnonymous();
+app.MapAccount();
 app.MapSites();
```

```bash
dotnet ef migrations add Users --project src/Beacon --output-dir Data/Migrations
```

Порядок двух строк важен: сначала узнаём, кто пришёл, потом решаем, пускать ли. Поменяй местами, и все будут чужими.

```order bk-q-186
Что происходит с запросом `GET /api/sites` после входа?
1. Браузер сам прикладывает куку __Host-beacon
2. UseAuthentication расшифровывает её ключом из базы
3. UseAuthorization видит, что адрес закрыт, а человек известен
4. Выполняется метод List
> Подделать куку нельзя: у чужого нет ключа. Поэтому на каждый запрос не нужно спрашивать пароль.
```

## Чужой сайт от твоего имени

Ты вошёл в Маяк и открыл в соседней вкладке чужую страницу. На ней спрятана форма, которая отправляет `POST` на адрес Маяка. Браузер услужливо приложит твою куку. Это **CSRF**, подделка межсайтового запроса.

Наши две преграды: `SameSite=Lax` не даёт прикладывать куку к чужим `POST`, а API принимает только JSON, который обычная форма отправить не может. Для полной уверенности есть ещё токены защиты от подделки: понадобятся, когда появятся обычные HTML-формы.

```fill bk-q-187
Какая пометка куки не даёт чужому сайту отправить POST от твоего имени?
---
cookie.Cookie.[[SameSite = SameSiteMode.Lax|HttpOnly = true|MaxAge = TimeSpan.FromDays(1)]];
> `HttpOnly` прячет куку от скриптов, но к запросу браузер её всё равно приложит. Это разные защиты.
```

## Тестам тоже нужен пропуск

После этого урока **все** старые тесты покраснеют с кодом 401. Прекрасно: дверь и правда закрыта. Дадим тестовому приложению настоящего пользователя. Оно зарегистрируется через тот же API, запомнит куку и будет прикладывать её к каждому клиенту.

```csharp change tests/Beacon.Tests/BeaconApp.cs
+using System.Net.Http.Json;
+using Beacon.Access;
 using Beacon.Checks;
```

```csharp change tests/Beacon.Tests/BeaconApp.cs
     private readonly string _connection = $"{TestServer};Database=beacon_test_{Guid.NewGuid():N}";
+    private string? _cookie;
+
+    public BeaconApp() => ClientOptions.BaseAddress = new Uri("https://localhost");
+
+    public static Credentials Owner { get; } = new("owner@horizon.example", "четыре слова подряд");
 
```

```csharp change tests/Beacon.Tests/BeaconApp.cs
     public Action<IServiceCollection> Replace { get; init; } = _ => { };
 
-    public async ValueTask InitializeAsync() => await UseDatabase(db => db.Database.MigrateAsync());
+    /// <summary>A service that nobody has signed up to yet.</summary>
+    public bool IsNew { get; init; }
+
+    public async ValueTask InitializeAsync()
+    {
+        await UseDatabase(db => db.Database.MigrateAsync());
+        if (IsNew)
+            return;
+
+        var response = await CreateClient().PostAsJsonAsync("/api/account/register", Owner);
+        response.EnsureSuccessStatusCode();
+        _cookie = response.Headers.GetValues("Set-Cookie").Single().Split(';')[0];
+    }
+
+    /// <summary>A client that has not signed in, unlike everyone CreateClient makes.</summary>
+    public HttpClient Stranger()
+    {
+        var client = CreateClient();
+        client.DefaultRequestHeaders.Remove("Cookie");
+        return client;
+    }
 
```

```csharp change tests/Beacon.Tests/BeaconApp.cs
+    protected override void ConfigureClient(HttpClient client)
+    {
+        base.ConfigureClient(client);
+        if (_cookie is not null)
+            client.DefaultRequestHeaders.Add("Cookie", _cookie);
+    }
+
     protected override void ConfigureWebHost(IWebHostBuilder builder)
     {
```

Адрес клиента теперь `https`: куку с пометкой `Secure` по обычному `http` не отправит ни браузер, ни честный клиент в тесте.

А теперь тест, который бережёт нас от забытой двери. Он спрашивает у приложения **все** его адреса и сверяет список открытых. Появится новый открытый адрес, и тест заставит написать его сюда своей рукой.

```csharp file tests/Beacon.Tests/AccountTests.cs
using System.Net;
using System.Net.Http.Json;
using Beacon.Access;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Beacon.Tests;

public sealed class AccountTests(BeaconApp app)
{
    private readonly CancellationToken _cancel = TestContext.Current.CancellationToken;

    [Fact]
    public void Only_these_doors_are_open()
    {
        app.CreateClient();
        var open = app.Services.GetRequiredService<EndpointDataSource>().Endpoints
            .OfType<RouteEndpoint>()
            .Where(endpoint => endpoint.Metadata.GetMetadata<IAllowAnonymous>() is not null)
            .Select(endpoint => endpoint.RoutePattern.RawText)
            .Order();

        Assert.Equal(
            [
                "/api/account/login",
                "/api/account/register",
                "/health/live",
                "/health/ready",
                "/openapi/{documentName}.json",
            ],
            open);
    }

    [Theory]
    [InlineData("/api/sites")]
    [InlineData("/api/account/me")]
    [InlineData("/nothing-here")]
    public async Task A_stranger_gets_401(string address)
    {
        var response = await app.Stranger().GetAsync(address, _cancel);
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Signing_in_and_out()
    {
        var client = app.Stranger();

        await client.PostAsJsonAsync("/api/account/login", BeaconApp.Owner, _cancel);
        var me = await client.GetFromJsonAsync<Me>("/api/account/me", _cancel);
        Assert.Equal(BeaconApp.Owner.Email, me!.Email);

        await client.PostAsync("/api/account/logout", null, _cancel);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/account/me", _cancel)).StatusCode);
    }

    [Fact]
    public async Task The_answer_does_not_tell_whether_the_address_exists()
    {
        var client = app.Stranger();
        var wrongPassword = await Login(client, BeaconApp.Owner.Email, "совсем не тот пароль");
        var nobody = await Login(client, "nobody@horizon.example", "совсем не тот пароль");

        Assert.Equal(HttpStatusCode.Unauthorized, nobody.StatusCode);
        Assert.Equal(
            (await wrongPassword.Json()).GetProperty("title").GetString(),
            (await nobody.Json()).GetProperty("title").GetString());
    }

    [Fact]
    public async Task Five_mistakes_lock_the_door_even_for_the_right_password()
    {
        await using var alone = new BeaconApp();
        await alone.InitializeAsync();
        var client = alone.Stranger();
        for (int i = 0; i < 5; i++)
            await Login(client, BeaconApp.Owner.Email, "совсем не тот пароль");

        var response = await Login(client, BeaconApp.Owner.Email, BeaconApp.Owner.Password);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Only_one_of_those_who_came_first_gets_in()
    {
        await using var empty = new BeaconApp { IsNew = true };
        await empty.InitializeAsync();

        var answers = await Task.WhenAll(Enumerable.Range(0, 5).Select(i => empty.CreateClient().PostAsJsonAsync(
            "/api/account/register",
            new Credentials($"racer{i}@horizon.example", "четыре слова подряд"),
            _cancel)));

        Assert.Single(answers, answer => answer.IsSuccessStatusCode);
        Assert.Equal(1, await empty.Read(db => db.Users.CountAsync(_cancel)));
    }

    [Fact]
    public async Task A_short_password_is_explained()
    {
        await using var empty = new BeaconApp { IsNew = true };
        await empty.InitializeAsync();

        var response = await empty.CreateClient()
            .PostAsJsonAsync("/api/account/register", new Credentials("a@horizon.example", "коротко"), _cancel);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var errors = (await response.Json()).GetProperty("errors").GetProperty("Password");
        Assert.Equal("Пароль короче 12 знаков.", errors[0].GetString());
    }

    private Task<HttpResponseMessage> Login(HttpClient client, string email, string password) =>
        client.PostAsJsonAsync("/api/account/login", new Credentials(email, password), _cancel);
}
```

```bash
dotnet test
git add .
git commit -m "Close everything behind a sign-in"
```

```predict bk-q-188
Адрес не помечен ничем, политика по умолчанию требует входа. Что получит чужой?
---
string[] open = ["/login", "/health"];
string address = "/api/new-feature";
bool signedIn = false;
Console.WriteLine(signedIn || open.Contains(address) ? 200 : 401);
= 401
> Новый адрес закрыт в тот же миг, как написан. Со списком «что запирать» здесь было бы 200.
```

## В реальной разработке

```work
Свой вход или чужой
Во многих компаниях вход отдают отдельному сервису: Keycloak, Entra ID, Auth0. Приложение получает от него подтверждение по протоколу OpenID Connect и паролей не видит совсем. Плюсы: один вход во все системы, второй фактор и увольнение сотрудника в одном месте. Для своего небольшого сервиса Identity хватает, а подключить внешний вход к нему можно позже одной настройкой.
> На собеседовании скажи оба варианта и когда какой. Это ответ мидла, а не «я написал JWT».
```

## Что запомнить

- 401 — не знаю, кто ты. 403 — знаю, но нельзя.
- Пароль хранят медленным отпечатком с солью, и делает это готовая библиотека.
- Для сайта на своём адресе — кука `HttpOnly`, `Secure`, `SameSite`.
- Копии сервиса делят ключи шифрования кук через общее хранилище.
- Закрыто всё, что не открыто нарочно, и тест держит список открытого.
- Ответ на неверный вход не выдаёт, есть ли такая почта.
