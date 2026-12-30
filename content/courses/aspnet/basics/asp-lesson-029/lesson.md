# Таблица из класса

До сих пор данные жили в списке внутри программы. Сервер перезапустили, и списка нет. Чтобы данные пережили перезапуск, их держат в **базе данных**.

## Архив Горизонта

Рен вёл список запчастей мелом на двери депо. Каждый вечер Сэм мыл дверь. Каждое утро Рен молча писал список заново. На пятый день они наконец встретились у двери одновременно.

## Класс становится таблицей

**Entity Framework Core**, коротко EF Core, переводит с языка классов на язык таблиц. Класс это таблица, свойство это колонка, объект это строка.

```aspnet run
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<Depot>(options => options.UseSqlite("Data Source=depot.db"));
var app = builder.Build();

using (var scope = app.Services.CreateScope())
    scope.ServiceProvider.GetRequiredService<Depot>().Database.EnsureCreated();

app.MapPost("/parts", async (Part part, Depot db) =>
{
    db.Parts.Add(part);
    await db.SaveChangesAsync();
    return Results.Created($"/parts/{part.Id}", part);
});
app.MapGet("/parts", async (Depot db) => await db.Parts.ToListAsync());

app.Run();

public class Part
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public int Count { get; set; }
}

public class Depot(DbContextOptions<Depot> options) : DbContext(options)
{
    public DbSet<Part> Parts => Set<Part>();
}
---
POST /parts
{"name": "болт", "count": 40}

POST /parts
{"name": "фара", "count": 2}

GET /parts
```

```text output
POST /parts
201 Created
Location: /parts/1
{"id":1,"name":"болт","count":40}

POST /parts
201 Created
Location: /parts/2
{"id":2,"name":"фара","count":2}

GET /parts
200 OK
[{"id":1,"name":"болт","count":40},{"id":2,"name":"фара","count":2}]
```

- **`DbContext`** это разговор с базой: что искали, что изменили.
- **`DbSet<Part>`** это таблица. Ей пишут запросы как обычному списку.
- **`Id`** база заполнила сама. Свойство с таким именем EF Core считает **первичным ключом**.
- **`EnsureCreated`** создаёт таблицы, если их ещё нет. Это для учёбы, взрослый способ будет в уроке про миграции.

```quiz asp-q-291
В коде нет ни строчки SQL. Кто его написал?
- [ ] Никто: SQLite понимает классы
- [x] EF Core: он составил `CREATE TABLE`, `INSERT` и `SELECT` по классу
- [ ] Компилятор C#
> База по-прежнему понимает только SQL. Поэтому его и учат до EF Core: чтобы видеть, что получилось.
```

## Подсмотреть SQL

Один фильтр журнала, и видно всё, что EF Core говорит базе.

```aspnet run
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Logging.AddFilter("Microsoft.EntityFrameworkCore.Database.Command", LogLevel.Information);
builder.Services.AddDbContext<Depot>(options => options.UseSqlite("Data Source=depot.db"));
var app = builder.Build();

using (var scope = app.Services.CreateScope())
    scope.ServiceProvider.GetRequiredService<Depot>().Database.EnsureCreated();

app.MapGet("/tables", (Depot db) => db.Database.GenerateCreateScript().Trim());
app.MapPost("/parts/{name}", async (string name, Depot db) =>
{
    db.Parts.Add(new Part { Name = name });
    Console.WriteLine("Add: база ещё ничего не знает");
    await db.SaveChangesAsync();
    return Results.NoContent();
});

app.Run();

public class Part
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public string? Shelf { get; set; }
}

public class Depot(DbContextOptions<Depot> options) : DbContext(options)
{
    public DbSet<Part> Parts => Set<Part>();
}
---
GET /tables
POST /parts/болт
```

```text output
GET /tables
200 OK
CREATE TABLE "Parts" (
    "Id" INTEGER NOT NULL CONSTRAINT "PK_Parts" PRIMARY KEY AUTOINCREMENT,
    "Name" TEXT NOT NULL,
    "Shelf" TEXT NULL
);

POST /parts/болт
Add: база ещё ничего не знает
sql: INSERT INTO "Parts" ("Name", "Shelf")
     VALUES (@p0, @p1)
     RETURNING "Id";
204 No Content
```

`string` стал `NOT NULL`, а `string?` разрешил пустоту: вопросительный знак в классе доехал до базы.

**`Add`** только запоминает. Запрос уходит в **`SaveChangesAsync`**, один раз на все изменения.

```bug
Ответ 201, а в таблице пусто. Где ошибка?
---
app.MapPost("/parts", (Part part, Depot db) =>
{
    db.Parts.Add(part);
    return Results.Created("/parts", part); <-
});
> До `return` забыли `await db.SaveChangesAsync()`. Контекст закрылся вместе с запросом и унёс несохранённое с собой.
```

## Почему свой контекст на каждый запрос

`AddDbContext` создаёт контекст со временем жизни **Scoped**: один на запрос. Он не умеет работать в двух потоках сразу и копит всё, что прочитал. Поэтому его берут, пользуются и отпускают.

```pairs asp-q-292
Что во что превращается?
Класс Part = таблица
Свойство Name = колонка
Объект new Part = строка
Свойство Id = первичный ключ
> Такой переводчик называют ORM: он отображает объекты на таблицы и обратно.
```

```compare aspnet
db.Parts.Add(new Part { Name = "болт" });
await db.SaveChangesAsync();
=== express
await prisma.part.create({ data: { name: 'болт' } });
> Prisma сохраняет каждой командой отдельно. EF Core собирает изменения и отправляет вместе.
=== fastapi
session.add(Part(name="болт"))
session.commit()
> SQLAlchemy устроена так же: сессия копит изменения, `commit` записывает.
=== django
Part.objects.create(name="болт")
> В Django объект сохраняет себя сам. В EF Core за сохранение отвечает контекст.
=== spring
partRepository.save(new Part("болт"));
> У JPA внутри такой же контекст, `EntityManager`, только спрятан за репозиторием.
```

```work
Какую базу берут
SQLite это один файл. Она отлична для учёбы, телефонов и маленьких программ. На серверах чаще стоят PostgreSQL или SQL Server. Код почти не меняется: вместо `UseSqlite` пишут `UseNpgsql` или `UseSqlServer`. Строку подключения держат в настройках, а пароль из неё в секретах, а не в репозитории.
```

## Что запомнить

- Класс это таблица, `DbSet` это доступ к ней, `DbContext` это разговор с базой.
- `Add` запоминает, `SaveChangesAsync` отправляет.
- Контекст живёт один запрос.
