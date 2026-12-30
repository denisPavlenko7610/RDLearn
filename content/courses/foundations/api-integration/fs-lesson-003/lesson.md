# Чужой адрес и вежливый браузер

Страница открыта на `localhost:5173`, сервер стоит на `localhost:5000`. Запрос дошёл, ответ пришёл, а браузер пишет красным про **CORS**. Он не сломался. Он бережёт чужие ответы.

## Архив Горизонта

ДЕЛЬТА СТОЯЛА НА ВХОДЕ. Пришёл гость и попросил письмо для соседа. Письмо Дельта принесла, прочитала адрес и не отдала. Гость кричал: «Но ты же держишь его в руках!» ДЕРЖУ. НЕ ОТДАМ.

## Что считается чужим

**Источник** (origin) это протокол, имя и порт вместе. Отличается хоть одно, и адрес уже чужой.

```pairs fs-q-031
Страница открыта на https://city.example. Это тот же источник?
https://city.example/api = да, путь не важен
https://api.city.example = нет, другое имя
http://city.example = нет, другой протокол
https://city.example:8443 = нет, другой порт
> У тебя на компьютере `localhost:5173` и `localhost:5000` тоже чужие: порты разные.
```

## Разрешить на сервере

```aspnet run
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins("https://city.example")
        .WithMethods("GET", "POST")
        .WithHeaders("content-type")));

var app = builder.Build();
app.UseCors();
app.MapGet("/api/letters", () => new[] { "Привет соседу" });
app.MapPost("/api/letters", () => Results.Created("/api/letters/1", null));
app.Run();
---
GET /api/letters
Origin: https://city.example

GET /api/letters
Origin: https://evil.example

OPTIONS /api/letters
Origin: https://city.example
Access-Control-Request-Method: POST
Access-Control-Request-Headers: content-type
```

```text output
GET /api/letters
200 OK
Access-Control-Allow-Origin: https://city.example
["Привет соседу"]

GET /api/letters
200 OK
["Привет соседу"]

OPTIONS /api/letters
204 No Content
Access-Control-Allow-Origin: https://city.example
Access-Control-Allow-Methods: GET,POST
```

- Ответ ушёл обоим, но заголовок **`Access-Control-Allow-Origin`** есть только у своих. Без него браузер не покажет ответ странице.
- Третий запрос это **preflight**. Перед `POST` с JSON браузер вежливо спрашивает: «А так можно?»
- Curl и другой сервер CORS не касается. Это правило только для браузера.

```quiz fs-q-032
Поможет ли CORS от человека, который шлёт запросы из своей программы?
- [ ] Да, сервер его не пустит
- [x] Нет, от него защищают вход и права
- [ ] Да, если убрать звёздочку
> CORS защищает людей от чужих страниц, а не сервер от запросов.
```

```bug fs-q-033
Всё разрешили, а браузер ругается: «The value of the header must not be the wildcard». Какая строка не та?
---
policy.WithOrigins("*") <-
    .AllowAnyHeader()
    .AllowCredentials();
> Куки и звёздочка вместе запрещены. Иначе любая страница читала бы данные вошедшего человека. Пиши точный адрес.
```

## Лучший CORS это никакого CORS

Проще сделать адрес общим. На компьютере разработчика это делает **прокси** в Vite: страница просит у своего адреса, а он передаёт дальше.

```javascript
// vite.config.js
export default {
    server: {
        proxy: {'/api': 'http://localhost:5000'},
    },
};
```

На сервере то же самое: страницу и API отдают с одного имени. Тогда и preflight не нужен, и куки работают без хитростей.

```diagram
Браузер <actor> | localhost:5173 | страница
Vite <step> | свой адрес | прокси
ASP.NET Core <step> | localhost:5000 | API
---
Браузер -> Vite
Vite -> ASP.NET Core
---
1. Браузер > Vite: GET /api/letters, адрес свой
2. Vite > ASP.NET Core: тот же запрос, уже не из браузера
3. ASP.NET Core > Vite: ответ
4. Vite > Браузер: ответ со своего адреса, CORS ни при чём
> Браузер так и не узнал, что сервер другой.
```

```compare react
server: {proxy: {'/api': 'http://localhost:5000'}}
=== angular
ng serve --proxy-config proxy.conf.json
> Те же правила лежат в отдельном файле.
=== vue
server: {proxy: {'/api': 'http://localhost:5000'}}
> Vue тоже собирает Vite, настройка одна.
```

```work
Красная строка в консоли
CORS винят чаще, чем он виноват. Сервер упал с `500` раньше, чем добавил заголовок, и браузер пишет про CORS. Поэтому сначала открой вкладку **Network** и посмотри на код ответа. А «расширение, которое отключает CORS» лечит только твой компьютер: у людей всё останется сломанным.
```

## Что запомнить

- Источник это протокол, имя и порт.
- CORS разрешает сервер, а следит браузер.
- Общий адрес через прокси избавляет от CORS совсем.
