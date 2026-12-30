# Ограничение частоты

Один скрипт с ошибкой шлёт тысячу запросов в секунду, и сервер отвечает только ему. Остальные ждут. **Ограничение частоты**, rate limiting, делит внимание сервера честно.

## Архив Горизонта

Кнопку вызова лифта жмут, пока он не приедет. Рекорд Тимура: сорок два раза. Лифт честно выполнил все сорок два и до вечера ездил сам с собой. Кай повесил табличку: «Он понял с первого».

## Окно и счётчик

```aspnet run
using Microsoft.AspNetCore.RateLimiting;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddFixedWindowLimiter("lift", window =>
    {
        window.PermitLimit = 2;
        window.Window = TimeSpan.FromMinutes(1);
    });
});
var app = builder.Build();

app.UseRateLimiter();

app.MapPost("/lift/call", () => "Еду").RequireRateLimiting("lift");
app.MapGet("/lift", () => "Стою на третьем");

app.Run();
---
POST /lift/call
POST /lift/call
POST /lift/call
GET /lift
```

```text output
POST /lift/call
200 OK
Еду

POST /lift/call
200 OK
Еду

POST /lift/call
429 Too Many Requests

GET /lift
200 OK
Стою на третьем
```

Двое прошли, третий получил **429 Too Many Requests**: «слишком часто». Другой адрес работает как работал. Через минуту счётчик начнётся заново.

По умолчанию отказ приходит с кодом 503, поэтому `RejectionStatusCode` почти всегда меняют.

```quiz asp-q-261
Что должно сделать приложение, получив 429?
- [x] Подождать и повторить позже
- [ ] Сразу повторить ещё раз
- [ ] Показать «неверный запрос»
> Запрос верный, просто не вовремя. Сколько ждать, сервер подсказывает заголовком `Retry-After`.
```

## Каждому свой счётчик

Общий счётчик наказывает всех за одного. Поэтому людей делят на **части**: по имени, ключу или адресу.

```aspnet run
using System.Threading.RateLimiting;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = 429;
    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.Request.Headers["X-Guest"].ToString(),
            _ => new FixedWindowRateLimiterOptions { PermitLimit = 1, Window = TimeSpan.FromMinutes(1) }));
    options.OnRejected = (context, _) =>
    {
        context.HttpContext.Response.Headers.RetryAfter = "60";
        return ValueTask.CompletedTask;
    };
});
var app = builder.Build();

app.UseRateLimiter();
app.MapGet("/", () => "Заходи");

app.Run();
---
GET /
X-Guest: timur

GET /
X-Guest: timur

GET /
X-Guest: iona
```

```text output
GET /
200 OK
Заходи

GET /
429 Too Many Requests
Retry-After: 60

GET /
200 OK
Заходи
```

Тимур исчерпал своё, а Иона этого не заметила. В жизни ключом берут имя вошедшего, а для незнакомцев адрес: заголовок легко подделать.

## Виды счётчиков

```pairs asp-q-262
Какой счётчик как работает?
Fixed window = сто запросов в минуту, потом новая минута
Sliding window = сто за любые последние шестьдесят секунд
Token bucket = запас монет, который понемногу пополняется
Concurrency = не больше десяти одновременно
> У простого окна есть щель: сто запросов в конце минуты и ещё сто в начале следующей. Скользящее окно её закрывает.
```

```compare aspnet
app.MapPost("/lift/call", Call).RequireRateLimiting("lift");
=== express
app.post('/lift/call', rateLimit({ windowMs: 60_000, limit: 2 }), call);
> Отдельный пакет не нужен. Правило получило имя, и его можно повесить на любые адреса.
=== fastapi
@app.post("/lift/call")
@limiter.limit("2/minute")
def call(request: Request): ...
> Это сторонний пакет SlowAPI. Часто предел ставят раньше, на входном прокси.
=== django
REST_FRAMEWORK = {"DEFAULT_THROTTLE_RATES": {"lift": "2/min"}}
> Throttling это то же самое. Здесь доступны четыре вида счётчиков.
=== spring
@RateLimiter(name = "lift") String call() { ... }
> В Spring это библиотека Resilience4j, в ASP.NET Core часть платформы.
```

```work
Серверов несколько, счётчик у каждого свой
Счётчик живёт в памяти одного сервера. Их три, значит и лимит втрое больше. Поэтому грубый предел ставят на входе, в шлюзе или облаке, а в приложении точные правила: пять попыток входа, десять писем в час. Особенно берегут три адреса: вход, сброс пароля и всё, что отправляет SMS за деньги.
```

## Что запомнить

- Слишком часто это 429 и `Retry-After`.
- Счётчик заводят на каждого, а не один на всех.
- Вход и дорогие действия ограничивают в первую очередь.
