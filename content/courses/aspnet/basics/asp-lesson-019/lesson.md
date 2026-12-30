# Фильтры действий

У Minimal API фильтр вешали на группу. У контроллеров они богаче: можно вклиниться до действия, после него и даже в ошибку. Ставят их одним атрибутом.

## Архив Горизонта

Марк засекал каждый прогноз секундомером. Нажать, прогноз, нажать, записать. К вечеру прогнозов было сорок, а большой палец просил отпуск. «Пусть дверь сама засекает», решил Марк.

## До и после

```aspnet run
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();
var app = builder.Build();
app.MapControllers();
app.Run();

public class NoteAttribute(string name) : ActionFilterAttribute
{
    public override void OnActionExecuting(ActionExecutingContext context) =>
        Console.WriteLine($"{name}: до");

    public override void OnActionExecuted(ActionExecutedContext context) =>
        Console.WriteLine($"{name}: после");
}

[ApiController, Route("forecast")]
[Note("класс")]
public class ForecastController : ControllerBase
{
    [HttpGet]
    [Note("метод")]
    public string Get()
    {
        Console.WriteLine("считаю прогноз");
        return "ясно";
    }
}
---
GET /forecast
```

```text output
GET /forecast
класс: до
метод: до
считаю прогноз
метод: после
класс: после
200 OK
ясно
```

Фильтр на классе обнимает фильтр на методе: вошёл первым, вышел последним. Как матрёшка, и точно так же, как middleware.

```order asp-q-191
Фильтр A стоит на классе, фильтр B на методе. В каком порядке напечатается?
1. A: до
2. B: до
3. само действие
4. B: после
5. A: после
> Снаружи внутрь, потом обратно.
```

## Не пустить

Фильтр, который сам поставил `Result`, останавливает дорогу к действию.

```aspnet run
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();
var app = builder.Build();
app.MapControllers();
app.Run();

public class RequireStationAttribute : ActionFilterAttribute
{
    public override void OnActionExecuting(ActionExecutingContext context)
    {
        if (!context.HttpContext.Request.Headers.ContainsKey("X-Station"))
            context.Result = new BadRequestObjectResult("Нужен заголовок X-Station");
    }
}

[ApiController, Route("forecast")]
public class ForecastController : ControllerBase
{
    [HttpGet, RequireStation]
    public string Get() => "ясно";

    [HttpGet("help")]
    public string Help() => "Спроси /forecast";
}
---
GET /forecast
GET /forecast
X-Station: North

GET /forecast/help
```

```text output
GET /forecast
400 Bad Request
Нужен заголовок X-Station

GET /forecast
200 OK
ясно

GET /forecast/help
200 OK
Спроси /forecast
```

## Ловить ошибки

**Фильтр исключений** срабатывает, когда действие упало. Он удобен для одной группы контроллеров. Для всего приложения лучше `IExceptionHandler`: он видит и ошибки middleware.

```aspnet run
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers(options => options.Filters.Add<TimeoutFilter>());
var app = builder.Build();
app.MapControllers();
app.Run();

public class TimeoutFilter : IExceptionFilter
{
    public void OnException(ExceptionContext context)
    {
        if (context.Exception is not TimeoutException) return;
        context.Result = new ObjectResult("Спутник молчит, попробуй позже") { StatusCode = 503 };
        context.ExceptionHandled = true;
    }
}

[ApiController, Route("sky")]
public class SkyController : ControllerBase
{
    [HttpGet]
    public string Get() => throw new TimeoutException();
}
---
GET /sky
```

```text output
GET /sky
503 Service Unavailable
Спутник молчит, попробуй позже
```

`options.Filters.Add` ставит фильтр сразу на все контроллеры.

```quiz asp-q-193
Фильтр исключений повесили на контроллеры. Поймает ли он ошибку в middleware?
- [x] Нет, он работает только вокруг действий
- [ ] Да, он ловит всё приложение
- [ ] Да, но только в журнал
> Всё, что вылетело вне контроллеров, ловит `UseExceptionHandler`. Поэтому общий обработчик нужен в любом случае.
```

```pairs asp-q-192
Какой фильтр подойдёт?
Засечь время действия = фильтр действия
Перевести исключение в 503 = фильтр исключений
Проверить право на вход = фильтр авторизации
> Авторизация идёт самой первой: незачем разбирать данные того, кого не пустят.
```

```compare aspnet
[HttpGet, RequireStation]
public string Get() => "ясно";
=== express
router.get('/forecast', requireStation, getForecast);
> Функция в середине списка превратилась в атрибут над методом.
=== fastapi
@app.get("/forecast", dependencies=[Depends(require_station)])
def forecast(): return "ясно"
> Роль фильтра играет зависимость. Её можно повесить и на весь роутер.
=== django
@require_station
def forecast(request): return HttpResponse("ясно")
> Атрибут это декоратор. Можно повесить и на целый класс.
=== spring
@Aspect class Timing { @Around("@annotation(Timed)") Object around(ProceedingJoinPoint p) throws Throwable { ... } }
> Роль перехватчиков и аспектов играют фильтры, и писать их проще.
```

```work
Middleware, фильтр или служба?
Правило короткое. Касается всех запросов, даже к картинкам: middleware. Нужны параметры действия или его результат: фильтр. Это часть дела, а не обвязка: служба. Самая дорогая ошибка это бизнес-правило в фильтре. Вызвали службу из фоновой задачи, фильтра там нет, и правило молча пропало.
```

## Что запомнить

- Фильтр класса снаружи, фильтр метода внутри.
- Поставили `context.Result`, и действие не выполнится.
- Правила самого дела живут в службах, а не в фильтрах.
