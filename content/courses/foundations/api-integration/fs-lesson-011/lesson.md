# Кто там

Человек вошёл. Теперь каждый запрос должен говорить, кто он. Вопрос один: где страница хранит этот пропуск? Ответ решает, что случится, если на страницу проберётся чужой скрипт.

## Архив Горизонта

Аравинд приклеил пропуск на лоб, чтобы не терять. Его скопировали все, кто проходил мимо. Семь Аравиндов обедали за его счёт, и двое получили премию.

## Карман или лоб

```pairs fs-q-111
Где лежит пропуск
кука HttpOnly = в кармане браузера, скрипт её не видит
localStorage = на лбу, прочтёт любой скрипт страницы
переменная в памяти = в руке, пропадёт при обновлении
адрес страницы = на заборе, останется в журналах и истории
> Для своей страницы и своего сервера бери куку.
```

```aspnet run
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddAuthentication("Cookies").AddCookie("Cookies", options =>
    options.Events.OnRedirectToLogin = context =>
    {
        context.Response.StatusCode = 401;
        return Task.CompletedTask;
    });
builder.Services.AddAuthorization();
var app = builder.Build();

app.MapPost("/api/login", async (Login login, HttpContext context) =>
{
    if (login.Password != "орбита") return Results.Unauthorized();
    ClaimsIdentity person = new([new Claim(ClaimTypes.Name, login.Name)], "Cookies");
    await context.SignInAsync(new ClaimsPrincipal(person));
    return Results.NoContent();
});
app.MapGet("/api/me", (ClaimsPrincipal user) => new { user.Identity!.Name }).RequireAuthorization();
app.Run();

record Login(string Name, string Password);
---
GET /api/me

POST /api/login
{"name":"Аравинд","password":"орбита"}

GET /api/me
```

```text output
GET /api/me
401 Unauthorized

POST /api/login
204 No Content
Set-Cookie: .AspNetCore.Cookies=L01pY3Jvc29m…; path=/; samesite=lax; httponly

GET /api/me
200 OK
{"name":"Аравинд"}
```

Без `OnRedirectToLogin` сервер отправил бы страницу на `/Account/Login` с кодом `302`. Для сайта с формой это удобно, а `fetch` получит вместо JSON чужую страницу и споткнётся.

Страница с того же адреса шлёт куку сама. С другого нужно попросить: `fetch(url, {credentials: 'include'})`, и точный адрес в CORS.

## Обратная сторона: CSRF

Кука едет с каждым запросом, даже если его отправил чужой сайт. Это **CSRF**. Спасает пометка **`SameSite`**: с `Lax` чужая страница не сможет отправить `POST` с твоей кукой. Для форм ASP.NET Core добавляет ещё и защитный токен, antiforgery.

```quiz fs-q-112
Токен в `localStorage` не едет сам, значит CSRF ему не страшен. Почему его всё равно не советуют?
- [x] Любой чужой скрипт на странице прочитает его и унесёт
- [ ] Он занимает много места
- [ ] Браузер удалит его через час
> Чужим скриптом может стать и обновление маленькой библиотеки. Куку `HttpOnly` он не прочитает.
```

## Сеанс закончился посреди работы

Пропуск живёт недолго. Сервер ответит `401`, и страница должна пережить это спокойно: один раз обновить и повторить. Если несколько запросов упали вместе, обновление всё равно **одно на всех**.

```html run
<button>Загрузить всё</button>
<ul></ul>

<script type="module">
    let refreshing;

    async function api(url) {
        const response = await fetch(url);
        if (response.status !== 401) return response;
        refreshing ??= fetch('/api/refresh', {method: 'POST'}).finally(() => { refreshing = undefined; });
        const refreshed = await refreshing;
        return refreshed.ok ? fetch(url) : response;
    }

    document.querySelector('button').onclick = async () => {
        const urls = ['/api/me', '/api/orders', '/api/news'];
        const answers = await Promise.all(urls.map(api));
        document.querySelector('ul').innerHTML = answers.map(({status}, index) => `<li>${urls[index]}: ${status}</li>`).join('');
    };
</script>
<!-- server.js -->
const wait = ms => new Promise(done => setTimeout(done, ms));
let isFresh = false;

export default async function (request) {
    await wait(200);
    if (request.url.endsWith('/refresh')) {
        isFresh = true;
        return new Response(null, {status: 204});
    }
    return Response.json({}, {status: isFresh ? 200 : 401});
}
```

Посмотри на список запросов: три отказа, одно обновление, три удачи. `refreshing ??=` запоминает обещание, и остальные ждут его же.

```compare react
if (response.status === 401) navigate('/login', {state: {from: location}});
=== angular
export const auth: HttpInterceptorFn = (request, next) => next(request).pipe(catchError(error => error.status === 401 ? refresh(request, next) : throwError(() => error)));
> Перехватчик один на все запросы.
=== vue
router.beforeEach(to => to.meta.private && !session.user ? {name: 'login', query: {from: to.fullPath}} : true);
> Это удобство: настоящие права проверяет только сервер.
```

```work
Сервер для страницы
Когда вход делает внешняя служба, токены на страницу не отдают. Их держит сервер, а браузеру даёт обычную куку. Такой сервер называют **BFF**, Backend for Frontend. Страница не знает про токены ничего, и украсть у неё нечего. А спрятанная кнопка «Удалить» защитой не считается: запрос отправят и без кнопки.
```

## Что запомнить

- Для своей страницы пропуск держат в куке `HttpOnly`.
- `SameSite` закрывает чужие отправки, права проверяет сервер.
- На `401` обновляют пропуск один раз на всех.
