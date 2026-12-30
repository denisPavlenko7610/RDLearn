# Пароли и куки

Пароль сервер должен проверить, но знать его не должен никто, даже сам сервер. А ещё человек не хочет вводить его на каждой странице. Обе задачи давно решены, изобретать ничего не нужно.

## Архив Горизонта

Кто-то стащил тетрадь со списком паролей к шкафчикам. Утром во всех шкафчиках порядок: вор оказался аккуратным. Но Иона всё равно завела новую тетрадь, где вместо паролей странные длинные каракули.

## Хеш вместо пароля

**Хеш** считается в одну сторону: из пароля получить можно, обратно нельзя. Хранят его.

```aspnet run
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;

// Для урока повторов мало, чтобы не ждать. В жизни оставь значение по умолчанию
PasswordHasher<string> hasher = new(Options.Create(new PasswordHasherOptions { IterationCount = 100 }));
string saved = hasher.HashPassword("iona", "маяк-7");

var app = WebApplication.CreateBuilder(args).Build();

app.MapGet("/safe", () => $"В базе каракули, символов: {saved.Length}");
app.MapPost("/check", (Login login) => hasher.VerifyHashedPassword("iona", saved, login.Password).ToString());

app.Run();

record Login(string Password);
---
GET /safe
POST /check
{"password": "маяк-7"}
POST /check
{"password": "маяк-8"}
```

```text output
GET /safe
200 OK
В базе каракули, символов: 84

POST /check
200 OK
Success

POST /check
200 OK
Failed
```

**`PasswordHasher`** делает две важные вещи. Добавляет **соль**, случайную приправу, поэтому два одинаковых пароля дают разные хеши. И считает **нарочно медленно**, чтобы перебор миллионов паролей занял годы.

```quiz asp-q-211
Почему пароль нельзя хранить через обычный SHA-256?
- [x] Он слишком быстрый: украденную базу переберут за вечер
- [ ] Он слишком длинный
- [ ] Из него можно получить пароль обратно
> Видеокарта считает миллиарды SHA-256 в секунду. Медленный хеш с солью портит перебору всю экономику.
```

## Кука помнит

Для сайта токен удобнее положить в **куку**: браузер сам прикладывает её к каждому запросу.

```aspnet run
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddAuthentication("Cookies").AddCookie("Cookies");
builder.Services.AddAuthorization();
var app = builder.Build();

app.MapPost("/login", async (Login login, HttpContext context) =>
{
    if (login is not { Name: "iona", Password: "маяк-7" }) return Results.Unauthorized();
    ClaimsIdentity identity = new([new Claim(ClaimTypes.Name, login.Name)], "Cookies");
    await context.SignInAsync(new ClaimsPrincipal(identity));
    return Results.NoContent();
});
app.MapPost("/logout", (HttpContext context) => context.SignOutAsync());
app.MapGet("/me", (ClaimsPrincipal user) => new { user.Identity!.Name }).RequireAuthorization();

app.Run();

record Login(string Name, string Password);
---
POST /login
{"name": "iona", "password": "не помню"}

POST /login
{"name": "iona", "password": "маяк-7"}

GET /me
POST /logout
GET /me
```

```text output
POST /login
401 Unauthorized

POST /login
204 No Content
Set-Cookie: .AspNetCore.Cookies=L01pY3Jvc29m…; path=/; samesite=lax; httponly

GET /me
200 OK
{"name":"iona"}

POST /logout
200 OK
Set-Cookie: .AspNetCore.Cookies=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; samesite=lax; httponly

GET /me
401 Unauthorized
Location: http://localhost/Account/Login?ReturnUrl=%2Fme
```

Запросы под примером ведут себя как браузер: получили куку и возвращают её сами. После выхода сервер прислал куку с истёкшим сроком, и браузер её выбросил.

В строке `Set-Cookie` важны пометки:

- **`HttpOnly`**: скрипт на странице куку не прочитает, значит не украдёт.
- **`SameSite=Lax`**: с чужого сайта запрос на изменение придёт без неё.
- **`Secure`**: только по HTTPS. Появится сама, когда сайт работает по HTTPS.

```bug
Вход работает, но при переборе злоумышленник узнаёт, какие имена существуют. Как?
---
User? user = users.Find(login.Name);
if (user is null) return Results.NotFound("Нет такого имени"); <-
if (!Verify(user, login.Password)) return Results.Unauthorized();
> Ответы разные, и по ним собирают список имён. Говорят одно и то же: «имя или пароль неверны».
```

```compare aspnet
hasher.VerifyHashedPassword(user, saved, password)
=== express
await bcrypt.compare(password, saved)
> `bcrypt` это такой же медленный хеш с солью. Здесь подходящий класс уже встроен.
=== fastapi
password_hash = PasswordHash.recommended()
password_hash.verify(password, saved)
> Библиотека `pwdlib` с Argon2. Своей проверки паролей во фреймворке нет.
=== django
check_password(password, user.password)
> Даже алгоритм общий: PBKDF2 с солью и многими повторами.
=== spring
passwordEncoder.matches(password, saved)
> `PasswordHasher` играет роль `PasswordEncoder`.
```

```work
Своего входа лучше не писать
Подтверждение почты, сброс пароля, второй фактор, блокировка после пяти попыток: каждая мелочь это место для дыры. Поэтому берут готовое. Для своих пользователей есть ASP.NET Core Identity, для «Войти через Google» есть готовые обработчики. Пишут сами только то, что показали в уроке, и то ради понимания.
```

## Что запомнить

- Хранят хеш с солью, и считает его готовый `PasswordHasher`.
- Кука с `HttpOnly` не видна скриптам.
- На неверное имя и неверный пароль ответ одинаковый.
