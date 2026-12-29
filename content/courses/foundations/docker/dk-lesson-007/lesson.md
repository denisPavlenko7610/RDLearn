# Лёгкий образ: этапы и .dockerignore

Чтобы построить программу, нужны компилятор, тесты и сотни библиотек. Чтобы её запустить, нужна малая часть. Остальное не должно ехать на сервер.

## Архив Горизонта

Профессор Аравинд отправил на станцию суп. Вместе с кастрюлей, плитой и поваром. Повар не возражал, но занял весь шлюз. С тех пор профессор отправляет суп в термосе, а повара спрашивает.

## Что не копировать

Файл **`.dockerignore`** работает как `.gitignore`: что в нём записано, в контекст сборки не попадёт.

```terminal docker
setup {"files": {"/home/trainee/station/Dockerfile": "FROM node:24-alpine\nWORKDIR /app\nCOPY . .\nCMD [\"node\", \"server.js\"]\n", "/home/trainee/station/server.js": "app.listen(3000)\n", "/home/trainee/station/.env": "DB_PASSWORD=mint\n", "/home/trainee/station/node_modules/express/index.js": "express\n"}}
---
$ docker build -t cafe .
> Собираем без `.dockerignore`.
$ docker run --rm cafe cat .env
> Пароль уехал в образ. Каждый, кто скачает образ, его прочитает.
$ echo ".env" > .dockerignore
> Запрещаем.
$ echo "node_modules" >> .dockerignore
> Библиотеки с компьютера тоже не нужны: внутри их поставит `npm ci`, под свою систему.
$ docker build -t cafe .
> Новая сборка.
$! docker run --rm cafe cat .env
> Файла больше нет.
```

Обычный набор: `node_modules`, `bin`, `obj`, `.git`, `.env`, `*.log`.

## Два этапа

**Многоэтапная сборка**, multi-stage: в одном Dockerfile несколько `FROM`. Образом становится последний, а из прошлых берут только нужные файлы через `COPY --from`.

```walk
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY *.csproj ./
RUN dotnet restore
COPY . .
RUN dotnet publish -c Release -o /out
---
Первый этап назвали `build`. В нём есть компилятор, весь код и сотни мегабайт инструментов.
> 1-6
Сначала файл проекта и библиотеки, чтобы работал кэш.
> 3-4
Готовая программа лежит в `/out`. Больше отсюда ничего не нужно.
> 6
```

```terminal docker
setup {"files": {"/home/trainee/station/Dockerfile": "FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build\nWORKDIR /src\nCOPY *.csproj ./\nRUN dotnet restore\nCOPY . .\nRUN dotnet publish -c Release -o /out\n\nFROM mcr.microsoft.com/dotnet/aspnet:10.0-alpine\nWORKDIR /app\nCOPY --from=build /out .\nENTRYPOINT [\"dotnet\", \"Cafe.dll\"]\n", "/home/trainee/station/Cafe.csproj": "<Project Sdk=\"Microsoft.NET.Sdk.Web\" />\n", "/home/trainee/station/Program.cs": "app.Run();\n"}}
setup {"docker": {"programs": [{"command": "dotnet Cafe.dll", "port": 8080, "log": "Now listening on: http://[::]:8080"}]}}
---
$ docker build -t cafe .
> Оба этапа видны в журнале: `build` и второй.
$ docker images
> Вес второго этапа, а не первого.
$ docker run --rm --entrypoint ls cafe
> `--entrypoint` на один раз меняет главную команду. Внутри только готовая программа: ни кода, ни компилятора.
$ docker build -t cafe:dev --target build .
> `--target` останавливается на нужном этапе. Удобно запускать в нём тесты.
$ docker images
> Разница между «собрать» и «запустить» видна сразу.
```

```fill dk-q-071
Из первого этапа `build` нужно взять папку `/out`.
---
COPY [[--from=build|--target=build]] /out .
> `--from` это откуда копировать: этап или даже чужой образ. `--target` это ключ команды `docker build`.
```

```quiz dk-q-072
Чем маленький образ лучше, кроме места на диске?
- [x] Быстрее приезжает на сервер, и в нём меньше программ с уязвимостями
- [ ] Программа внутри работает быстрее
- [ ] Ему не нужна память
> Чего в образе нет, то не взломают. А скорость самой программы от размера образа не зависит.
```

```work
alpine, slim или distroless
`alpine` самый лёгкий, но у него своя системная библиотека, musl: некоторые готовые пакеты Python и часть старых библиотек с ней не дружат. `slim` это обычный Debian без лишнего, с ним сюрпризов меньше. `distroless` и «chiseled» от .NET идут дальше: в них нет даже оболочки, зайти внутрь нечем. Обычный путь команды: начать со `slim`, а облегчать, когда образ стал мешать.
```

## Что запомнить

- `.dockerignore` не пускает в образ пароли и мусор.
- Собирай в одном этапе, запускай в другом: `COPY --from`.
- Меньше внутри, меньше того, что можно взломать.
