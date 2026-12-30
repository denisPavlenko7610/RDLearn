# Конвейер middleware

Записать каждый запрос, проверить пропуск, поймать ошибку. Такое нужно **всем** адресам сразу. Повторять это в каждой функции не придётся: общие шаги ставят на пути запроса.

## Архив Горизонта

У входа в депо три поста. Вера записывает, Марк смотрит пропуск, Сэм выдаёт какао. На обратном пути Вера записывает ещё раз: вошёл в 9:00, вышел в 9:40, какао на рукаве.

## Туда и обратно

Такой шаг называется **middleware**, промежуточный слой. Вместе они составляют **конвейер**: запрос идёт по шагам вперёд, ответ возвращается по ним же назад.

```aspnet run
var app = WebApplication.CreateBuilder(args).Build();

app.Use(async (context, next) =>
{
    Console.WriteLine($"Вера: вошёл {context.Request.Path}");
    await next(context);
    Console.WriteLine($"Вера: вышел с кодом {context.Response.StatusCode}");
});

app.MapGet("/depot", () =>
{
    Console.WriteLine("Депо: работаем");
    return "Готово";
});

app.Run();
---
GET /depot
GET /roof
```

```text output
GET /depot
Вера: вошёл /depot
Депо: работаем
Вера: вышел с кодом 200
200 OK
Готово

GET /roof
Вера: вошёл /roof
Вера: вышел с кодом 404
404 Not Found
```

- **`context`** это весь запрос и весь ответ: адрес, заголовки, статус.
- **`next(context)`** передаёт запрос следующему шагу и ждёт, пока он вернётся.
- Код до `next` работает по дороге туда, код после по дороге обратно.

```diagram
Запрос <actor> | GET /depot | клиент
Журнал <step> | записывает вход и выход | middleware
Пропуск <step> | пускает или разворачивает | middleware
Endpoint <step> | функция из MapGet | конец пути
---
Запрос -> Журнал: вход
Журнал -> Пропуск: next
Пропуск -> Endpoint: next
---
1. Запрос > Журнал: «вошёл /depot»
2. Журнал > Пропуск: next, дальше
3. Пропуск > Endpoint: пропуск есть, дальше
4. Endpoint: функция вернула ответ
5. Endpoint > Пропуск: ответ пошёл обратно
6. Пропуск > Журнал: «вышел с кодом 200»
> Первый в файле видит запрос первым, а ответ последним.
```

## Развернуть на полпути

Шаг может и не звать `next`. Тогда дальше запрос не пойдёт.

```aspnet run
var app = WebApplication.CreateBuilder(args).Build();

app.Use(async (context, next) =>
{
    if (context.Request.Headers["X-Pass"] != "depot")
    {
        context.Response.StatusCode = 401;
        await context.Response.WriteAsync("Без пропуска нельзя");
        return;
    }

    await next(context);
});

app.MapGet("/depot", () => "Проходи");

app.Run();
---
GET /depot
GET /depot
X-Pass: depot
```

```text output
GET /depot
401 Unauthorized
Без пропуска нельзя

GET /depot
200 OK
Проходи
```

```quiz asp-q-061
Журнал стоит **после** проверки пропуска. Попадут ли в него запросы без пропуска?
- [x] Нет, до журнала они не дойдут
- [ ] Да, журнал видит всё
- [ ] Да, но без адреса
> Порядок в файле это порядок на конвейере. Хочешь записывать всех, ставь журнал первым.
```

```bug
Заголовок `X-Time` иногда не добавляется, а в журнале ошибка «ответ уже начат». Где она?
---
app.Use(async (context, next) =>
{
    await next(context);
    context.Response.Headers["X-Time"] = "5"; <-
});
> Заголовки уходят раньше тела. Функция уже начала отвечать, добавлять поздно. Заголовок ставят до `next` или через `context.Response.OnStarting`.
```

```compare aspnet
app.Use(async (context, next) =>
{
    Console.WriteLine(context.Request.Path);
    await next(context);
});
=== express
app.use((req, res, next) => {
  console.log(req.path);
  next();
});
> Идея та же. Важная разница: `await next(context)` дожидается ответа, поэтому код после него видит готовый статус.
=== fastapi
@app.middleware("http")
async def log(request: Request, call_next):
    print(request.url.path)
    return await call_next(request)
> `call_next` это `next`. Последний подключённый слой оказывается самым внешним.
=== django
def log(get_response):
    def middleware(request):
        print(request.path)
        return get_response(request)
    return middleware
> `get_response` это `next`. Порядок задают прямо в `Program.cs`, а не списком `MIDDLEWARE` в настройках.
=== spring
class LogFilter extends OncePerRequestFilter {
  protected void doFilterInternal(HttpServletRequest rq, HttpServletResponse rs, FilterChain chain)
      throws IOException, ServletException {
    System.out.println(rq.getRequestURI());
    chain.doFilter(rq, rs);
  }
}
> `chain.doFilter` это `next`. Отдельный класс не обязателен, хватает функции.
```

```work
Готовые шаги и их порядок
Свои middleware пишут редко: журнал, ошибки, сжатие, вход и права уже есть. А вот порядок строк `app.Use...` ломают часто. Сначала перехват ошибок, потом CORS, потом `UseAuthentication`, и только за ним `UseAuthorization`. Переставь последние два, и вход перестанет работать, хотя код соберётся без единого предупреждения.
```

## Что запомнить

- Запрос идёт по шагам вперёд, ответ назад.
- Не вызвали `next`, дальше никто не узнает.
- Порядок строк это порядок работы.
