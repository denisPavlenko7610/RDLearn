# Миграции

`EnsureCreated` создаёт таблицы один раз. Добавишь в класс свойство, а таблица останется прежней. Удалить базу и создать заново можно дома, но не там, где лежат билеты людей.

## Архив Горизонта

Аравинд перестраивал лестницу и не записывал шаги. На второй этаж попали все. Спускались по трубе, кроме Аравинда: он не признавался, что лестницу перестраивал он.

## Шаг вперёд и шаг назад

**Миграция** это записанный шаг: как изменить таблицы и как вернуть обратно. Их складывают по порядку, а база помнит, какие уже выполнены.

```aspnet run
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<Depot>(options => options.UseSqlite("Data Source=depot.db"));
var app = builder.Build();

app.MapGet("/state", async (Depot db) => new
{
    applied = await db.Database.GetAppliedMigrationsAsync(),
    pending = await db.Database.GetPendingMigrationsAsync()
});
app.MapPost("/migrate", async (Depot db) =>
{
    await db.Database.MigrateAsync();
    return Results.NoContent();
});
app.MapPost("/parts", async (Part part, Depot db) =>
{
    db.Parts.Add(part);
    await db.SaveChangesAsync();
    return part;
});

app.Run();

[DbContext(typeof(Depot)), Migration("20270110090000_CreateParts")]
public class CreateParts : Migration
{
    protected override void Up(MigrationBuilder migration) => migration.CreateTable("Parts", table => new
    {
        Id = table.Column<int>(nullable: false).Annotation("Sqlite:Autoincrement", true),
        Name = table.Column<string>(nullable: false)
    }, constraints: table => table.PrimaryKey("PK_Parts", part => part.Id));

    protected override void Down(MigrationBuilder migration) => migration.DropTable("Parts");
}

[DbContext(typeof(Depot)), Migration("20270112090000_AddShelf")]
public class AddShelf : Migration
{
    protected override void Up(MigrationBuilder migration) =>
        migration.AddColumn<string>("Shelf", "Parts", nullable: true);

    protected override void Down(MigrationBuilder migration) => migration.DropColumn("Shelf", "Parts");
}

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
GET /state
POST /migrate
GET /state
POST /parts
{"name": "болт", "shelf": "А"}
```

```text output
GET /state
200 OK
{"applied":[],"pending":["20270110090000_CreateParts","20270112090000_AddShelf"]}

POST /migrate
204 No Content

GET /state
200 OK
{"applied":["20270110090000_CreateParts","20270112090000_AddShelf"],"pending":[]}

POST /parts
200 OK
{"id":1,"name":"болт","shelf":"А"}
```

**`Up`** это шаг вперёд, **`Down`** назад. Выполненные имена база хранит в своей таблице `__EFMigrationsHistory`, поэтому второй раз шаг не сработает.

## Писать их руками не нужно

В проекте миграцию составляет инструмент: сравнивает классы с прошлым разом и записывает разницу.

```bash
dotnet tool install --global dotnet-ef
dotnet ef migrations add AddShelf
dotnet ef database update
dotnet ef migrations script --idempotent
```

Команды по порядку: поставить инструмент, создать миграцию, применить её к своей базе, получить готовый SQL для сервера.

```order
В классе появилось новое свойство. Что дальше?
1. dotnet ef migrations add AddShelf
2. прочитать созданный файл
3. dotnet ef database update
4. git commit
> Файл миграции это код: его читают, проверяют и хранят в Git вместе с классом.
```

```quiz asp-q-351
Свойство `Name` переименовали в `Title`, и инструмент создал миграцию. Почему её нельзя применять не глядя?
- [ ] Переименовать колонку в SQL невозможно
- [x] Инструмент мог решить, что `Name` удалили, а `Title` добавили, и данные пропадут
- [ ] Миграция всегда пустая
> Он видит только «было» и «стало». Увидишь `DropColumn` и `AddColumn` вместо `RenameColumn`, поправь руками.
```

## Обязательная колонка в полной таблице

В таблице уже тысяча строк. Новая колонка `NOT NULL` для них пустая, и база откажет. Поэтому дают значение по умолчанию:

```csharp
migration.AddColumn<int>("Count", "Parts", nullable: false, defaultValue: 0);
```

```bug
Миграция прошла на пустой базе и упала на настоящей. Где причина?
---
protected override void Up(MigrationBuilder migration)
{
    migration.AddColumn<string>("Note", "Parts", nullable: true);
    migration.AddColumn<string>("Owner", "Parts", nullable: false); <-
}
> Старым строкам нечего записать в обязательную колонку. Нужен `defaultValue` или колонка, которую сначала заполнят, а потом сделают обязательной.
```

```compare aspnet
dotnet ef migrations add AddShelf
dotnet ef database update
=== express
npx prisma migrate dev --name add_shelf
> Prisma хранит миграции готовым SQL, EF Core классами на C#.
=== fastapi
alembic revision --autogenerate -m "add shelf"
alembic upgrade head
> Alembic тоже сравнивает классы с базой и пишет черновик, который надо прочитать.
=== django
python manage.py makemigrations
python manage.py migrate
> Django первым сделал этот порядок привычным: создать, прочитать, применить.
=== spring
V2__add_shelf.sql
> С Flyway миграцию обычно пишут сами, на SQL, а номер стоит в имени файла.
```

```work
Две версии одновременно
При выкладке старый и новый сервер несколько минут работают вместе с одной базой. Удалишь колонку сразу, и старый начнёт падать. Поэтому меняют в два захода. Сначала добавляют новое, код пишет в оба места. Следующей выкладкой, когда старых серверов нет, убирают старое. Приём называют expand and contract. А `MigrateAsync` при старте на десяти серверах сразу лучше не запускать: миграцию выполняет отдельный шаг выкладки.
```

## Что запомнить

- Миграция это записанное изменение таблиц с обратным ходом.
- Созданный файл читают до применения.
- На большой базе новое добавляют раньше, чем удаляют старое.
