# Что внутри JWT

Почти везде, где есть вход, встретится **JWT**: длинная строка из трёх частей через точку. Она не зашифрована. Прочитать её может любой, а вот изменить незаметно нельзя.

## Архив Горизонта

Кай нарисовал себе пропуск «начальник станции». Очень похоже, даже печать кругленькая. Вера посмотрела, достала книгу подписей и молча положила рядом настоящую. Кай молча пошёл на своё место.

## Три части

Заголовок, данные, подпись. Первые две это обычный JSON в записи **Base64Url**.

```aspnet run
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.WebUtilities;

var app = WebApplication.CreateBuilder(args).Build();
byte[] secret = Encoding.UTF8.GetBytes("ключ станции, известный только серверу");

app.MapGet("/token", () =>
{
    string header = Encode("""{"alg":"HS256","typ":"JWT"}""");
    string data = Encode("""{"sub":"vera","role":"guard"}""");
    return new { header, data, signature = Sign($"{header}.{data}") };
});
app.MapGet("/read/{part}", (string part) => Encoding.UTF8.GetString(WebEncoders.Base64UrlDecode(part)));

app.Run();

string Encode(string json) => WebEncoders.Base64UrlEncode(Encoding.UTF8.GetBytes(json));
string Sign(string text) => WebEncoders.Base64UrlEncode(HMACSHA256.HashData(secret, Encoding.UTF8.GetBytes(text)));
---
GET /token
GET /read/{{data}}
```

```text output
GET /token
200 OK
{"header":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9","data":"eyJzdWIiOiJ2ZXJhIiwicm9sZSI6Imd1YXJkIn0","signature":"UYTiaWLPpKxFyvX40iSsl655hULr3_9dekYfYU9--X8"}

GET /read/eyJzdWIiOiJ2ZXJhIiwicm9sZSI6Imd1YXJkIn0
200 OK
{"sub":"vera","role":"guard"}
```

Второй запрос прочитал данные без всякого ключа. Поэтому пароль или номер карты в токен не кладут.

**Подпись** считается из первых двух частей и секретного ключа. Поменяешь хоть букву в данных, и подпись не сойдётся, а новую без ключа не посчитать.

```quiz asp-q-221
Человек расшифровал свой токен, поменял `"role":"guard"` на `"role":"chief"` и собрал обратно. Что ответит сервер?
- [x] 401: подпись не подходит к новым данным
- [ ] Пустит: данные читаются
- [ ] 403: роль не та
> До роли дело не дойдёт. Сервер сначала проверяет подпись, и поддельный токен для него не токен.
```

## Проверить самому

```aspnet run
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.WebUtilities;

var app = WebApplication.CreateBuilder(args).Build();
byte[] secret = Encoding.UTF8.GetBytes("ключ станции");
string token = $"vera.guard.{Sign("vera.guard")}";

app.MapGet("/check", (bool forged) =>
{
    string[] parts = (forged ? token.Replace("guard", "chief") : token).Split('.');
    bool valid = CryptographicOperations.FixedTimeEquals(
        Encoding.UTF8.GetBytes(Sign($"{parts[0]}.{parts[1]}")), Encoding.UTF8.GetBytes(parts[2]));
    return valid ? $"Пускаем: {parts[1]}" : "Подделка";
});

app.Run();

string Sign(string text) => WebEncoders.Base64UrlEncode(HMACSHA256.HashData(secret, Encoding.UTF8.GetBytes(text)));
---
GET /check?forged=false
GET /check?forged=true
```

```text output
GET /check?forged=false
200 OK
Пускаем: guard

GET /check?forged=true
200 OK
Подделка
```

`FixedTimeEquals` сравнивает за одинаковое время. Обычное `==` останавливается на первой разнице, и по времени ответа подпись можно угадывать по букве.

## В настоящем проекте

Своими руками токены не проверяют. Пакет `Microsoft.AspNetCore.Authentication.JwtBearer` делает это сам, ему нужны только правила:

```csharp
builder.Services.AddAuthentication().AddJwtBearer(options =>
{
    options.Authority = "https://login.horizon.example";
    options.Audience = "trains-api";
});
```

- **Issuer**, кто выдал: чужие токены не годятся.
- **Audience**, для кого: токен от почты не откроет поезда.
- **Expires**, до какого времени: украденный токен скоро умрёт.

```pairs asp-q-222
Зачем нужна проверка?
Подпись = данные никто не менял
Audience = токен выписан именно для этого API
Expires = украденный токен работает недолго
> Все три нужны вместе. Забытая audience встречается чаще всего.
```

## Отозвать нельзя

JWT проверяют без похода в базу, поэтому он быстрый. Но и отменить его нельзя: уволили человека, а токен живёт до конца срока. Отсюда пара: короткий **access token** на минуты и длинный **refresh token**, который меняют на новый и который можно отозвать.

```compare aspnet
builder.Services.AddAuthentication().AddJwtBearer();
=== express
jwt.verify(token, key, { audience: 'trains-api', issuer: 'https://login.horizon.example' });
> Проверка подписи, срока и адресата спрятана в обработчик, в коде адресов её не видно.
=== fastapi
payload = jwt.decode(token, KEY, algorithms=["HS256"])
> Готовой настройки нет: подпись проверяет зависимость с PyJWT, строк десять.
=== django
REST_FRAMEWORK = {"DEFAULT_AUTHENTICATION_CLASSES": ["rest_framework_simplejwt.authentication.JWTAuthentication"]}
> То же самое одной настройкой, только правила задают в `AddJwtBearer`.
=== spring
http.oauth2ResourceServer(o -> o.jwt(withDefaults()));
> Spring берёт ключи по адресу издателя, и `Authority` делает ровно это.
```

```work
Где хранить токен на странице
Класть JWT в `localStorage` просто, но любой чужой скрипт на странице его прочитает. Поэтому для сайтов чаще берут куку с `HttpOnly`, а JWT оставляют разговору между серверами и мобильным приложениям. Вопрос «где храните токен?» любят на собеседованиях: ждут не одного ответа, а рассказа про риски.
```

## Что запомнить

- JWT подписан, но не зашифрован: читают все, изменить не может никто.
- Проверяют подпись, адресата и срок.
- Отозвать JWT нельзя, поэтому живёт он недолго.
