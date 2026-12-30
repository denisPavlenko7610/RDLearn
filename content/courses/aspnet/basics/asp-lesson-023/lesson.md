# Роли, политики и владельцы

«Только инженерам» это роль. «Со стажем от трёх лет» это уже правило. «Только свою заявку» зависит от самой заявки. Три уровня, и у каждого свой инструмент.

## Архив Горизонта

Кай отменил заявку на ремонт. Чужую. Пропуск у него настоящий, роль верная, система не возражала. Возразил Сэм, у которого третий день течёт кран. Чужими чашками.

## Политика

**Политика** это правило с именем. Её описывают один раз, а на адресах пишут только имя.

```aspnet run
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication.BearerToken;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddAuthentication(BearerTokenDefaults.AuthenticationScheme).AddBearerToken();
builder.Services.AddAuthorization(options => options.AddPolicy("experienced", policy => policy
    .RequireRole("engineer")
    .RequireAssertion(context => int.Parse(context.User.FindFirstValue("years") ?? "0") >= 3)));
var app = builder.Build();

app.MapPost("/login", (string role, string years) => Results.SignIn(new ClaimsPrincipal(new ClaimsIdentity(
    [new Claim(ClaimTypes.Role, role), new Claim("years", years)], BearerTokenDefaults.AuthenticationScheme))));

app.MapGet("/reactor", () => "Доступ открыт").RequireAuthorization("experienced");

app.Run();
---
POST /login?role=engineer&years=1
GET /reactor
Authorization: Bearer {{accessToken}}

POST /login?role=engineer&years=5
GET /reactor
Authorization: Bearer {{accessToken}}
```

```text output
POST /login?role=engineer&years=1
200 OK
{"tokenType":"Bearer","accessToken":"L01pY3Jvc29m…","expiresIn":3600,"refreshToken":"L01pY3Jvc29m…"}

GET /reactor
403 Forbidden

POST /login?role=engineer&years=5
200 OK
{"tokenType":"Bearer","accessToken":"L01pY3Jvc29m…","expiresIn":3600,"refreshToken":"L01pY3Jvc29m…"}

GET /reactor
200 OK
Доступ открыт
```

Все требования политики должны выполниться вместе. Решат завтра, что нужен стаж пять лет, поменяют одно число.

```quiz asp-q-231
Доступ «начальнику **или** инженеру». Как записать?
- [x] `RequireRole("chief", "engineer")`
- [ ] `RequireRole("chief").RequireRole("engineer")`
- [ ] Две политики на одном адресе
> Внутри одного вызова роли работают как «или». Вызовы подряд и политики подряд работают как «и».
```

## Чья это вещь

Политика на адресе не знает, какую заявку сейчас откроют. Владельца проверяют **после** того, как вещь нашли.

```aspnet run
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication.BearerToken;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddAuthentication(BearerTokenDefaults.AuthenticationScheme).AddBearerToken();
builder.Services.AddAuthorization();
var app = builder.Build();

Dictionary<int, string> owners = new() { [1] = "sam", [2] = "kai" };

app.MapPost("/login", (string name) => Results.SignIn(new ClaimsPrincipal(new ClaimsIdentity(
    [new Claim(ClaimTypes.Name, name)], BearerTokenDefaults.AuthenticationScheme))));

app.MapDelete("/requests/{id:int}", (int id, ClaimsPrincipal user) =>
{
    if (!owners.TryGetValue(id, out string? owner) || owner != user.Identity!.Name)
        return Results.NotFound();
    owners.Remove(id);
    return Results.NoContent();
}).RequireAuthorization();

app.Run();
---
POST /login?name=kai
DELETE /requests/1
Authorization: Bearer {{accessToken}}

DELETE /requests/2
Authorization: Bearer {{accessToken}}
```

```text output
POST /login?name=kai
200 OK
{"tokenType":"Bearer","accessToken":"L01pY3Jvc29m…","expiresIn":3600,"refreshToken":"L01pY3Jvc29m…"}

DELETE /requests/1
404 Not Found

DELETE /requests/2
204 No Content
```

На чужую заявку ответили **404**, а не 403. Ответ 403 подтвердил бы, что заявка номер 1 существует, и по номерам можно было бы пересчитать все чужие.

```bug
Каждый может прочитать чужие сообщения, просто меняя номер в адресе. Где дыра?
---
app.MapGet("/messages/{id:int}", (int id) =>
    store.Find(id)) <-
    .RequireAuthorization();
> Вход есть, а проверки владельца нет. Дыра называется IDOR, а такие нарушения доступа годами держат первое место в списке OWASP. Искать надо сразу по номеру и владельцу.
```

```compare aspnet
app.MapGet("/reactor", GetReactor).RequireAuthorization("experienced");
=== express
app.get('/reactor', allow('engineer', user => user.years >= 3), getReactor);
> Своя функция `allow` превратилась в политику с именем. Описана она в одном месте.
=== fastapi
@app.get("/reactor", dependencies=[Depends(require("experienced"))])
def reactor(): ...
> Правило это функция, которая возвращает зависимость.
=== django
@permission_required("reactor.open")
def reactor(request): ...
> Права в Django лежат в базе. Здесь правило записано кодом и читает claims из токена.
=== spring
@PreAuthorize("hasRole('ENGINEER') and #user.years >= 3")
> Вместо выражения в строке обычный C#, его проверяет компилятор.
```

```work
Проверка владельца живёт в запросе к данным
Самый надёжный способ не забыть о владельце: искать сразу по двум условиям. Не «найди заявку 7 и сравни владельца», а «найди заявку 7 **этого** человека». Нет такой, значит 404, и забыть отдельный `if` уже нельзя. На ревью первым делом смотрят на любой адрес с `{id}`: откуда известно, что это его вещь?
```

## Что запомнить

- Политика это правило с именем, описанное один раз.
- Роль проверяют на адресе, владельца после того, как нашли вещь.
- На чужое отвечают 404, а не 403.
