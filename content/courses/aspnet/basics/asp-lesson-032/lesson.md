# Связи между классами

У линии много станций, у станции одна линия. В таблицах это внешний ключ, в классах список и ссылка. EF Core держит их вместе.

## Архив Горизонта

У Миры две тетради: в одной линии, в другой станции. Чтобы ответить пассажиру, она листает обе сразу и держит закладку подбородком. Пассажиры думают, что это традиция.

## Один ко многим

```aspnet run
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Logging.AddFilter("Microsoft.EntityFrameworkCore.Database.Command", LogLevel.Information);
builder.Services.AddDbContext<City>(options => options.UseSqlite("Data Source=city.db"));
var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<City>();
    db.Database.EnsureCreated();
    db.Lines.Add(new Line { Name = "Красная", Stops = { new Stop { Name = "Порт" }, new Stop { Name = "Маяк" } } });
    db.SaveChanges();
}

app.MapGet("/plain", async (City db) => (await db.Lines.FirstAsync()).Stops.Count);
app.MapGet("/lines", async (City db) => await db.Lines
    .Select(line => new { line.Name, stops = line.Stops.Select(stop => stop.Name) })
    .ToListAsync());
app.MapGet("/stops/{name}", async (string name, City db) => await db.Stops
    .Where(stop => stop.Name == name)
    .Select(stop => $"{stop.Name}: {stop.Line!.Name} линия")
    .FirstOrDefaultAsync());

app.Run();

public class Line
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public List<Stop> Stops { get; set; } = [];
}

public class Stop
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public int LineId { get; set; }
    public Line? Line { get; set; }
}

public class City(DbContextOptions<City> options) : DbContext(options)
{
    public DbSet<Line> Lines => Set<Line>();
    public DbSet<Stop> Stops => Set<Stop>();
}
---
GET /plain
GET /lines
GET /stops/Маяк
```

```text output
GET /plain
sql: SELECT "l"."Id", "l"."Name"
     FROM "Lines" AS "l"
     LIMIT 1
200 OK
0

GET /lines
sql: SELECT "l"."Name", "l"."Id", "s"."Name", "s"."Id"
     FROM "Lines" AS "l"
     LEFT JOIN "Stops" AS "s" ON "l"."Id" = "s"."LineId"
     ORDER BY "l"."Id"
200 OK
[{"name":"Красная","stops":["Порт","Маяк"]}]

GET /stops/Маяк
sql: SELECT "s"."Name", "l"."Name"
     FROM "Stops" AS "s"
     INNER JOIN "Lines" AS "l" ON "s"."LineId" = "l"."Id"
     WHERE "s"."Name" = @name
     LIMIT 1
200 OK
Маяк: Красная линия
```

- `Stops` и `Line` это **навигационные свойства**: по ним ходят от класса к классу.
- `LineId` это **внешний ключ**. EF Core узнал его по имени.
- Сохраняли одну линию, а станции записались вместе с ней, уже с правильным `LineId`.

Первый ответ `0`, хотя станций две. Связанное EF Core сам не привозит: вдруг его миллион.

```quiz asp-q-321
Почему `/plain` ответил 0?
- [ ] Станции не сохранились
- [x] Запрос прочитал только линию, а станции не попросили
- [ ] `Count` считает с нуля
> Попросить можно двумя способами: `Include` или назвать нужное в `Select`.
```

## Include или Select

**`Include`** привозит связанные объекты целиком. Он нужен, когда собираешься их менять. А для ответа клиенту обычно хватает `Select`: в него попадают только нужные поля.

```fill asp-q-322
Нужна линия вместе со станциями, чтобы добавить ещё одну.
---
var line = await db.Lines
    .[[Include|Select]](line => line.Stops)
    .FirstAsync(line => line.Id == id);
line.Stops.Add(new Stop { Name = "Депо" });
await db.SaveChangesAsync();
> Объекты будут меняться, значит, нужны они сами, а не копия полей. Станция получит `LineId` сама.
```

## Круг в JSON

Отдашь клиенту `Line` со станциями напрямую, и получишь ошибку: у линии станции, у станции линия, у линии станции…

```csharp
return await db.Lines.Include(line => line.Stops).ToListAsync();
// JsonException: A possible object cycle was detected
```

Лечит это DTO: в нём нет обратной ссылки. Ещё одна причина не отдавать наружу классы базы.

## Многие ко многим

У пассажира много маршрутов, у маршрута много пассажиров. Достаточно двух списков, а таблицу между ними EF Core создаст сам:

```aspnet run
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<City>(options => options.UseSqlite("Data Source=city.db"));
var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<City>();
    db.Database.EnsureCreated();
    var morning = new Tour { Name = "утренний" };
    db.Guests.AddRange(
        new Guest { Name = "Зоя", Tours = { morning } },
        new Guest { Name = "Тимур", Tours = { morning, new Tour { Name = "ночной" } } });
    db.SaveChanges();
}

app.MapGet("/tours", async (City db) => await db.Tours
    .Select(tour => new { tour.Name, guests = tour.Guests.Count })
    .ToListAsync());
app.MapGet("/tables", (City db) => db.Model.GetEntityTypes().Select(type => type.GetTableName()));

app.Run();

public class Guest
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public List<Tour> Tours { get; set; } = [];
}

public class Tour
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public List<Guest> Guests { get; set; } = [];
}

public class City(DbContextOptions<City> options) : DbContext(options)
{
    public DbSet<Guest> Guests => Set<Guest>();
    public DbSet<Tour> Tours => Set<Tour>();
}
---
GET /tours
GET /tables
```

```text output
GET /tours
200 OK
[{"name":"утренний","guests":2},{"name":"ночной","guests":1}]

GET /tables
200 OK
["Guests","GuestTour","Tours"]
```

Таблица `GuestTour` хранит пары номеров. Нужна в ней ещё дата записи? Тогда её описывают обычным классом.

```diagram
Guest <data> | Зоя, Тимур | таблица
GuestTour <record> | GuestsId, ToursId | таблица пар
Tour <data> | утренний, ночной | таблица
---
GuestTour -> Guest: номер гостя
GuestTour -> Tour: номер маршрута
---
1. Guest: у Зои номер 1, у Тимура 2
2. GuestTour > Guest: первая строка пары говорит «гость 1»
3. GuestTour > Tour: и «маршрут 1», утренний
4. GuestTour: ещё две пары у Тимура, 2 и 1, 2 и 2
> Две связи «один ко многим» вместе дают «многие ко многим».
```

```compare aspnet
db.Lines.Include(line => line.Stops)
=== express
prisma.line.findMany({ include: { stops: true } })
> Слово то же самое. Разница в том, что в C# опечатку в имени найдёт компилятор.
=== fastapi
select(Line).options(selectinload(Line.stops))
> Второй запрос за всеми станциями сразу. Один через `JOIN` это `joinedload`.
=== django
Line.objects.prefetch_related("stops")
> Django привезёт станции вторым запросом, EF Core одним через `JOIN`.
=== spring
@EntityGraph(attributePaths = "stops") List<Line> findAll();
> В JPA связанное можно прочитать и позже само, лениво. Отсюда знаменитая беда N+1, она в следующем уроке.
```

```work
Что будет со станциями, если удалить линию
Если внешний ключ обязательный, EF Core настраивает каскад: линию удалили, и станции исчезли вместе с ней. Для строк заказа это правильно, для заказов клиента это катастрофа. Поэтому в проектах каскад часто запрещают явно: `HasOne(…).WithMany(…).OnDelete(DeleteBehavior.Restrict)`. Тогда база откажется удалять то, на что ещё ссылаются.
```

## Что запомнить

- Список и `LineId` в классах это внешний ключ в таблице.
- Связанное не приезжает само: проси `Include` или `Select`.
- Клиенту отдают DTO, иначе JSON пойдёт по кругу.
