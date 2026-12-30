# Работа в фоне

Отчёт печатается минуту. Держать человека всё это время незачем: ответ «принято» можно дать сразу, а работу сделать **в фоне**.

## Архив Горизонта

К Рену приносят чайник и стоят над душой, пока он чинит. За третьим стоящим не видно чайника. Рен вешает ящик «Кладите сюда» и выдаёт бумажки с номером. Чайников больше, душа спокойна.

## Очередь и работник

```aspnet run
using System.Threading.Channels;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton(Channel.CreateUnbounded<string>());
builder.Services.AddSingleton<Shelf>();
builder.Services.AddHostedService<RepairWorker>();
var app = builder.Build();

app.MapPost("/repairs/{item}", async (string item, Channel<string> queue) =>
{
    await queue.Writer.WriteAsync(item);
    return Results.Accepted("/repairs");
});
app.MapGet("/repairs", async (Shelf shelf) =>
{
    await Task.Delay(50); // даём работнику время
    return shelf.Ready;
});

app.Run();

class Shelf
{
    public List<string> Ready { get; } = [];
}

class RepairWorker(Channel<string> queue, Shelf shelf) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await foreach (string item in queue.Reader.ReadAllAsync(stoppingToken))
            shelf.Ready.Add($"{item}: починен");
    }
}
---
POST /repairs/kettle
POST /repairs/lamp
GET /repairs
```

```text output
POST /repairs/kettle
202 Accepted
Location: /repairs

POST /repairs/lamp
202 Accepted
Location: /repairs

GET /repairs
200 OK
["kettle: починен","lamp: починен"]
```

- **`Channel`** это очередь: одни кладут, другой забирает.
- **`BackgroundService`** это работник. Он запускается вместе с сервером и крутится, пока сервер жив.
- **202 Accepted** значит «принял, но ещё не сделал». В `Location` лежит адрес, где узнать результат.

```diagram
Гость <actor> | POST /repairs | клиент
Endpoint <step> | кладёт и отвечает 202 | быстро
Очередь <data> | Channel | ожидание
Работник <step> | BackgroundService | не спеша
---
Гость -> Endpoint: чайник
Endpoint -> Очередь: WriteAsync
Работник -> Очередь: ReadAllAsync
---
1. Гость > Endpoint: принёс чайник
2. Endpoint > Очередь: положил в ящик
3. Endpoint > Гость: 202, вот номер
4. Очередь > Работник: взял следующий
5. Работник: чинит, гость уже ушёл
> Запрос закончился раньше работы. Поэтому о результате спрашивают отдельно.
```

```quiz asp-q-271
Почему нельзя просто написать `Task.Run(...)` прямо в функции адреса?
- [x] Ошибка потеряется, а при остановке сервера работа оборвётся молча
- [ ] `Task.Run` запрещён на сервере
- [ ] Он заблокирует запрос
> Брошенную задачу никто не ждёт и не видит. Работник в `BackgroundService` известен серверу: он дождётся его при остановке.
```

## Не упасть и остановиться

Необработанное исключение в работнике по умолчанию **останавливает весь сервер**. Поэтому ошибку ловят внутри цикла, на одном деле.

```aspnet run
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddHostedService<Nightly>();
var app = builder.Build();
app.MapGet("/", () => "Работаю");
app.Run();

class Nightly(ILogger<Nightly> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        foreach (string job in new[] { "журнал", "битый файл", "копия" })
        {
            try
            {
                if (job == "битый файл") throw new IOException("Не читается");
                logger.LogInformation("Готово: {Job}", job);
            }
            catch (IOException exception)
            {
                logger.LogError(exception, "Пропускаю: {Job}", job);
            }
        }

        try { await Task.Delay(Timeout.Infinite, stoppingToken); }
        catch (OperationCanceledException) { logger.LogInformation("Сворачиваюсь"); }
    }
}
---
GET /
```

```text output
info: Готово: журнал
fail: Пропускаю: битый файл
      IOException: Не читается
info: Готово: копия
GET /
200 OK
Работаю
info: Сворачиваюсь
```

Когда сервер просят остановиться, срабатывает **`stoppingToken`**. Работник видит его и заканчивает аккуратно.

```fill asp-q-272
Работнику нужна scoped служба, например база данных. Что попросить в конструкторе?
---
class Worker([[IServiceScopeFactory scopes|Database database]]) : BackgroundService
> Работник живёт как singleton и держать scoped службу не может. Он открывает свою область на каждое дело: `using var scope = scopes.CreateScope()`.
```

```compare aspnet
class RepairWorker(Channel<string> queue) : BackgroundService { ... }
=== express
const worker = new Worker('repairs', async job => repair(job.data));
> Библиотеке BullMQ нужен Redis. `Channel` живёт в памяти и ничего не требует, но и перезапуска не переживёт.
=== fastapi
tasks.add_task(repair, "kettle")
> `BackgroundTasks` делает работу после ответа. Для важного берут Celery или Taskiq.
=== django
@shared_task
def repair(item): ...
repair.delay("kettle")
> Celery это отдельный процесс. `BackgroundService` работает внутри того же сервера.
=== spring
@Async void repair(String item) { ... }
@Scheduled(fixedRate = 60000) void nightly() { ... }
> Вместо аннотации отдельный класс, зато видно начало, очередь и остановку.
```

```work
Очередь в памяти теряет заявки
Сервер перезапустили, и `Channel` опустел вместе со всеми чайниками. Для писем «добро пожаловать» это терпимо, для платежей нет. Важное сначала записывают в базу или в брокер сообщений, RabbitMQ или Kafka, и только потом отвечают 202. Готовые библиотеки для такого: Hangfire и Quartz, у них есть ещё и расписание.
```

## Что запомнить

- Долгую работу кладут в очередь и отвечают 202.
- Работник это `BackgroundService`, ошибку ловят на каждом деле.
- Очередь в памяти перезапуска не переживёт.
