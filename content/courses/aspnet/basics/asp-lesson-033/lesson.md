# Сто запросов вместо одного

Страница на компьютере разработчика открывается мгновенно, а у пользователей минуту. Чаще всего виновата одна и та же ошибка, и у неё есть имя: **N+1**.

## Архив Горизонта

Кай обзванивал станции, чтобы собрать сводку. Сначала узнал список: сто станций. Потом сто звонков: «Сколько у вас пассажиров?» На девяносто девятой его узнали по дыханию.

## Как она выглядит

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
    db.Stops.AddRange(
        new Stop { Name = "Порт", Guests = { new Guest(), new Guest() } },
        new Stop { Name = "Маяк", Guests = { new Guest() } },
        new Stop { Name = "Горы" });
    db.SaveChanges();
}

app.MapGet("/slow", async (City db) =>
{
    var lines = new List<string>();
    foreach (Stop stop in await db.Stops.ToListAsync())
        lines.Add($"{stop.Name}: {await db.Guests.CountAsync(guest => guest.StopId == stop.Id)}");
    return lines;
});
app.MapGet("/fast", async (City db) => await db.Stops
    .Select(stop => $"{stop.Name}: {stop.Guests.Count}")
    .ToListAsync());

app.Run();

public class Stop
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public List<Guest> Guests { get; set; } = [];
}

public class Guest
{
    public int Id { get; set; }
    public int StopId { get; set; }
}

public class City(DbContextOptions<City> options) : DbContext(options)
{
    public DbSet<Stop> Stops => Set<Stop>();
    public DbSet<Guest> Guests => Set<Guest>();
}
---
GET /slow
GET /fast
```

```text output
GET /slow
sql: SELECT "s"."Id", "s"."Name"
     FROM "Stops" AS "s"
sql: SELECT COUNT(*)
     FROM "Guests" AS "g"
     WHERE "g"."StopId" = @stop_Id
sql: SELECT COUNT(*)
     FROM "Guests" AS "g"
     WHERE "g"."StopId" = @stop_Id
sql: SELECT COUNT(*)
     FROM "Guests" AS "g"
     WHERE "g"."StopId" = @stop_Id
200 OK
["Порт: 2","Маяк: 1","Горы: 0"]

GET /fast
sql: SELECT "s"."Name", (
         SELECT COUNT(*)
         FROM "Guests" AS "g"
         WHERE "s"."Id" = "g"."StopId")
     FROM "Stops" AS "s"
200 OK
["Порт: 2","Маяк: 1","Горы: 0"]
```

Посчитай строки `sql:`. Первый адрес сделал один запрос за списком и по одному на каждую станцию: 1 + N. Второй уложился в один.

На трёх станциях разницы не видно. На тысяче это тысяча поездок до базы и обратно, пусть даже каждая по две миллисекунды.

```quiz asp-q-331
По какому признаку N+1 видно в коде?
- [ ] Запрос слишком длинный
- [x] Запрос к базе стоит внутри цикла
- [ ] В запросе нет `Where`
> `await db…` внутри `foreach` это почти всегда она. В журнале она видна как лесенка одинаковых запросов.
```

## Чем лечить

1. Нужен ответ клиенту: `Select` со всеми полями сразу.
2. Нужны сами объекты: `Include`.
3. Список номеров уже есть: один запрос с `Contains`.

```csharp
int[] ids = [3, 7, 12];
var stops = await db.Stops.Where(stop => ids.Contains(stop.Id)).ToListAsync();
```

```fill asp-q-332
Для трёхсот билетов нужны имена гостей. Как спросить один раз?
---
var names = await db.Guests
    .Where(guest => [[ids.Contains(guest.Id)|guest.Id == ids.First()]])
    .ToDictionaryAsync(guest => guest.Id, guest => guest.Name);
> `Contains` станет условием `IN`. Из словаря имена потом берут уже в памяти, без базы.
```

## Обратная беда: слишком много сразу

Два `Include` со списками перемножают строки. У поезда 10 вагонов и 200 билетов, и база вернёт 10 × 200 = 2000 строк, в каждой повторится весь поезд. Это **декартов взрыв**. Тут выручает **`AsSplitQuery`**: по запросу на каждый список, но не на каждую строку.

```csharp
await db.Trains.Include(t => t.Cars).Include(t => t.Tickets).AsSplitQuery().ToListAsync();
```

## Когда запрос один, а всё равно долго

Тогда базе не хватает **индекса**. Без него она читает таблицу целиком. Индекс описывают в контексте:

```csharp
protected override void OnModelCreating(ModelBuilder model) =>
    model.Entity<Guest>().HasIndex(guest => guest.Email);
```

Для внешних ключей EF Core создаёт индексы сам.

```pairs asp-q-333
Что видно и что делать?
Одинаковые запросы лесенкой = Select или Include
Строк в ответе в сто раз больше, чем нужно = AsSplitQuery
Один запрос читает всю таблицу = индекс
Приезжают колонки, которых никто не просил = Select нужных полей
> Сначала смотрят в журнал, потом лечат. Угадывать медленное место наугад дорого.
```

```compare aspnet
db.Stops.Select(stop => new { stop.Name, count = stop.Guests.Count })
=== express
prisma.stop.findMany({ include: { _count: { select: { guests: true } } } })
> Количество можно попросить вместе со списком и там.
=== fastapi
select(Stop.name, func.count(Guest.id)).join(Stop.guests).group_by(Stop.id)
> Считает база. Станции без гостей вернёт `outerjoin`.
=== django
Stop.objects.annotate(count=Count("guests"))
> `annotate` считает прямо в базе. Цикл с `stop.guests.count()` это та же беда N+1.
=== spring
@Query("select s.name, count(g) from Stop s left join s.guests g group by s.name")
> В JPA беда случается чаще: связанное читается лениво, прямо при обращении к свойству.
```

```work
Ловить до выкладки
Глазами N+1 пропускают легко, поэтому её ловят машиной. В разработке включают журнал SQL и смотрят, сколько строк даёт одна страница. В тестах считают запросы: «список поездов это не больше двух». На сервере OpenTelemetry покажет адреса, у которых на один запрос приходится пятьдесят обращений к базе. Обычно таких адресов два или три, и на них уходит половина нагрузки.
```

## Что запомнить

- Запрос внутри цикла это N+1.
- Лечат `Select`, `Include` или `Contains`.
- Медленный одиночный запрос просит индекс.
