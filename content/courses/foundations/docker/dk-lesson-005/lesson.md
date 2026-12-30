# Dockerfile: рецепт своего образа

Чужие образы запускать умеем. Свой описывают в файле **`Dockerfile`**: с чего начать, что положить, что выполнить и чем запустить.

## Архив Горизонта

Рен собирал роботов-бариста по памяти. У первого получилось две руки, у второго три, третий боялся молока. Мира попросила рецепт на бумаге. Оказалось, шаг «и ещё вот это прикрутить» Рен каждый раз понимал по-новому.

## Шесть строк

```text
FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
CMD ["node", "server.js"]
```

- **`FROM`**: с какого готового образа начать.
- **`WORKDIR`**: рабочая папка, Docker создаст её сам.
- **`COPY`**: откуда на компьютере, куда в образе.
- **`RUN`**: выполнить команду **во время сборки** и сохранить результат.
- **`CMD`**: что запустить, когда контейнер стартует.

```pairs dk-q-051
Когда это выполняется?
RUN npm ci = один раз, при сборке образа
CMD node server.js = каждый раз, при запуске контейнера
docker build = читает Dockerfile и делает образ
> `RUN` готовит кухню, `CMD` открывает кафе.
```

## Собрать и запустить

```terminal docker
setup {"files": {"/home/trainee/station/Dockerfile": "FROM node:24-alpine\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci\nCOPY . .\nCMD [\"node\", \"server.js\"]\n", "/home/trainee/station/package.json": "{\"dependencies\": {\"express\": \"^5.2.0\"}}\n", "/home/trainee/station/package-lock.json": "{\"lockfileVersion\": 3}\n", "/home/trainee/station/server.js": "app.listen(3000)\n"}}
setup {"docker": {"programs": [{"command": "node server.js", "port": 3000, "log": "Кафе открыто", "pages": [{"path": "/", "status": 200, "body": "Мятный чай, 80"}]}]}}
---
$ docker build -t cafe .
> `-t` даёт образу имя. Точка в конце это папка, из которой `COPY` берёт файлы.
$ docker images
> Рядом с чужими образами появился свой.
$ docker run -d --name cafe -p 8080:3000 cafe
> Запускаем как любой другой.
$ curl http://localhost:8080
> Кафе отвечает.
$ docker exec cafe ls
> Команды внутри начинаются с папки из `WORKDIR`.
```

Точка в конце называется **контекст сборки**. Dockerfile видит только то, что внутри этой папки. `COPY ../settings.json` не сработает: выше контекста не подняться.

```terminal docker
setup {"files": {"/home/trainee/station/Dockerfile": "FROM node:24-alpine\nCOPY menu.json /app/menu.json\nCMD [\"node\", \"server.js\"]\n"}}
---
$! docker build -t cafe .
> Самая частая ошибка: файла нет в контексте. Проверь имя и папку, из которой собираешь.
```

```quiz dk-q-052
Ты поправил `server.js` на компьютере. Контейнер из старого образа работает. Что он покажет?
- [x] Старую версию: файл скопировали в образ при сборке
- [ ] Новую сразу
- [ ] Новую после `docker restart`
> Нужна новая сборка и новый контейнер. Для разработки есть способ удобнее, он в уроке про папки.
```

## У других языков то же самое

Меняются только база и команды.

```compare express
FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
CMD ["node", "server.js"]
=== aspnet
FROM mcr.microsoft.com/dotnet/sdk:10.0
WORKDIR /app
COPY . .
RUN dotnet publish -c Release -o /out
CMD ["dotnet", "/out/Cafe.dll"]
> `sdk` нужен для сборки, для запуска хватит `aspnet`. Как взять от одного сборку, а от другого лёгкость, будет в уроке про этапы.
=== fastapi
FROM python:3.14-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD ["fastapi", "run", "main.py", "--port", "8000"]
> `fastapi dev` только для разработки. `fastapi run` сам слушает `0.0.0.0`.
=== django
FROM python:3.14-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD ["gunicorn", "cafe.wsgi", "--bind", "0.0.0.0:8000"]
> `runserver` только для разработки. И слушать нужно `0.0.0.0`, иначе снаружи не достучаться.
=== spring
FROM eclipse-temurin:25-jre
WORKDIR /app
COPY build/libs/cafe.jar app.jar
CMD ["java", "-jar", "app.jar"]
> Java сама видит лимит памяти контейнера. Раньше приходилось подсказывать ключами.
```

```work
Dockerfile лежит рядом с кодом
Его хранят в том же репозитории и правят тем же запросом на слияние, что и код. Понадобилась новая библиотека, в том же изменении она появилась в Dockerfile. Образы собирает сервер, а не человек со своего ноутбука: так в них не попадёт случайный файл, а у каждого образа есть коммит, из которого он вышел.
```

## Что запомнить

- `RUN` работает при сборке, `CMD` при запуске.
- `docker build -t имя .`, точка это контекст.
- Поправил код, собери образ заново.
