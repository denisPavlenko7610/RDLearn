# LINQ превращается в SQL

Ты пишешь `Where` и `OrderBy`, а база получает `WHERE` и `ORDER BY`. Пока запрос остаётся запросом, лишнего из базы не приедет.

## Архив Горизонта

Иона попросила у Кая карточки за вторник. Кай привёз весь архив на трёх тележках: «Вторник точно где-то тут». Теперь Иона просит письменно и с условиями.

## Фильтр уезжает в базу

```aspnet run
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Logging.AddFilter("Microsoft.EntityFrameworkCore.Database.Command", LogLevel.Information);
builder.Services.AddDbContext<Archive>(options => options.UseSqlite("Data Source=archive.db"));
var app = builder.Build();

using (var scope = app.Services.CreateScope())
    scope.ServiceProvider.GetRequiredService<Archive>().Database.EnsureCreated();

app.MapGet("/cards", async (string? day, Archive db) =>
{
    IQueryable<Card> cards = db.Cards;
    if (day is not null)
        cards = cards.Where(card => card.Day == day);

    return await cards.OrderBy(card => card.Title).Select(card => card.Title).ToListAsync();
});

app.Run();

public class Card
{
    public int Id { get; set; }
    public required string Title { get; set; }
    public required string Day { get; set; }
    public string Text { get; set; } = "";
}

public class Archive(DbContextOptions<Archive> options) : DbContext(options)
{
    public DbSet<Card> Cards => Set<Card>();

    protected override void OnModelCreating(ModelBuilder model) => model.Entity<Card>().HasData(
        new Card { Id = 1, Title = "Туман", Day = "вторник" },
        new Card { Id = 2, Title = "Гудок", Day = "среда" },
        new Card { Id = 3, Title = "Билет", Day = "вторник" });
}
---
GET /cards?day=вторник
GET /cards
```

```text output
GET /cards?day=вторник
sql: SELECT "c"."Title"
     FROM "Cards" AS "c"
     WHERE "c"."Day" = @day
     ORDER BY "c"."Title"
200 OK
["Билет","Туман"]

GET /cards
sql: SELECT "c"."Title"
     FROM "Cards" AS "c"
     ORDER BY "c"."Title"
200 OK
["Билет","Гудок","Туман"]
```

**`IQueryable`** это ещё не данные, а описание запроса. Его можно дополнять по условию: `if` добавил `Where`, и в SQL появилась строка `WHERE`.

Запрос уходит, когда ты просишь результат: **`ToListAsync`**, `FirstOrDefaultAsync`, `CountAsync`, `AnyAsync`.

`HasData` кладёт в таблицу начальные строки. В примерах это удобно: база сразу не пустая.

```order
Собери запрос: три самых дешёвых билета, только названия.
1. db.Tickets
2.     .OrderBy(ticket => ticket.Price)
3.     .Take(3)
4.     .Select(ticket => ticket.Name)
5.     .ToListAsync()
> Сначала порядок, потом «первые три», потом колонки. `ToListAsync` всегда последний: он и отправляет запрос.
```

## Где заканчивается база

```aspnet run
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Logging.AddFilter("Microsoft.EntityFrameworkCore.Database.Command", LogLevel.Information);
builder.Services.AddDbContext<Archive>(options => options.UseSqlite("Data Source=archive.db"));
var app = builder.Build();

using (var scope = app.Services.CreateScope())
    scope.ServiceProvider.GetRequiredService<Archive>().Database.EnsureCreated();

app.MapGet("/slow", async (Archive db) => (await db.Cards.ToListAsync()).Count(card => card.Day == "среда"));
app.MapGet("/fast", async (Archive db) => await db.Cards.CountAsync(card => card.Day == "среда"));

app.Run();

public class Card
{
    public int Id { get; set; }
    public required string Title { get; set; }
    public required string Day { get; set; }
    public string Text { get; set; } = "";
}

public class Archive(DbContextOptions<Archive> options) : DbContext(options)
{
    public DbSet<Card> Cards => Set<Card>();

    protected override void OnModelCreating(ModelBuilder model) => model.Entity<Card>().HasData(
        new Card { Id = 1, Title = "Туман", Day = "вторник" },
        new Card { Id = 2, Title = "Гудок", Day = "среда" });
}
---
GET /slow
GET /fast
```

```text output
GET /slow
sql: SELECT "c"."Id", "c"."Day", "c"."Text", "c"."Title"
     FROM "Cards" AS "c"
200 OK
1

GET /fast
sql: SELECT COUNT(*)
     FROM "Cards" AS "c"
     WHERE "c"."Day" = 'среда'
200 OK
1
```

Ответы одинаковые, а запросы нет. `/slow` привёз всю таблицу и посчитал сам. На двух строках это незаметно, на двух миллионах сервер ляжет.

```quiz asp-q-301
После какого вызова работа переходит из базы в память сервера?
- [ ] `Where`
- [ ] `Select`
- [x] `ToListAsync`
- [ ] `OrderBy`
> Всё до него превращается в SQL. Всё после него выполняет твоя программа над уже привезёнными строками.
```

## Только нужные колонки

`Select` в новый тип берёт из базы лишь то, что в нём названо. Заодно готов DTO:

```csharp
var list = await db.Cards
    .Select(card => new CardRow(card.Id, card.Title))
    .ToListAsync();
```

Колонка `Text` с длинными текстами даже не прочитается с диска.

## Свою функцию база не знает

Метод из твоего кода в SQL не переведёшь, и EF Core честно упадёт:

```csharp
db.Cards.Where(card => IsImportant(card.Title)) // InvalidOperationException: could not be translated
```

Условие пишут выражением прямо в `Where`. Переводятся сравнения, `Contains`, `StartsWith`, `ToLower`, `Length`, арифметика и многое другое.

```bug
Поиск по архиву работает минуту. Какая строка виновата?
---
var found = db.Cards
    .AsEnumerable() <-
    .Where(card => card.Title.Contains(text))
    .ToList();
> После `AsEnumerable` всё считает программа: из базы приехала вся таблица. Без этой строки `Contains` стал бы условием в SQL.
```

```compare aspnet
await db.Cards.Where(c => c.Day == day).OrderBy(c => c.Title).ToListAsync();
=== express
await prisma.card.findMany({ where: { day }, orderBy: { title: 'asc' } });
> В Prisma условие это объект, а в EF Core обычное выражение C#, и компилятор проверит имена.
=== fastapi
session.scalars(select(Card).where(Card.day == day).order_by(Card.title)).all()
> `select` тоже ленивый: в базу уйдёт, когда его отдадут сессии.
=== django
Card.objects.filter(day=day).order_by("title")
> QuerySet тоже ленивый: запрос уйдёт, только когда результат понадобится.
=== spring
cardRepository.findByDayOrderByTitle(day);
> Spring Data читает запрос по имени метода. Для сложных пишут `@Query`.
```

```work
Когда пишут SQL руками
Отчёт с оконными функциями проще написать на SQL, чем угадывать, какой LINQ его даст. Для этого есть `FromSql`: `db.Cards.FromSql($"SELECT * FROM Cards WHERE Day = {day}")`. Подстановка здесь безопасна: значение уходит параметром. А вот `FromSqlRaw` со склеенной строкой это готовая SQL-инъекция.
```

## Что запомнить

- `IQueryable` это описание запроса, его дополняют по частям.
- `ToListAsync` отправляет запрос, поэтому фильтры стоят до него.
- `Select` берёт только нужные колонки.
