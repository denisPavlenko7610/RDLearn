# Два проекта под одной крышей

Пока ты пишешь, программ две: Vite на `5173` и сервер на `5000`. Людям нужна одна. Страницу собирают в обычные файлы, и сервер отдаёт их сам, с того же адреса.

## Архив Горизонта

Арсен построил дом для Страницы и дом для Сервера, а между ними мост, пропускной пункт и двух сторожей. Потом поселил их вместе. Сторожа до сих пор стоят на мосту и проверяют друг друга.

## Кто отвечает на какой адрес

```aspnet run
var app = WebApplication.CreateBuilder(args).Build();

app.MapGet("/api/trains", () => new[] { "Порт", "Маяк" });
app.Map("/api/{**rest}", () => Results.NotFound());
app.MapFallback(() => Results.Content("<!doctype html><div id=root></div>", "text/html"));
app.Run();
---
GET /api/trains
GET /trains/7
GET /api/trayns
```

```text output
GET /api/trains
200 OK
["Порт","Маяк"]

GET /trains/7
200 OK
Content-Type: text/html
<!doctype html><div id=root></div>

GET /api/trayns
404 Not Found
```

Человек открыл `/trains/7` по ссылке. Такого файла нет, этот адрес знает только страница. Сервер отдаёт `index.html`, а дальше решает **роутер** на странице. Это называют **SPA fallback**.

А опечатка в адресе API должна получить `404`, а не страницу. Иначе `fetch` попробует разобрать HTML как JSON и скажет знаменитое: `Unexpected token '<'`.

В настоящем проекте строк столько же:

```csharp
app.UseDefaultFiles();
app.UseStaticFiles();
app.MapControllers();
app.MapFallbackToFile("index.html");
```

```quiz fs-q-151
В консоли: `Unexpected token '<', "<!doctype "... is not valid JSON`. Что случилось?
- [ ] Сломался сервер JSON
- [x] Вместо данных пришла страница: адрес API с опечаткой
- [ ] Нужно обновить браузер
> Открой вкладку Network и посмотри на ответ. Там будет твой собственный `index.html`.
```

## Одна сборка

```dockerfile
FROM node:26-slim AS page
WORKDIR /page
COPY web/package*.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

FROM mcr.microsoft.com/dotnet/sdk:11.0 AS server
WORKDIR /src
COPY server/ ./
RUN dotnet publish -c Release -o /app

FROM mcr.microsoft.com/dotnet/aspnet:11.0
WORKDIR /app
COPY --from=server /app ./
COPY --from=page /page/dist ./wwwroot
USER $APP_UID
ENTRYPOINT ["dotnet", "Station.dll"]
```

```diagram
web <data> | React, Angular или Vue | исходники
dist <data> | готовые файлы | HTML, CSS, JS
server <data> | ASP.NET Core | исходники
wwwroot <data> | сюда лёг dist | папка сервера
Образ <class> | один на всё | Docker
---
web -> dist: npm run build
dist -> wwwroot
server -> Образ: dotnet publish
wwwroot -> Образ
---
1. web > dist: собрать страницу
2. dist > wwwroot: положить к серверу
3. server > Образ: собрать сервер
4. wwwroot > Образ: добавить страницу
> Наружу смотрит один адрес, и CORS больше не нужен.
```

```bug fs-q-152
Выпустили обновление, а у людей белый экран до очистки кэша. Какая строка виновата?
---
location ~ \.(js|css)$ { add_header Cache-Control "max-age=31536000, immutable"; }
location = /index.html { add_header Cache-Control "max-age=31536000"; } <-
> Старая `index.html` зовёт файлы, которых уже нет. Файлам с хешем в имени год можно, а `index.html` всегда `no-cache`.
```

```compare react
npm create vite@latest web -- --template react-ts
> Готовая страница ляжет в `dist`.
=== angular
ng build
> Файлы будут в `dist/<имя>/browser`, путь в Dockerfile поменяй.
=== vue
npm create vue@latest web
> Тоже Vite, поэтому и папка `dist`.
```

```work
Вместе или порознь
Один образ проще: одна версия страницы и сервера, один откат. Порознь удобно, когда страницу раздаёт CDN, а выпускают её пять раз в день. Тогда помни про старые вкладки: человек сидит на вчерашней странице, а сервер уже сегодняшний. Поэтому поле из API сначала перестают читать и лишь потом удаляют.
```

## Что запомнить

- Собранная страница это обычные файлы, их отдаёт сервер.
- Незнакомый адрес получает `index.html`, а незнакомый `/api` получает 404.
- `index.html` не кэшируют, файлы с хешем кэшируют на год.
