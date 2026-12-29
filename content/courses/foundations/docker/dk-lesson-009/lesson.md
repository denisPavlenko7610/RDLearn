# Безопасный образ: свой пользователь и проверка здоровья

Программа в контейнере по умолчанию работает от имени **root**, главного администратора. Если её взломают, у взломщика окажутся все ключи. Это исправляют двумя строками.

## Архив Горизонта

Робот-уборщик получил на складе ключ от всего. Просто потому, что так было проще. Через неделю он убрал лишнее: реактор. Теперь у робота ключ от швабры.

## USER

```terminal docker
setup {"files": {"/home/trainee/station/Root": "FROM node:24-alpine\nWORKDIR /app\nCOPY server.js .\nCMD [\"node\", \"server.js\"]\n", "/home/trainee/station/Dockerfile": "FROM node:24-alpine\nWORKDIR /app\nCOPY server.js .\nUSER node\nCMD [\"node\", \"server.js\"]\n", "/home/trainee/station/server.js": "app.listen(3000)\n"}}
docker build -t root -f Root .
docker build -t safe .
---
$ docker run --rm root whoami
> Без `USER` программа работает от `root`.
$ docker run --rm safe whoami
> В образе `node` уже есть обычный пользователь `node`. Его достаточно назвать.
$! docker run --rm safe rm server.js
> Файлы принадлежат `root`, испортить их программа не может.
$! docker run --rm safe npm install -g cowsay
> Поставить что-нибудь в систему тоже нельзя. Взломщику здесь скучно.
```

Поэтому `USER` ставят **после** установки: ставить библиотеки ещё должен `root`. В образах .NET готовый пользователь называется `app`. Где его нет, пользователя создают: `RUN adduser -D cook`.

```bug
Сборка падает на `npm ci`: нет прав. Какая строка стоит не на месте?
---
FROM node:24-alpine
WORKDIR /app
USER node <-
COPY package*.json ./
RUN npm ci
COPY . .
CMD ["node", "server.js"]
> Папку `/app` создал `root`, а `npm ci` запускает уже `node`. Опусти `USER` под `COPY . .`.
```

Если программе нужно писать в папку, эту папку отдают пользователю: `COPY --chown=node:node . .` или `RUN chown node /app/data`.

## Жив или только притворяется

Процесс может работать и при этом не отвечать. **`HEALTHCHECK`** это команда, которую Docker повторяет внутри. Код 0, значит здоров.

```terminal docker
setup {"files": {"/home/trainee/station/Dockerfile": "FROM node:24-alpine\nWORKDIR /app\nCOPY server.js .\nUSER node\nHEALTHCHECK --interval=10s CMD wget -qO- http://localhost:3000/health || exit 1\nCMD [\"node\", \"server.js\"]\n", "/home/trainee/station/server.js": "app.listen(3000)\n"}}
setup {"docker": {"programs": [{"command": "node server.js", "port": 3000, "log": "Кафе открыто", "pages": [{"path": "/health", "status": 200, "body": "ok"}]}]}}
docker build -t cafe .
---
$ docker run -d --name cafe -p 8080:3000 cafe
> Запускаем как обычно.
$ docker ps
> В статусе появилось `(healthy)`: проверка внутри прошла.
$ docker inspect -f "{{.State.Health.Status}}" cafe
> То же слово можно достать для скрипта.
```

```quiz dk-q-092
Что Docker сделает с контейнером, который стал `unhealthy`?
- [x] Сам ничего: только покажет статус
- [ ] Сразу перезапустит
- [ ] Удалит
> `--restart` смотрит на падение, а не на здоровье. Зато статус учитывают Compose и инструменты покрупнее. В Kubernetes для этого свои проверки.
```

```work
Образ проверяют, как код
Каждый день находят дыры в системных библиотеках, и вчерашний безопасный образ сегодня уже нет. Поэтому сервер сборки прогоняет образ через сканер: `docker scout cves` или Trivy. А раз в неделю образ собирают заново на свежей базе, даже если код не меняли. Две привычки, `USER` и свежая база, закрывают большую часть того, что находят проверяющие.
```

## Что запомнить

- `USER` не root, и ставить его после установки библиотек.
- `HEALTHCHECK` отвечает на вопрос «отвечает ли», а не «запущен ли».
- Образ пересобирают на свежей базе, даже когда код не менялся.
