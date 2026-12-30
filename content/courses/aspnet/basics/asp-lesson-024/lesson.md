# CORS и чужие сайты

Страница открыта на `https://horizon.example`, сервер живёт на `https://api.horizon.example`. Код верный, сервер ответил 200, а в консоли браузера красным: «blocked by CORS policy». Сломался не сервер.

## Архив Горизонта

Дельта принимает посылки. Курьер с незнакомой станции просит: «Передай ей ответ». Дельта сверяется со списком: станции в нём нет. Посылку он принял, а ответ курьеру не отдаёт. Оба смотрят друг на друга через стекло.

## Кто кому запрещает

**Origin** это схема, имя и порт: `https://horizon.example`. Страница с одного origin просит данные у другого, и **браузер** спрашивает у сервера: этой странице можно читать твой ответ?

```aspnet run
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddCors(options => options.AddDefaultPolicy(policy => policy
    .WithOrigins("https://horizon.example")
    .AllowAnyHeader()
    .AllowAnyMethod()));
var app = builder.Build();

app.UseCors();
app.MapGet("/trains", () => "Север, Юг");

app.Run();
---
GET /trains
Origin: https://horizon.example

GET /trains
Origin: https://strange.example
```

```text output
GET /trains
200 OK
Access-Control-Allow-Origin: https://horizon.example
Север, Юг

GET /trains
200 OK
Север, Юг
```

Сравни ответы. Оба 200, данные ушли в обоих случаях! Но заголовок `Access-Control-Allow-Origin` получила только своя страница. Чужой странице **браузер** ответ не покажет.

```quiz asp-q-241
Запрос из терминала через `curl` с чужим `Origin`. Увидит ли он ответ?
- [x] Да: CORS проверяет только браузер
- [ ] Нет: сервер его не пустит
- [ ] Да, но без данных
> CORS не замок для сервера. От чужих защищают вход и права, а CORS бережёт пользователя от чужих страниц.
```

## Предварительный вопрос

Перед `PUT`, `DELETE` или запросом с JSON браузер сначала посылает разведчика: метод **`OPTIONS`**. Его зовут **preflight**.

```aspnet run
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddCors(options => options.AddDefaultPolicy(policy => policy
    .WithOrigins("https://horizon.example")
    .WithMethods("GET", "DELETE")));
var app = builder.Build();

app.UseCors();
app.MapDelete("/trains/{id:int}", (int id) => $"Поезд {id} снят");

app.Run();
---
OPTIONS /trains/7
Origin: https://horizon.example
Access-Control-Request-Method: DELETE

DELETE /trains/7
Origin: https://horizon.example
```

```text output
OPTIONS /trains/7
204 No Content
Access-Control-Allow-Origin: https://horizon.example
Access-Control-Allow-Methods: GET,DELETE

DELETE /trains/7
200 OK
Access-Control-Allow-Origin: https://horizon.example
Поезд 7 снят
```

Поэтому в журнале видно два запроса вместо одного. Разведчик не получил разрешения, и настоящий `DELETE` браузер даже не отправит.

```order asp-q-242
Страница удаляет поезд через чужой API. Что по порядку?
1. Браузер посылает OPTIONS с вопросом
2. Сервер отвечает, какие методы и origin разрешены
3. Браузер отправляет сам DELETE
4. Страница получает ответ
> Простой `GET` без особых заголовков идёт сразу, без разведки.
```

```bug
Куки не доходят, а в консоли ошибка про `*`. Что не так?
---
policy.AllowAnyOrigin() <-
    .AllowAnyHeader()
    .AllowCredentials();
> С куками нельзя разрешить «всем»: любой сайт смог бы действовать от имени вошедшего. Называют точные origin. ASP.NET Core такую пару и сам не пропустит.
```

```compare aspnet
builder.Services.AddCors(o => o.AddDefaultPolicy(p => p.WithOrigins("https://horizon.example")));
=== express
app.use(cors({ origin: 'https://horizon.example' }));
> Две строки вместо одной: правило в службах, а `app.UseCors()` ставит его на конвейер.
=== fastapi
app.add_middleware(CORSMiddleware, allow_origins=["https://horizon.example"])
> Тоже встроено и тоже одной строкой.
=== django
CORS_ALLOWED_ORIGINS = ["https://horizon.example"]
> Отдельный пакет не нужен, всё встроено.
=== spring
@CrossOrigin(origins = "https://horizon.example")
> Как и там, правило можно повесить на один адрес: `.RequireCors("имя")`.
```

```work
Звёздочка «чтобы заработало»
При первой же ошибке CORS в интернете советуют `AllowAnyOrigin()`. Для открытых данных, вроде погоды, это нормально. Для API со входом нет. А если страница и сервер живут на одном адресе, `horizon.example` и `horizon.example/api`, CORS не нужен вообще: многие команды нарочно ставят перед ними общий вход и забывают о проблеме.
```

## Что запомнить

- Origin это схема, имя и порт.
- Запрещает браузер, а разрешает заголовком сервер.
- CORS не заменяет вход и права.
