# Ошибки по одному образцу

Что увидит приложение, если в коде что-то взорвётся? Пустой ответ 500 ничего не объясняет, а полный текст исключения расскажет чужим, где у тебя база. Нужна середина.

## Архив Горизонта

Табло на вокзале показало пассажирам: «NullReferenceException в строке 47». Двое решили, что это новый поезд. Один даже занял очередь.

## Problem Details

Для ошибок есть общий формат, **Problem Details**: тип, заголовок, статус, подробности. Его понимают и готовые библиотеки, и люди.

```aspnet run
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddProblemDetails();
var app = builder.Build();

app.UseExceptionHandler();
app.UseStatusCodePages();

app.MapGet("/crash", string () => throw new InvalidOperationException("База 10.0.0.7 не отвечает"));
app.MapGet("/empty", () => Results.NotFound());

app.Run();
---
GET /crash
GET /empty
GET /nowhere
```

```text output
GET /crash
fail: InvalidOperationException: База 10.0.0.7 не отвечает
500 Internal Server Error
Content-Type: application/problem+json
{"type":"https://tools.ietf.org/html/rfc9110#section-15.6.1","title":"An error occurred while processing your request.","status":500,"traceId":"request-1"}

GET /empty
404 Not Found
Content-Type: application/problem+json
{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.5","title":"Not Found","status":404,"traceId":"request-2"}

GET /nowhere
404 Not Found
Content-Type: application/problem+json
{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.5","title":"Not Found","status":404,"traceId":"request-3"}
```

- **`UseExceptionHandler`** ловит всё, что вылетело, и отвечает 500 без подробностей.
- **`UseStatusCodePages`** даёт тело пустым ответам 404, 401 и другим.
- **`AddProblemDetails`** делает так, чтобы оба говорили в одном формате.

Адрес базы попал в **журнал** (строка `fail`), а в ответ не попал. Связать их помогает `traceId`: человек пришлёт номер, а ты найдёшь запись.

```quiz asp-q-141
Пользователь видит `"status": 500` и `traceId`. Где подробности?
- [x] В журнале сервера, по этому `traceId`
- [ ] В ответе, просто скрыты
- [ ] Нигде, их надо угадать
> Снаружи номер, внутри вся история. Поэтому исключение и пишут в журнал целиком.
```

## Своя ошибка, свой статус

Некоторые исключения означают вовсе не поломку. «Билет не найден» это 404, а не 500. Их переводит **обработчик**.

```aspnet run
using Microsoft.AspNetCore.Diagnostics;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<TicketErrors>();
var app = builder.Build();

app.UseExceptionHandler();

app.MapGet("/tickets/{id:int}", (int id) =>
    id == 1 ? "Окно, вагон 3" : throw new TicketNotFoundException(id));

app.Run();

class TicketNotFoundException(int id) : Exception($"Билета {id} нет");

class TicketErrors(IProblemDetailsService problems) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext context, Exception exception, CancellationToken token)
    {
        if (exception is not TicketNotFoundException) return false;

        context.Response.StatusCode = StatusCodes.Status404NotFound;
        return await problems.TryWriteAsync(new()
        {
            HttpContext = context,
            ProblemDetails = { Title = "Билет не найден", Detail = exception.Message }
        });
    }
}
---
GET /tickets/1
GET /tickets/9
```

```text output
GET /tickets/1
200 OK
Окно, вагон 3

GET /tickets/9
404 Not Found
Content-Type: application/problem+json
{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.5","title":"Билет не найден","status":404,"detail":"Билета 9 нет","traceId":"request-2"}
```

Вернул `true`, значит ошибка обработана. Вернул `false`, значит «не моё», и дальше ответит общий обработчик пятисоткой.

```fill asp-q-142
Обработчик знает только свои исключения. Что вернуть для чужих?
---
if (exception is not TicketNotFoundException) return [[false|true]];
> `false` передаёт ошибку дальше. С `true` чужая поломка молча пропала бы, а клиент получил бы пустой ответ.
```

## Исключение или Results?

Когда «не нашли» видно прямо в функции, проще вернуть `Results.Problem` или `Results.NotFound`. Исключение удобно, когда ошибка случилась глубоко внутри служб.

```aspnet run
var app = WebApplication.CreateBuilder(args).Build();

app.MapPost("/pay/{amount:int}", (int amount) => amount > 500
    ? Results.Problem(title: "Лимит превышен", detail: $"Можно до 500, а пришло {amount}", statusCode: 422)
    : Results.Ok());

app.Run();
---
POST /pay/900
```

```text output
POST /pay/900
422 Unprocessable Entity
Content-Type: application/problem+json
{"type":"https://tools.ietf.org/html/rfc4918#section-11.2","title":"Лимит превышен","status":422,"detail":"Можно до 500, а пришло 900"}
```

```compare aspnet
app.UseExceptionHandler();
=== express
app.use((err, req, res, next) => res.status(500).json({ title: 'Server error' }));
> Обработчик ошибок тоже ставят на конвейер, но **первым**, а не последним: он ловит всё, что вылетит из шагов после него.
=== fastapi
@app.exception_handler(ShopError)
async def show(request: Request, error: ShopError): ...
> Обработчик вешают на свой класс исключения. Форма ProblemDetails не готова, её собирают сами.
=== django
REST_FRAMEWORK = {"EXCEPTION_HANDLER": "app.errors.handler"}
> Функцию-обработчик заменяет класс с `IExceptionHandler`, их может быть несколько.
=== spring
@RestControllerAdvice class Errors {
  @ExceptionHandler(TicketNotFound.class) ProblemDetail notFound(TicketNotFound e) { ... }
}
> `ProblemDetail` из Spring это тот же стандарт, поле в поле.
```

```work
Хорошая ошибка экономит звонок
«Что-то пошло не так» рождает письмо в поддержку. «Можно до 500, а пришло 900» не рождает ничего. Ошибки клиента описывай подробно: что не так и что сделать. Ошибки сервера коротко: номер запроса и извинение. И никогда не отдавай наружу текст исключения, путь к файлу и SQL.
```

## Что запомнить

- `AddProblemDetails` и два `Use...` дают всем ошибкам один вид.
- Подробности в журнал, номер запроса наружу.
- Свои исключения переводит в статусы `IExceptionHandler`.
