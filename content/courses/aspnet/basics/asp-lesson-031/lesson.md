# Изменить и удалить

Нашли строку, поменяли свойство, сохранили. EF Core сам сравнит «было» и «стало» и отправит только разницу.

## Архив Горизонта

Сэм менял цену какао и случайно переписал всё меню. Суп стал какао, какао стало супом. Два дня гости осторожно пробовали ложкой.

## Контекст помнит, что прочитал

```aspnet run
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Logging.AddFilter("Microsoft.EntityFrameworkCore.Database.Command", LogLevel.Information);
builder.Services.AddDbContext<Cafe>(options => options.UseSqlite("Data Source=cafe.db"));
var app = builder.Build();

using (var scope = app.Services.CreateScope())
    scope.ServiceProvider.GetRequiredService<Cafe>().Database.EnsureCreated();

app.MapPut("/menu/{id:int}/price/{price:int}", async (int id, int price, Cafe db) =>
{
    if (await db.Dishes.FindAsync(id) is not { } dish)
        return Results.NotFound();

    dish.Price = price;
    Console.WriteLine($"Состояние: {db.Entry(dish).State}");
    await db.SaveChangesAsync();
    return Results.NoContent();
});

app.Run();

public class Dish
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public int Price { get; set; }
}

public class Cafe(DbContextOptions<Cafe> options) : DbContext(options)
{
    public DbSet<Dish> Dishes => Set<Dish>();

    protected override void OnModelCreating(ModelBuilder model) => model.Entity<Dish>().HasData(
        new Dish { Id = 1, Name = "какао", Price = 30 },
        new Dish { Id = 2, Name = "суп", Price = 70 });
}
---
PUT /menu/1/price/35
PUT /menu/1/price/35
PUT /menu/9/price/1
```

```text output
PUT /menu/1/price/35
sql: SELECT "d"."Id", "d"."Name", "d"."Price"
     FROM "Dishes" AS "d"
     WHERE "d"."Id" = @p
     LIMIT 1
Состояние: Modified
sql: UPDATE "Dishes" SET "Price" = @p0
     WHERE "Id" = @p1
     RETURNING 1;
204 No Content

PUT /menu/1/price/35
sql: SELECT "d"."Id", "d"."Name", "d"."Price"
     FROM "Dishes" AS "d"
     WHERE "d"."Id" = @p
     LIMIT 1
Состояние: Unchanged
204 No Content

PUT /menu/9/price/1
sql: SELECT "d"."Id", "d"."Name", "d"."Price"
     FROM "Dishes" AS "d"
     WHERE "d"."Id" = @p
     LIMIT 1
404 Not Found
```

В `UPDATE` только `Price`. А второй запрос ничего не поменял, и `UPDATE` не было вовсе.

Это **отслеживание изменений**. Контекст помнит, каким объект пришёл из базы, и у каждого есть состояние.

```pairs asp-q-311
Какое состояние что вызовет при сохранении?
Added = INSERT
Modified = UPDATE
Deleted = DELETE
Unchanged = ничего
> Состояние меняется само: от `Add`, от присваивания свойству, от `Remove`.
```

## Удалить

```csharp
db.Dishes.Remove(dish);
await db.SaveChangesAsync();
```

## Сразу много строк

Поднять цену на всё можно циклом: прочитать тысячу строк, поменять, отправить тысячу `UPDATE`. А можно одним запросом, без чтения.

```aspnet run
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Logging.AddFilter("Microsoft.EntityFrameworkCore.Database.Command", LogLevel.Information);
builder.Services.AddDbContext<Cafe>(options => options.UseSqlite("Data Source=cafe.db"));
var app = builder.Build();

using (var scope = app.Services.CreateScope())
    scope.ServiceProvider.GetRequiredService<Cafe>().Database.EnsureCreated();

app.MapPost("/menu/raise/{amount:int}", async (int amount, Cafe db) => await db.Dishes
    .Where(dish => dish.Price < 50)
    .ExecuteUpdateAsync(set => set.SetProperty(dish => dish.Price, dish => dish.Price + amount)));

app.MapDelete("/menu/expensive", async (Cafe db) => await db.Dishes
    .Where(dish => dish.Price > 60)
    .ExecuteDeleteAsync());

app.Run();

public class Dish
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public int Price { get; set; }
}

public class Cafe(DbContextOptions<Cafe> options) : DbContext(options)
{
    public DbSet<Dish> Dishes => Set<Dish>();

    protected override void OnModelCreating(ModelBuilder model) => model.Entity<Dish>().HasData(
        new Dish { Id = 1, Name = "какао", Price = 30 },
        new Dish { Id = 2, Name = "чай", Price = 20 },
        new Dish { Id = 3, Name = "суп", Price = 70 });
}
---
POST /menu/raise/5
DELETE /menu/expensive
```

```text output
POST /menu/raise/5
sql: UPDATE "Dishes" AS "d"
     SET "Price" = "d"."Price" + @amount
     WHERE "d"."Price" < 50
200 OK
2

DELETE /menu/expensive
sql: DELETE FROM "Dishes" AS "d"
     WHERE "d"."Price" > 60
200 OK
1
```

**`ExecuteUpdateAsync`** и **`ExecuteDeleteAsync`** отправляют запрос сразу, без `SaveChangesAsync`, и возвращают число изменённых строк.

```quiz asp-q-312
`Where` перед `ExecuteDeleteAsync` случайно стёрли. Что будет?
- [ ] Ошибка: условие обязательно
- [ ] Удалится первая строка
- [x] Удалится вся таблица
> Это обычный `DELETE FROM` без условия. Такие строки перечитывают дважды.
```

## Только посмотреть

Если менять ничего не собираешься, отслеживание лишнее: оно тратит память и время. Его выключает **`AsNoTracking`**:

```csharp
var menu = await db.Dishes.AsNoTracking().ToListAsync();
```

Запросы с `Select` в свой тип и так не отслеживаются.

```bug
Цена в базе не меняется, ошибок нет. Почему?
---
var dish = await db.Dishes.AsNoTracking().FirstAsync(dish => dish.Id == id); <-
dish.Price = price;
await db.SaveChangesAsync();
> Контекст не следит за этим объектом и не знает, что цена новая. Для правки читают без `AsNoTracking`.
```

```compare aspnet
dish.Price = 35;
await db.SaveChangesAsync();
=== express
await prisma.dish.update({ where: { id }, data: { price: 35 } });
> Prisma не следит за объектами: что поменять, говорят явно.
=== fastapi
dish.price = 35
session.commit()
> Сессия SQLAlchemy тоже следит за объектами и отправит только изменённое.
=== django
dish.price = 35
dish.save(update_fields=["price"])
> Без `update_fields` Django отправит все колонки. EF Core отправляет только изменённые.
=== spring
dish.setPrice(35); // внутри @Transactional
> У JPA то же отслеживание: сохранение произойдёт в конце транзакции само.
```

```work
Мягкое удаление
Заказ клиента почти никогда не стирают по-настоящему: завтра придут с вопросом. Ставят отметку `DeletedAt`, а в `OnModelCreating` пишут глобальный фильтр: `HasQueryFilter(order => order.DeletedAt == null)`. Он сам добавится ко всем запросам. Если нужно увидеть и удалённое, есть `IgnoreQueryFilters()`.
```

## Что запомнить

- Нашли, поменяли свойство, `SaveChangesAsync`: уходит только разница.
- Много строк меняют одним запросом `ExecuteUpdateAsync`.
- Для чтения без правок есть `AsNoTracking`.
