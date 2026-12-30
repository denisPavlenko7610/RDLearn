# Каждому делу своё место

Адрес принял запрос, проверил, сходил в базу, посчитал скидку, отправил письмо. Сначала это удобно. Через год в одной функции двести строк, и трогать её страшно.

## Архив Горизонта

Марк пошёл узнать, как вернуть билет. В окошке кассы знали половину правила, на складе вторую, а исключение для вторников помнил только Сэм. Правило собирали впятером, как мебель без инструкции.

## Три места

- **Адрес** разговаривает на языке HTTP: принять, вызвать, ответить статусом.
- **Служба** знает правила дела: можно ли вернуть билет и сколько денег отдать.
- **Контекст** хранит.

```aspnet run
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<Desk>(options => options.UseSqlite("Data Source=desk.db"));
builder.Services.AddScoped<RefundService>();
var app = builder.Build();

using (var scope = app.Services.CreateScope())
    scope.ServiceProvider.GetRequiredService<Desk>().Database.EnsureCreated();

app.MapPost("/tickets/{id:int}/refund", async (int id, RefundService refunds) => await refunds.Refund(id) switch
{
    RefundResult.Done done => Results.Ok(new { done.Money }),
    RefundResult.TooLate => Results.Conflict("Поезд уже ушёл"),
    _ => Results.NotFound()
});

app.Run();

public abstract record RefundResult
{
    public record Done(int Money) : RefundResult;
    public record TooLate : RefundResult;
    public record NotFound : RefundResult;
}

public class RefundService(Desk db)
{
    public async Task<RefundResult> Refund(int id)
    {
        if (await db.Tickets.FindAsync(id) is not { } ticket)
            return new RefundResult.NotFound();
        if (ticket.HoursLeft <= 0)
            return new RefundResult.TooLate();

        int money = ticket.HoursLeft >= 24 ? ticket.Price : ticket.Price / 2;
        db.Tickets.Remove(ticket);
        await db.SaveChangesAsync();
        return new RefundResult.Done(money);
    }
}

public class Ticket
{
    public int Id { get; set; }
    public int Price { get; set; }
    public int HoursLeft { get; set; }
}

public class Desk(DbContextOptions<Desk> options) : DbContext(options)
{
    public DbSet<Ticket> Tickets => Set<Ticket>();

    protected override void OnModelCreating(ModelBuilder model) => model.Entity<Ticket>().HasData(
        new Ticket { Id = 1, Price = 100, HoursLeft = 48 },
        new Ticket { Id = 2, Price = 100, HoursLeft = 5 },
        new Ticket { Id = 3, Price = 100, HoursLeft = 0 });
}
---
POST /tickets/1/refund
POST /tickets/2/refund
POST /tickets/3/refund
POST /tickets/9/refund
```

```text output
POST /tickets/1/refund
200 OK
{"money":100}

POST /tickets/2/refund
200 OK
{"money":50}

POST /tickets/3/refund
409 Conflict
"Поезд уже ушёл"

POST /tickets/9/refund
404 Not Found
```

Служба ничего не знает о HTTP: ни статусов, ни `Results`. Её можно вызвать из фоновой задачи, из другого адреса и из теста.

```diagram
Адрес <step> | принять и ответить | HTTP
RefundService | правила возврата | служба
Desk <data> | таблицы | контекст
---
Адрес -> RefundService: что сделать
RefundService -> Desk: что сохранить
---
1. Адрес: пришёл `POST /tickets/2/refund`
2. Адрес > RefundService: верни билет 2
3. RefundService > Desk: найди его и удали
4. Desk > RefundService: готово
5. RefundService > Адрес: `Done(50)`, половина цены
6. Адрес: перевёл итог в 200 и JSON
> Стрелки идут в одну сторону. База не знает о правилах, а правила не знают о HTTP.
```

```quiz asp-q-371
Скидка для вторника появилась в адресе `/refund`. Чем это плохо?
- [ ] Адреса медленнее служб
- [x] Второе место, где возвращают билеты, о скидке не узнает
- [ ] Компилятор такое не пропустит
> Правило должно жить в одном месте. Иначе касса и приложение однажды вернут разные деньги.
```

## Нужен ли репозиторий

`DbSet` уже умеет найти, добавить и удалить. Обёртка `ITicketRepository` с теми же методами чаще всего ничего не добавляет. Её заводят, когда есть причина: сложный запрос нужен в пяти местах, или данные лежат не в базе, а у чужой службы.

```bug
Служба знает лишнее. Какая строка мешает проверить её тестом?
---
public class RefundService(Desk db)
{
    public async Task<IResult> Refund(int id) <-
    {
        // правила возврата
    }
}
> `IResult` это ответ HTTP. Служба пусть возвращает итог дела, а в статус его превратит адрес.
```

## Проверить службу тестом

Настоящая база в памяти, никакого сервера. База живёт, пока открыто соединение:

```csharp
[Fact]
public async Task Half_the_price_on_the_last_day()
{
    await using var connection = new SqliteConnection("Data Source=:memory:");
    await connection.OpenAsync();
    var options = new DbContextOptionsBuilder<Desk>().UseSqlite(connection).Options;
    await using var db = new Desk(options);
    await db.Database.EnsureCreatedAsync();

    var result = await new RefundService(db).Refund(id: 2);

    Assert.Equal(new RefundResult.Done(50), result);
}
```

А весь путь целиком, от адреса до базы, проверяет **`WebApplicationFactory`**: она поднимает сервер внутри теста и даёт обычный `HttpClient`.

```pairs asp-q-372
Куда положить?
Статус 404 = адрес
Правило «за сутки возвращаем всё» = служба
Уникальный номер места = контекст
Формат даты в ответе = DTO
> Спроси, кто удивится, если это поменять. Клиент API, директор станции или администратор базы.
```

```compare aspnet
public class RefundService(Desk db) { … }
builder.Services.AddScoped<RefundService>();
=== express
export const refundService = (db) => ({ async refund(id) { … } });
> Express не навязывает порядка, поэтому слои держатся на договорённости.
=== fastapi
def refund_ticket(session: Session, ticket_id: int) -> Refund: …
> Правила держат в обычных функциях без `HTTPException`, а маршрут переводит их ошибки в коды.
=== django
def refund_ticket(ticket_id: int) -> Refund: …
> В Django такие функции складывают в `services.py`, а views оставляют тонкими.
=== spring
@Service public class RefundService { … }
> Spring называет слои прямо в аннотациях: `@Controller`, `@Service`, `@Repository`.
```

```work
По слоям или по делам
Папки `Controllers`, `Services`, `Repositories` удобны, пока проект мал. Потом ради одной кнопки приходится открывать четыре папки. Поэтому многие группируют по делам: папка `Refunds`, а в ней адрес, служба, DTO и тест. Это зовут vertical slice. А Clean Architecture разносит слои по отдельным проектам, чтобы правила физически не могли сослаться на базу. Начинать с неё в маленьком API незачем: сначала должно стать тесно.
```

## Что запомнить

- Адрес говорит на HTTP, служба знает правила, контекст хранит.
- Служба возвращает итог дела, а не статус.
- Правило живёт в одном месте, и его проверяет тест без сервера.
