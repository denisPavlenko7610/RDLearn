# Правила в самой базе

Проверка на входе ловит почти всё. Но два запроса могут прийти одновременно, а строку может добавить и другая программа. Последнее слово всегда за базой.

## Архив Горизонта

В депо оказалось два ключа с номером семь. Один открывал кладовую, второй ничего. Три дня все думали, что сломался замок. Замок обиделся и правда сломался.

## Описать правила

Правила таблиц пишут в **`OnModelCreating`**. Этот способ называют **Fluent API**.

```aspnet run
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<Depot>(options => options.UseSqlite("Data Source=depot.db"));
var app = builder.Build();

app.MapGet("/tables", (Depot db) => db.Database.GenerateCreateScript().Trim());

app.Run();

public enum Room { Store, Tower }

public class Key
{
    public int Id { get; set; }
    public int Number { get; set; }
    public required string Owner { get; set; }
    public Room Room { get; set; }
}

public class Depot(DbContextOptions<Depot> options) : DbContext(options)
{
    public DbSet<Key> Keys => Set<Key>();

    protected override void OnModelCreating(ModelBuilder model) => model.Entity<Key>(key =>
    {
        key.HasIndex(item => item.Number).IsUnique();
        key.Property(item => item.Owner).HasMaxLength(40);
        key.Property(item => item.Room).HasConversion<string>();
        key.ToTable(table => table.HasCheckConstraint("CK_Keys_Number", "Number > 0"));
    });
}
---
GET /tables
```

```text output
GET /tables
200 OK
CREATE TABLE "Keys" (
    "Id" INTEGER NOT NULL CONSTRAINT "PK_Keys" PRIMARY KEY AUTOINCREMENT,
    "Number" INTEGER NOT NULL,
    "Owner" TEXT NOT NULL,
    "Room" TEXT NOT NULL,
    CONSTRAINT "CK_Keys_Number" CHECK (Number > 0)
);


CREATE UNIQUE INDEX "IX_Keys_Number" ON "Keys" ("Number");
```

- **`IsUnique`**: двух одинаковых номеров не будет.
- **`HasMaxLength`**: предел длины. SQLite его не проверяет, PostgreSQL и SQL Server проверяют.
- **`HasConversion<string>`**: в таблице слово `Store`, а не загадочный `0`.
- **`HasCheckConstraint`**: любое условие на SQL.

```quiz asp-q-341
Перед вставкой код проверил: такого номера нет. Зачем ещё и уникальный индекс?
- [ ] Чтобы искать быстрее, другой пользы нет
- [x] Между проверкой и вставкой успеет вклиниться другой запрос
- [ ] EF Core без него не работает
> Две вставки в одну миллисекунду обе увидят «такого нет». База же обрабатывает их по очереди и вторую отвергнет.
```

## Отказ базы это ответ 409

```aspnet run
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<Depot>(options => options.UseSqlite("Data Source=depot.db"));
var app = builder.Build();

using (var scope = app.Services.CreateScope())
    scope.ServiceProvider.GetRequiredService<Depot>().Database.EnsureCreated();

app.MapPost("/keys/{number:int}", async (int number, Depot db) =>
{
    db.Keys.Add(new Key { Number = number });
    try
    {
        await db.SaveChangesAsync();
        return Results.NoContent();
    }
    catch (DbUpdateException exception) when (exception.InnerException is SqliteException { SqliteErrorCode: 19 })
    {
        return Results.Problem($"Ключ {number} уже есть", statusCode: StatusCodes.Status409Conflict);
    }
});

app.Run();

public class Key
{
    public int Id { get; set; }
    public int Number { get; set; }
}

public class Depot(DbContextOptions<Depot> options) : DbContext(options)
{
    public DbSet<Key> Keys => Set<Key>();

    protected override void OnModelCreating(ModelBuilder model) =>
        model.Entity<Key>().HasIndex(key => key.Number).IsUnique();
}
---
POST /keys/7
POST /keys/7
```

```text output
POST /keys/7
204 No Content

POST /keys/7
fail: DbUpdateException: An error occurred while saving the entity changes. See the inner exception for details.
409 Conflict
Content-Type: application/problem+json
{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.10","title":"Conflict","status":409,"detail":"Ключ 7 уже есть"}
```

База отказала, EF Core завернул отказ в **`DbUpdateException`**. Внутри лежит ошибка самой базы, и `when` пропускает только нарушение правил. Всё остальное пусть станет честной 500.

```bug
Любая беда с базой показывается как «имя занято». Что исправить?
---
try
{
    await db.SaveChangesAsync();
}
catch (DbUpdateException) <-
{
    return Results.Conflict("Имя занято");
}
> Сюда попадёт и потерянная связь, и нарушенный внешний ключ. Нужную причину выбирают через `when` по коду внутренней ошибки.
```

## Атрибуты или Fluent API

Часть правил можно написать и атрибутами: `[MaxLength(40)]`, `[Required]`. Удобно, пока их мало. Но атрибуты умеют не всё, а классы предметной области обрастают подробностями базы. В больших проектах для каждой таблицы заводят класс `IEntityTypeConfiguration<Key>`.

```pairs asp-q-342
Какое правило от чего защищает?
Уникальный индекс = два билета на одно место
Внешний ключ = заказ несуществующего клиента
NOT NULL = строка без имени
CHECK = отрицательная цена
> Правило в базе действует на всех: на твой сервер, на соседний и на человека с консолью.
```

```compare aspnet
key.HasIndex(item => item.Number).IsUnique();
=== express
model Key { id Int @id  number Int @unique }
> В Prisma правила живут в отдельном файле схемы.
=== fastapi
number: Mapped[int] = mapped_column(unique=True)
> Правило стоит у колонки. Ошибка придёт как `IntegrityError`.
=== django
number = models.IntegerField(unique=True)
> Django пишет правило прямо у поля. Ошибка придёт как `IntegrityError`.
=== spring
@Column(unique = true) private int number;
> Аннотация работает, когда таблицы создаёт Hibernate. С миграциями индекс пишут в них.
```

```work
Нормализовать до сравнения
`Vera@mail.example` и `vera@mail.example` для базы две разные строки, а для человека одна. Поэтому рядом с почтой хранят её приведённый вид, `NormalizedEmail`, и уникальный индекс ставят на него. ASP.NET Core Identity делает так же. Забудешь, и однажды у одного человека появятся два аккаунта, а поддержка потратит день, чтобы понять, в каком из них его билеты.
```

## Что запомнить

- Правила пишут в `OnModelCreating`, и база их соблюдает для всех.
- Проверка в коде удобна человеку, индекс защищает от гонки.
- Нарушение ловят как `DbUpdateException` и отвечают 409.
