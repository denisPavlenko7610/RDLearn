# Двое меняют одно и то же

На сервере всегда много людей сразу. Двое открыли одну запись, оба поправили, оба сохранили. Чья правка осталась? Последняя, а первая тихо исчезла.

## Архив Горизонта

Марк и Кай одновременно записали себя на последнее место в вагоне. Оба получили «готово». Ехали вдвоём на одном стуле и старательно делали вид, что так задумано.

## Номер версии

К строке добавляют **токен параллельности**: обычно номер версии. При сохранении EF Core проверяет, что он прежний.

```aspnet run
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Logging.AddFilter("Microsoft.EntityFrameworkCore.Database.Command", LogLevel.Information);
builder.Services.AddDbContext<Cabin>(options => options.UseSqlite("Data Source=cabin.db"));
var app = builder.Build();

using (var scope = app.Services.CreateScope())
    scope.ServiceProvider.GetRequiredService<Cabin>().Database.EnsureCreated();

app.MapPut("/seats/{id:int}", async (int id, SeatChange change, Cabin db) =>
{
    if (await db.Seats.FindAsync(id) is not { } seat)
        return Results.NotFound();

    db.Entry(seat).Property(item => item.Version).OriginalValue = change.Version;
    seat.Note = change.Note;
    seat.Version = change.Version + 1;
    try
    {
        await db.SaveChangesAsync();
        return Results.Ok(seat);
    }
    catch (DbUpdateConcurrencyException)
    {
        return Results.Conflict("Запись уже поменяли, открой её заново");
    }
});

app.Run();

record SeatChange(string Note, int Version);

public class Seat
{
    public int Id { get; set; }
    public string Note { get; set; } = "";
    public int Version { get; set; }
}

public class Cabin(DbContextOptions<Cabin> options) : DbContext(options)
{
    public DbSet<Seat> Seats => Set<Seat>();

    protected override void OnModelCreating(ModelBuilder model)
    {
        model.Entity<Seat>().Property(seat => seat.Version).IsConcurrencyToken();
        model.Entity<Seat>().HasData(new Seat { Id = 1, Version = 1 });
    }
}
---
PUT /seats/1
{"note": "Марк", "version": 1}

PUT /seats/1
{"note": "Кай", "version": 1}
```

```text output
PUT /seats/1
sql: SELECT "s"."Id", "s"."Note", "s"."Version"
     FROM "Seats" AS "s"
     WHERE "s"."Id" = @p
     LIMIT 1
sql: UPDATE "Seats" SET "Note" = @p0, "Version" = @p1
     WHERE "Id" = @p2 AND "Version" = @p3
     RETURNING 1;
200 OK
{"id":1,"note":"Марк","version":2}

PUT /seats/1
sql: SELECT "s"."Id", "s"."Note", "s"."Version"
     FROM "Seats" AS "s"
     WHERE "s"."Id" = @p
     LIMIT 1
sql: UPDATE "Seats" SET "Note" = @p0, "Version" = @p1
     WHERE "Id" = @p2 AND "Version" = @p3
     RETURNING 1;
409 Conflict
"Запись уже поменяли, открой её заново"
```

Марк и Кай оба видели версию 1. В `UPDATE` появилось условие `AND "Version" = …`. Для Кая такой строки уже нет, и вместо тихой потери пришло **`DbUpdateConcurrencyException`**.

Способ называют **оптимистичным**: никого не блокируем и надеемся, что столкновений мало. Клиент получает версию вместе с записью и присылает её обратно.

```quiz asp-q-361
Что изменится, если версию из запроса не проверять?
- [ ] Второй получит 409
- [x] Правка второго сотрёт правку первого, и никто не узнает
- [ ] База откажет обоим
> Это называют потерянным обновлением. Ошибки нет, данные неверные, искать такое можно неделями.
```

## Всё или ничего

`SaveChangesAsync` сам выполняет свои команды в одной **транзакции**. Но если дело состоит из нескольких запросов, рамку ставят явно.

```aspnet run
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<Cabin>(options => options.UseSqlite("Data Source=cabin.db"));
var app = builder.Build();

using (var scope = app.Services.CreateScope())
    scope.ServiceProvider.GetRequiredService<Cabin>().Database.EnsureCreated();

app.MapPost("/move", async (string who, int to, Cabin db) =>
{
    await using var transaction = await db.Database.BeginTransactionAsync();

    await db.Seats.Where(seat => seat.Owner == who)
        .ExecuteUpdateAsync(set => set.SetProperty(seat => seat.Owner, (string?)null));
    int taken = await db.Seats.Where(seat => seat.Id == to && seat.Owner == null)
        .ExecuteUpdateAsync(set => set.SetProperty(seat => seat.Owner, who));

    if (taken == 0)
        return Results.Conflict("Место занято, сиди где сидишь");

    await transaction.CommitAsync();
    return Results.NoContent();
});
app.MapGet("/seats", async (Cabin db) => await db.Seats.Select(seat => $"{seat.Id}: {seat.Owner ?? "—"}").ToListAsync());

app.Run();

public class Seat
{
    public int Id { get; set; }
    public string? Owner { get; set; }
}

public class Cabin(DbContextOptions<Cabin> options) : DbContext(options)
{
    public DbSet<Seat> Seats => Set<Seat>();

    protected override void OnModelCreating(ModelBuilder model) => model.Entity<Seat>().HasData(
        new Seat { Id = 1, Owner = "Кай" }, new Seat { Id = 2, Owner = "Марк" }, new Seat { Id = 3 });
}
---
POST /move?who=Кай&to=2
GET /seats
POST /move?who=Кай&to=3
GET /seats
```

```text output
POST /move?who=Кай&to=2
409 Conflict
"Место занято, сиди где сидишь"

GET /seats
200 OK
["1: Кай","2: Марк","3: —"]

POST /move?who=Кай&to=3
204 No Content

GET /seats
200 OK
["1: —","2: Марк","3: Кай"]
```

В первый раз старое место уже освободили, а новое оказалось занято. До **`CommitAsync`** дело не дошло, и база вернула всё как было: Кай не остался стоять в проходе.

Ещё один приём спрятан во втором `UPDATE`: условие `Owner == null` стоит внутри самого запроса. Проверка и запись неразделимы, вклиниться между ними нельзя.

```bug
Два покупателя купили последний билет. Где щель?
---
var trip = await db.Trips.FirstAsync(trip => trip.Id == id);
if (trip.Left == 0) <-
    return Results.Conflict();
trip.Left--;
await db.SaveChangesAsync();
> Между проверкой и сохранением второй запрос прочитал то же число. Спасает токен версии или один `UPDATE` с условием `Left > 0`.
```

```pairs asp-q-362
Что от чего защищает?
Токен версии = двое правят одну запись
Транзакция = сделана только половина дела
Условие внутри UPDATE = проверили, а потом стало поздно
Уникальный индекс = одинаковые строки
> Они не заменяют друг друга. Покупка билета обычно требует сразу трёх.
```

```compare aspnet
model.Entity<Seat>().Property(seat => seat.Version).IsConcurrencyToken();
=== express
await prisma.seat.updateMany({ where: { id, version }, data: { note, version: version + 1 } });
> В Prisma условие с версией пишут сами и смотрят, сколько строк изменилось.
=== fastapi
__mapper_args__ = {"version_id_col": version}
> SQLAlchemy проверит версию сама и бросит `StaleDataError`.
=== django
Seat.objects.filter(id=id, version=version).update(note=note, version=version + 1)
> Приём тот же. Ещё есть `select_for_update()`: он запирает строку до конца транзакции.
=== spring
@Version private int version;
> Одна аннотация, и JPA проверяет версию сам. Исключение зовут `OptimisticLockException`.
```

```work
Кто увеличивает версию
В SQL Server есть тип `rowversion`: база меняет его сама при каждой правке, в классе это `[Timestamp] byte[]`. В PostgreSQL для того же берут системную колонку `xmin`. Наружу версию часто отдают заголовком `ETag`, а клиент присылает её в `If-Match`: так принято в HTTP, и несовпадение отвечает 412. А долгих транзакций избегают: пока она открыта, остальные ждут.
```

## Что запомнить

- Токен версии превращает потерянную правку в понятный 409.
- Несколько запросов одного дела ставят в транзакцию.
- Проверку лучше держать внутри самого `UPDATE`.
