# Compose каждый день: правки, тесты, поломки

Проект поднят. Дальше обычный день: поправил код, проверил, прогнал тесты, что-то упало. На всё есть по команде.

## Архив Горизонта

Сэм поправил код и час смотрел на старую страницу. Обновлял, ругался, перезагружал станцию. Потом заметил, что смотрит на образ, собранный вчера. Станцию, впрочем, перезагрузили не зря: кофеварка снова заработала.

## Поправил код, собери образ

`up -d` не собирает образ заново, если он уже есть. Нужен **`--build`**.

```terminal docker
setup {"files": {"/home/trainee/station/Dockerfile": "FROM node:24-alpine\nWORKDIR /app\nCOPY . .\nCMD [\"node\", \"server.js\"]\n", "/home/trainee/station/server.js": "listen(3000)\n", "/home/trainee/station/page.html": "Суп дня: старый\n", "/home/trainee/station/compose.yaml": "services:\n  cafe:\n    build: .\n    ports:\n      - \"8080:3000\"\n"}}
setup {"docker": {"programs": [{"command": "node server.js", "port": 3000, "log": "Кафе открыто", "pages": [{"path": "/", "status": 200, "body": "@/app/page.html"}]}]}}
docker compose up -d
---
$ echo "Суп дня: новый" > page.html
> Правка.
$ docker compose up -d
> `Running`: Compose не заметил изменений, файл настроек ведь прежний.
$ curl http://localhost:8080
> Старая страница.
$ docker compose up -d --build
> Образ собран, контейнер пересоздан.
$ curl http://localhost:8080
> Вот теперь новая.
```

```quiz dk-q-161
Ты поменял переменную в `compose.yaml`, код не трогал. Чего хватит?
- [x] `docker compose up -d`
- [ ] `docker compose restart`
- [ ] Нужна сборка с `--build`
> `restart` перезапускает контейнер со **старыми** настройками. `up` сравнивает файл и пересоздаёт.
```

Чтобы не собирать после каждой правки, папку монтируют, как в уроке про папки, или просят Compose следить за файлами: `docker compose watch`.

## Разовая команда

**`run --rm`** поднимает отдельный контейнер на одну команду: тесты, обновление таблиц, консоль.

```terminal docker
setup {"files": {"/home/trainee/station/Dockerfile": "FROM node:24-alpine\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci\nCOPY . .\nCMD [\"node\", \"server.js\"]\n", "/home/trainee/station/package.json": "{\"scripts\": {\"test\": \"node --test\"}, \"dependencies\": {\"express\": \"^5.2.0\"}}\n", "/home/trainee/station/package-lock.json": "{\"lockfileVersion\": 3}\n", "/home/trainee/station/server.js": "listen(3000)\n", "/home/trainee/station/compose.yaml": "services:\n  cafe:\n    build: .\n"}}
---
$ docker compose run --rm cafe npm test
> Тесты прошли в том же образе, который поедет на сервер.
$ docker compose ps -a
> Следов нет.
```

## Что-то упало

```order dk-q-162
Кафе не отвечает. В каком порядке искать?
1. docker compose ps -a
2. docker compose logs --tail 20 cafe
3. docker compose exec cafe env
4. docker compose config
> Сначала кто жив, потом что он сказал, потом что он видит внутри. `config` покажет файл после подстановки переменных.
```

```terminal docker
setup {"files": {"/home/trainee/station/Dockerfile": "FROM node:24-alpine\nWORKDIR /app\nCOPY server.js .\nCMD [\"node\", \"server.js\"]\n", "/home/trainee/station/server.js": "listen(3000)\n", "/home/trainee/station/.env": "TOKN=mint\n", "/home/trainee/station/compose.yaml": "services:\n  cafe:\n    build: .\n    environment:\n      TOKEN: ${TOKEN}\n"}}
setup {"docker": {"programs": [{"command": "node server.js", "port": 3000, "env": ["TOKEN"], "log": "Кафе открыто"}]}}
docker compose up -d
---
$ docker compose ps -a
> `Exited (1)`.
$ docker compose logs --tail 5 cafe
> Переменной нет. Хотя в файле она вроде бы есть.
$ docker compose config
> `TOKEN` пустая: подставить было нечего.
$ cat .env
> Опечатка: `TOKN`. Для важных переменных пишут `${TOKEN:?нужен TOKEN}`, тогда Compose сразу остановится с этими словами.
```

```work
Тесты с настоящей базой
Раньше в тестах базу подменяли упрощённой, и ошибки вылезали уже на сервере. Теперь тест сам поднимает настоящий PostgreSQL в контейнере, проверяет запросы и выбрасывает его: это библиотека Testcontainers, она есть для .NET, Java, Python и JavaScript. Тот же `compose.yaml` поднимает и сервер сборки. Поэтому «на моей базе проходит» и «на сборке проходит» снова одно и то же.
```

## Что запомнить

- Поправил код: `up -d --build`. Поправил настройки: `up -d`.
- `run --rm` для тестов и разовых команд.
- Поломку ищут по порядку: `ps -a`, `logs`, `exec`, `config`.
