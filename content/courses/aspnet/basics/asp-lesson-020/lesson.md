# Кто ты и что тебе можно

Два вопроса легко перепутать. **Аутентификация**: кто ты? **Авторизация**: можно ли тебе это? Сначала первый, потом второй.

## Архив Горизонта

Кай показал Дельте пропуск. «Личность подтверждена, это Кай», сказал Дельта и не открыл дверь. «Так это же я!» «Подтверждаю повторно. Кай. Каю сюда нельзя».

## Токен вместо лица

Сервер не помнит, кто спрашивал минуту назад. Поэтому после входа он выдаёт **токен**, а приложение прикладывает его к каждому запросу в заголовке `Authorization`.

```aspnet run
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication.BearerToken;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddAuthentication(BearerTokenDefaults.AuthenticationScheme).AddBearerToken();
builder.Services.AddAuthorization();
var app = builder.Build();

app.MapPost("/login", (string name) =>
{
    ClaimsIdentity identity = new([new Claim(ClaimTypes.Name, name)], BearerTokenDefaults.AuthenticationScheme);
    return Results.SignIn(new ClaimsPrincipal(identity));
});

app.MapGet("/", () => "Открыто всем");
app.MapGet("/me", (ClaimsPrincipal user) => $"Это {user.Identity?.Name}").RequireAuthorization();

app.Run();
---
GET /
GET /me
POST /login?name=Кай
GET /me
Authorization: Bearer {{accessToken}}
```

```text output
GET /
200 OK
Открыто всем

GET /me
401 Unauthorized
WWW-Authenticate: Bearer

POST /login?name=Кай
200 OK
{"tokenType":"Bearer","accessToken":"L01pY3Jvc29m…","expiresIn":3600,"refreshToken":"L01pY3Jvc29m…"}

GET /me
200 OK
Это Кай
```

Запись `{{accessToken}}` в запросах подставит токен из прошлого ответа. Так делают и в файлах `.http` в редакторе.

- **`AddAuthentication`** говорит, как узнавать людей. Здесь по токену.
- **`RequireAuthorization`** закрывает адрес: без токена будет **401 Unauthorized**.
- **`ClaimsPrincipal`** это тот, кто пришёл. Факты о нём называются **claims**.

Пароль мы пока не спрашиваем, это в следующем уроке.

```quiz asp-q-201
Запрос без токена к закрытому адресу. Какой ответ?
- [x] 401: сервер не знает, кто это
- [ ] 403: сервер знает, но не пускает
- [ ] 404: адрес спрятан
> Название сбивает: 401 «Unauthorized» на самом деле значит «не представился».
```

## Узнали, но нельзя

```aspnet run
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication.BearerToken;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddAuthentication(BearerTokenDefaults.AuthenticationScheme).AddBearerToken();
builder.Services.AddAuthorization();
var app = builder.Build();

app.MapPost("/login", (string name, string role) =>
{
    Claim[] claims = [new(ClaimTypes.Name, name), new(ClaimTypes.Role, role)];
    ClaimsIdentity identity = new(claims, BearerTokenDefaults.AuthenticationScheme);
    return Results.SignIn(new ClaimsPrincipal(identity));
});

app.MapGet("/reactor", () => "Осторожно, горячо").RequireAuthorization(policy => policy.RequireRole("engineer"));

app.Run();
---
POST /login?name=Кай&role=cook
GET /reactor
Authorization: Bearer {{accessToken}}

POST /login?name=Рен&role=engineer
GET /reactor
Authorization: Bearer {{accessToken}}
```

```text output
POST /login?name=Кай&role=cook
200 OK
{"tokenType":"Bearer","accessToken":"L01pY3Jvc29m…","expiresIn":3600,"refreshToken":"L01pY3Jvc29m…"}

GET /reactor
403 Forbidden

POST /login?name=Рен&role=engineer
200 OK
{"tokenType":"Bearer","accessToken":"L01pY3Jvc29m…","expiresIn":3600,"refreshToken":"L01pY3Jvc29m…"}

GET /reactor
200 OK
Осторожно, горячо
```

Кая сервер узнал, но роль не та: **403 Forbidden**. Входить ещё раз бесполезно, ответ не изменится.

```pairs asp-q-202
Что случилось?
401 = не представился или токен устарел
403 = представился, но права нет
400 = запрос составлен неверно
> На 401 приложение открывает вход. На 403 показывает «нет доступа».
```

```compare aspnet
app.MapGet("/me", (ClaimsPrincipal user) => user.Identity!.Name).RequireAuthorization();
=== express
app.get('/me', passport.authenticate('bearer', { session: false }), (req, res) => res.send(req.user.name));
> `req.user` это параметр `ClaimsPrincipal`, а проверка висит на адресе одним словом.
=== fastapi
@app.get("/me")
def me(user: Annotated[User, Depends(current_user)]): return user.name
> `current_user` пишут сами: она читает куку или токен и бросает 401.
=== django
@login_required
def me(request): return HttpResponse(request.user.username)
> `@login_required` это `RequireAuthorization`. Только сервер ответит 401, а не отправит на страницу входа.
=== spring
http.authorizeHttpRequests(a -> a.requestMatchers("/me").authenticated())
> Правило стоит прямо у адреса, а не в общем списке настроек.
```

```work
Закрыто по умолчанию
Забыть `RequireAuthorization` на одном адресе из ста очень легко, и заметят это не те люди. Поэтому в серьёзных проектах делают наоборот: закрывают всё сразу через `FallbackPolicy`, а открытые адреса помечают `AllowAnonymous()`. Тогда забытая пометка даёт лишний 401, а не утечку.
```

## Что запомнить

- Аутентификация: кто ты. Авторизация: что тебе можно.
- 401 значит «представься», 403 значит «тебе нельзя».
- Токен прикладывают к каждому запросу.
