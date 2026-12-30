# API, которым приятно пользоваться

Обычный CRUD умеют все. Сегодня в нём появится то, на чём останавливаются на собеседовании: ошибки, которые помогают, список, который не тормозит на миллионе строк, и правка, при которой двое не затирают работу друг друга.

## Архив Горизонта

Лада и Рен одновременно правили расписание. Лада исправила время, Рен — платформу. Рен сохранил последним, и время снова стало старым. Каждый был уверен, что сделал всё правильно.

Оба и сделали правильно. Неправильной была тетрадь.

## Адреса и ответы

API — это договор. Кто-то напишет программу, которая на него опирается, поэтому адреса и коды ответов выбирают так, чтобы их можно было угадать.

| Запрос | Что делает | Успех | Отказ |
|---|---|---|---|
| `POST /api/sites` | добавить | 201 и адрес нового | 400, 409 |
| `GET /api/sites` | список | 200 | 400 |
| `GET /api/sites/{id}` | один | 200 | 404 |
| `PUT /api/sites/{id}` | заменить | 200 | 400, 404, 409 |
| `DELETE /api/sites/{id}` | удалить | 204 | 404 |

В адресе — существительное, действие говорит метод. Коды 4xx означают «поправь запрос», 5xx — «виноваты мы, попробуй позже». Клиент по одной первой цифре решает, повторять запрос или показать ошибку человеку.

```pairs bk-q-081
Какой код подходит?
В теле пустое название = 400
Такой адрес уже добавлен = 409
Сайта с таким номером нет = 404
Удалили, показывать нечего = 204
> 409 значит «запрос хороший, но спорит с тем, что уже есть».
```

## Что принимаем и что отдаём

Класс `Site` нельзя показывать наружу. Во-первых, в нём есть служебное: счётчик `Streak`, время следующей проверки. Во-вторых, если принять `Site` из запроса целиком, человек сможет прислать `isDown: false` и погасить тревогу. Такая дыра называется **overposting**.

Поэтому вход и выход — отдельные записи. На входе только то, что разрешено менять.

```csharp file src/Beacon/Sites/SiteInput.cs
using System.ComponentModel.DataAnnotations;
using Beacon.Core;

namespace Beacon.Sites;

/// <summary>What the owner may set. The rest of a site belongs to the checks.</summary>
public record SiteInput(
    [Required(ErrorMessage = "Назовите сайт.")]
    [StringLength(Site.MaxName, ErrorMessage = "Название длиннее 100 знаков.")]
    string Name,
    string Address,
    [Range(30, 86_400, ErrorMessage = "Проверять можно от раза в 30 секунд до раза в сутки.")]
    int IntervalSeconds = 60,
    [StringLength(Site.MaxExpectedText, ErrorMessage = "Текст для поиска длиннее 200 знаков.")]
    string? ExpectedText = null,
    bool IsPaused = false) : IValidatableObject
{
    public IEnumerable<ValidationResult> Validate(ValidationContext context)
    {
        if (!SiteAddress.TryParse(Address, out _, out var problem))
            yield return new ValidationResult(problem, [nameof(Address)]);
    }

    /// <summary>The checked form of the address: spaces are gone, the scheme is there.</summary>
    public string CleanAddress =>
        SiteAddress.TryParse(Address, out var address, out var problem)
            ? address.ToString()
            : throw new InvalidOperationException(problem);

    public string? CleanExpectedText => string.IsNullOrWhiteSpace(ExpectedText) ? null : ExpectedText.Trim();
}

/// <param name="Revision">The revision that the owner saw. A different one in the database means a lost race.</param>
public sealed record SiteChange(
    string Name,
    string Address,
    int Revision,
    int IntervalSeconds = 60,
    string? ExpectedText = null,
    bool IsPaused = false) : SiteInput(Name, Address, IntervalSeconds, ExpectedText, IsPaused);

public sealed record SiteView(
    Guid Id,
    string Name,
    string Address,
    int IntervalSeconds,
    string? ExpectedText,
    string Status,
    DateTimeOffset NextCheckAt,
    int Revision)
{
    public static SiteView From(Site site) => new(
        site.Id,
        site.Name,
        site.Address,
        site.IntervalSeconds,
        site.ExpectedText,
        site.IsPaused ? "paused" : site.IsDown ? "down" : "up",
        site.NextCheckAt,
        site.Revision);
}
```

Простые правила записаны атрибутами, а сложное, про адрес, — методом `Validate`. Он зовёт тот же `SiteAddress.TryParse`, что и всё остальное: правило живёт в одном месте, и текст ошибки приходит из него.

```quiz bk-q-082
Кто-то прислал `{"name":"Табло","address":"https://a.example","isDown":true}`. Что произойдёт?
- [ ] Сайт сразу станет сломанным
- [x] Ничего особенного: поля `isDown` во входной записи нет, и оно никуда не попадёт
- [ ] Ошибка 500
> Граница между входом и таблицей закрыла дыру без единой проверки.
```

## Список, который не тормозит

Первая мысль — «страница 5 по 50 штук»: `OFFSET 200 LIMIT 50`. Чтобы пропустить двести строк, база честно читает их и выбрасывает. На странице 20 000 она выбросит миллион. Есть и вторая беда: пока человек листал, добавили новый сайт, всё сдвинулось, и одна строка показалась дважды.

**Листание по ключу** работает иначе: «дай пятьдесят после вот этой строки». База по индексу сразу встаёт на место, и сотая страница стоит столько же, сколько первая.

```csharp run
using System.Linq;

int rows = 1_000_000;
int size = 50;

foreach (int page in new[] { 1, 100, 20_000 })
{
    long offsetReads = Math.Min(rows, (long)page * size);
    long keyReads = size;
    Console.WriteLine($"страница {page}: OFFSET читает {offsetReads}, по ключу {keyReads}");
}
```

```text output
страница 1: OFFSET читает 50, по ключу 50
страница 100: OFFSET читает 5000, по ключу 50
страница 20000: OFFSET читает 1000000, по ключу 50
```

Цена есть: нельзя прыгнуть сразу на страницу 17. Для списков, которые листают подряд, это не потеря. Ключом служит наш `Id`: у седьмой версии `Guid` время стоит в начале, поэтому порядок номеров — это порядок создания.

```csharp file src/Beacon/Data/Page.cs
namespace Beacon.Data;

/// <param name="Next">Send it as "after" to get the following rows; empty on the last page.</param>
public sealed record Page<T>(IReadOnlyList<T> Items, Guid? Next)
{
    /// <summary>Takes a list with one row more than the limit: the extra row only shows that there is a next page.</summary>
    public static Page<T> From(List<T> rows, int limit, Func<T, Guid> id)
    {
        if (rows.Count <= limit)
            return new Page<T>(rows, null);
        rows.RemoveAt(limit);
        return new Page<T>(rows, id(rows[^1]));
    }
}
```

Хитрость с лишней строкой экономит запрос. Просим не 50, а 51. Пришла пятьдесят первая — значит, есть что листать дальше. Не пришла — конец. Считать общее число строк не нужно, а `COUNT(*)` на большой таблице как раз самое дорогое.

```fill bk-q-083
Как узнать, есть ли следующая страница, без второго запроса?
---
var rows = await query.Take([[limit + 1|limit|int.MaxValue]]).ToListAsync(cancel);
bool hasNext = rows.Count > limit;
> Одна лишняя строка дешевле, чем `COUNT` по всей таблице.
```

## Двое правят одно

Вернёмся к Ладе и Рену. Оба открыли сайт, у обоих на экране `revision: 3`. Лада сохранила: в базе стало 4. Рен присылает свою правку и говорит: «я видел тройку». База ищет строку с этим номером **и** ревизией 3, не находит и ничего не меняет. Рен получает 409 и предложение посмотреть свежее.

Такой способ называют **оптимистичной блокировкой**: строку никто не держит, просто проверяют, не обогнали ли нас. Держать строку, пока человек пьёт чай, нельзя.

```diagram
Лада <actor> | видела 3
База <data> | строка сайта | 3, потом 4
Рен <actor> | видел 3
---
Лада -> База: сохрани, я видела 3
Рен -> База: сохрани, я видел 3
---
1. Лада > База: Ревизия совпала. Строка изменилась, ревизия стала 4.
2. Рен > База: Строки с ревизией 3 больше нет, изменено 0 строк. Рену отвечают 409.
> Команда звучит так: `UPDATE … SET …, revision = 4 WHERE id = … AND revision = 3`.
```

У PostgreSQL есть готовая скрытая колонка `xmin`, которая меняется при каждом обновлении строки, и EF умеет ей пользоваться. Нам она не подходит, и причина поучительная. Каждую минуту строку сайта обновляет сам Маяк: двигает время следующей проверки. С `xmin` правка владельца почти всегда опаздывала бы, хотя спорить ей не с кем. Поэтому ревизия своя, и растёт она только от правок человека.

```predict bk-q-084
Что останется в базе?
---
var row = (Name: "Табло", Revision: 3);

Save("Табло на вокзале", seen: 3);
Save("Расписание", seen: 3);
Console.WriteLine(row);

void Save(string name, int seen)
{
    if (seen != row.Revision)
        Console.WriteLine($"409: «{name}» опоздало");
    else
        row = (name, row.Revision + 1);
}
= 409: «Расписание» опоздало
= (Табло на вокзале, 4)
> Вторая правка не потерялась молча: человек знает, что её нужно повторить.
```

## Конечные точки

Соберём всё вместе. Каждый метод занимает несколько строк, и читать его можно сверху вниз без прыжков.

```csharp file src/Beacon/Sites/SiteEndpoints.cs
using System.ComponentModel.DataAnnotations;
using Beacon.Data;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Beacon.Sites;

public static class SiteEndpoints
{
    public static void MapSites(this IEndpointRouteBuilder routes)
    {
        var sites = routes.MapGroup("/api/sites").WithTags("Sites");
        sites.MapGet("/", List);
        sites.MapGet("/{id:guid}", Get);
        sites.MapPost("/", Create);
        sites.MapPut("/{id:guid}", Update);
        sites.MapDelete("/{id:guid}", Delete);
    }

    private static async Task<Page<SiteView>> List(
        BeaconDb db,
        CancellationToken cancel,
        Guid? after = null,
        [Range(1, 100)] int limit = 50)
    {
        var rows = await db.Sites
            .AsNoTracking()
            .Where(site => after == null || site.Id > after)
            .OrderBy(site => site.Id)
            .Take(limit + 1)
            .ToListAsync(cancel);
        return Page<SiteView>.From([.. rows.Select(SiteView.From)], limit, site => site.Id);
    }

    private static async Task<Results<Ok<SiteView>, NotFound>> Get(Guid id, BeaconDb db, CancellationToken cancel) =>
        await db.Sites.AsNoTracking().SingleOrDefaultAsync(site => site.Id == id, cancel) is { } site
            ? TypedResults.Ok(SiteView.From(site))
            : TypedResults.NotFound();

    private static async Task<Results<Created<SiteView>, ProblemHttpResult>> Create(
        SiteInput input,
        BeaconDb db,
        TimeProvider time,
        CancellationToken cancel)
    {
        var now = time.GetUtcNow();
        var site = new Site
        {
            Name = input.Name.Trim(),
            Address = input.CleanAddress,
            ExpectedText = input.CleanExpectedText,
            IntervalSeconds = input.IntervalSeconds,
            IsPaused = input.IsPaused,
            CreatedAt = now,
            NextCheckAt = now,
        };
        db.Sites.Add(site);
        if (await SaveProblem(db, cancel) is { } problem)
            return problem;
        return TypedResults.Created($"/api/sites/{site.Id}", SiteView.From(site));
    }

    private static async Task<Results<Ok<SiteView>, NotFound, ProblemHttpResult>> Update(
        Guid id,
        SiteChange input,
        BeaconDb db,
        TimeProvider time,
        CancellationToken cancel)
    {
        var site = await db.Sites.SingleOrDefaultAsync(site => site.Id == id, cancel);
        if (site is null)
            return TypedResults.NotFound();

        // The database compares this value while saving, so nobody can slip in between.
        db.Entry(site).Property(s => s.Revision).OriginalValue = input.Revision;
        site.Revision = input.Revision + 1;
        site.Name = input.Name.Trim();
        site.Address = input.CleanAddress;
        site.ExpectedText = input.CleanExpectedText;
        site.IntervalSeconds = input.IntervalSeconds;
        site.IsPaused = input.IsPaused;
        site.NextCheckAt = time.GetUtcNow();
        if (await SaveProblem(db, cancel) is { } problem)
            return problem;
        return TypedResults.Ok(SiteView.From(site));
    }

    private static async Task<Results<NoContent, NotFound>> Delete(Guid id, BeaconDb db, CancellationToken cancel) =>
        await db.Sites.Where(site => site.Id == id).ExecuteDeleteAsync(cancel) > 0
            ? TypedResults.NoContent()
            : TypedResults.NotFound();

    /// <summary>Turns the refusals of the database that a person can do something about into an answer.</summary>
    private static async Task<ProblemHttpResult?> SaveProblem(BeaconDb db, CancellationToken cancel)
    {
        try
        {
            await db.SaveChangesAsync(cancel);
            return null;
        }
        catch (DbUpdateConcurrencyException)
        {
            return TypedResults.Problem(
                statusCode: StatusCodes.Status409Conflict,
                title: "Сайт успели изменить",
                detail: "Откройте его заново и повторите правку.");
        }
        catch (DbUpdateException error)
            when (error.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            return TypedResults.Problem(
                statusCode: StatusCodes.Status409Conflict,
                title: "Такой адрес уже добавлен",
                detail: "За одним адресом следим один раз.");
        }
    }
}
```

Пройдём по местам, где обычно ошибаются.

**Одинаковый адрес.** Напрашивается сначала спросить «есть ли такой?», а потом добавить. Между вопросом и вставкой проходит миллисекунда, и второй запрос успевает проскочить. Поэтому мы **не спрашиваем**, а сразу добавляем и слушаем, что скажет уникальный индекс. Только база видит всех сразу.

**`AsNoTracking`.** Когда строку только показывают, следить за изменениями незачем. Меньше памяти и чуть быстрее.

**`ExecuteDeleteAsync`.** Удаляет одной командой, не читая строку. Метод возвращает число удалённых: ноль значит, что такой не было.

**`Results<...>`.** Тип ответа перечисляет все возможные исходы. Вернуть что-то другое не даст компилятор, а описание OpenAPI узнает о кодах само.

**`CancellationToken`.** Человек закрыл вкладку, и запрос к базе остановится, а не доработает впустую.

Осталось включить проверку входа и подключить адреса.

```csharp change src/Beacon/Program.cs
 using Beacon.Data;
+using Beacon.Sites;
 using Microsoft.AspNetCore.Diagnostics.HealthChecks;
```

```csharp change src/Beacon/Program.cs
 builder.Services.AddProblemDetails();
+builder.Services.AddValidation();
+builder.Services.Configure<RouteHandlerOptions>(options => options.ThrowOnBadRequest = false);
 builder.Services.AddOpenApi();
```

```csharp change src/Beacon/Program.cs
 app.MapOpenApi();
+app.MapSites();
 
 app.Run();
```

`AddValidation` появился в .NET 10. До него простые конечные точки не проверяли атрибуты сами, и для этого ставили отдельную библиотеку.

Вторая строка закрывает неожиданность. Если в адресе вместо номера пришла чепуха, `?after=привет`, ASP.NET Core на сервере ответит 400, а при разработке бросит исключение, чтобы ты заметил, и получится 500. Разное поведение на твоей машине и на сервере — плохая наука, поэтому просим всегда отвечать 400. Эту особенность мы нашли тестом из следующего урока.

```bug bk-q-085
Двое одновременно добавили один адрес, и в базе две строки. Какая строка создаёт ложное спокойствие?
---
if (!await db.Sites.AnyAsync(s => s.Address == address))  <-
{
    db.Sites.Add(new Site { Address = address });
    await db.SaveChangesAsync();
}
> Оба спросили, обоим ответили «нет такого», оба добавили. Проверка полезна для красивого сообщения, но гарантию даёт только уникальный индекс.
```

```quiz bk-q-086
Почему сервер отвечает 409, а не молча сохраняет правку опоздавшего?
- [ ] Так короче код
- [x] Молча сохранить — значит молча стереть чужую работу, и никто не поймёт, куда она делась
- [ ] 409 быстрее, чем 200
> Стратегию «последний прав» тоже выбирают, но осознанно: например, для черновика, который правит один человек.
```

## Попробуй руками

Запусти сервис и отправь запросы из файла. Возьми номер из первого ответа, подставь ниже и поменяй ревизию на старую: увидишь 409 своими глазами.

```http change src/Beacon/Beacon.http
 ### Ошибка в одном и том же виде
 GET {{host}}/nothing-here
+
+### Добавить сайт
+POST {{host}}/api/sites
+Content-Type: application/json
+
+{ "name": "Пример", "address": "example.com", "intervalSeconds": 60, "expectedText": "Example Domain" }
+
+### Адрес из внутренней сети не примут
+POST {{host}}/api/sites
+Content-Type: application/json
+
+{ "name": "Чужое", "address": "http://169.254.169.254/latest" }
+
+### Список
+GET {{host}}/api/sites?limit=20
```

```order bk-q-087
Что происходит при `POST /api/sites` с плохим адресом?
1. Тело превращается из JSON в SiteInput
2. Срабатывают атрибуты: название, интервал
3. Метод Validate спрашивает SiteAddress.TryParse
4. Собирается ответ 400 с причиной у каждого поля
> До метода `Create` дело не доходит. Внутри него данные уже проверены.
```

## В реальной разработке

```work
Договор, который нельзя тихо поменять
Как только у API появился хоть один чужой клиент, поле нельзя переименовать или сделать обязательным: чьё-то приложение сломается. Добавлять новые необязательные поля можно. Для больших перемен заводят вторую версию и держат обе, пока старой пользуются. Поэтому в проверке кода смотрят на API внимательнее, чем на всё остальное.
> На собеседовании спроси себя вслух: «что увидит старый клиент после моего изменения?»
```

## Что запомнить

- Вход, выход и таблица — три разных вида. Наружу и внутрь попадает только нужное.
- Гарантию уникальности даёт индекс, а не вопрос «есть ли такой?».
- Листание по ключу стоит одинаково на любой странице. Лишняя строка говорит, есть ли продолжение.
- Оптимистичная блокировка: сохраняем, только если ревизия та же, что видел человек.
- 4xx — поправь запрос, 5xx — виноваты мы.
- Чужую правку нельзя стирать молча.
