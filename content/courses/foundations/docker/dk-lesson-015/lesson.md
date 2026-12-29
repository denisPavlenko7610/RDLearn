# Своя программа и настоящая база

Готовые образы подняли. Теперь добавим свою программу, настоящий PostgreSQL и пароль, который не попадёт в репозиторий.

## Архив Горизонта

Рен запустил кафе и базу одновременно. Кафе спросило базу, та ещё зевала. Кафе решило, что базы не существует, и закрылось навсегда. База проснулась и полдня ждала вопросов.

## Собрать своё

**`build`** вместо `image`: Compose соберёт образ из Dockerfile в этой папке. Переменные кладут в `environment`.

```text
services:
  cafe:
    build: .
    ports:
      - "8080:3000"
    environment:
      DB_HOST: db
      DB_PASSWORD: ${DB_PASSWORD}
  db:
    image: postgres:18
    environment:
      POSTGRES_PASSWORD: ${DB_PASSWORD}
```

`${DB_PASSWORD}` Compose берёт из файла **`.env`** рядом. Файл `.env` вписывают в `.gitignore`, а в репозиторий кладут `.env.example` без настоящих значений.

```quiz dk-q-151
Почему адрес базы `db`, а не `localhost`?
- [x] Compose создал общую сеть, и имя сервиса стало адресом
- [ ] Так называется база внутри PostgreSQL
- [ ] `localhost` занят
> Сервис переименуют в `database`, и адрес станет `database`.
```

## Дождаться базы

`depends_on` со списком имён задаёт только порядок: база **запущена**, но ещё не готова. Нужно условие **`service_healthy`** и проверка.

```terminal docker
setup {"files": {"/home/trainee/station/Dockerfile": "FROM node:24-alpine\nWORKDIR /app\nCOPY server.js .\nUSER node\nCMD [\"node\", \"server.js\"]\n", "/home/trainee/station/server.js": "connect(process.env.DB_HOST)\n", "/home/trainee/station/.env": "DB_PASSWORD=mint\n", "/home/trainee/station/compose.yaml": "services:\n  cafe:\n    build: .\n    ports:\n      - \"8080:3000\"\n    environment:\n      DB_HOST: db\n      DB_PASSWORD: ${DB_PASSWORD}\n    depends_on:\n      - db\n  db:\n    image: postgres:18\n    environment:\n      POSTGRES_PASSWORD: ${DB_PASSWORD}\n", "/home/trainee/station/right.yaml": "services:\n  cafe:\n    build: .\n    ports:\n      - \"8080:3000\"\n    environment:\n      DB_HOST: db\n      DB_PASSWORD: ${DB_PASSWORD}\n    depends_on:\n      db:\n        condition: service_healthy\n  db:\n    image: postgres:18\n    environment:\n      POSTGRES_PASSWORD: ${DB_PASSWORD}\n    healthcheck:\n      test: [\"CMD-SHELL\", \"pg_isready -U postgres\"]\n      interval: 5s\n    volumes:\n      - db-data:/var/lib/postgresql\n\nvolumes:\n  db-data:\n"}}
setup {"docker": {"programs": [{"command": "node server.js", "port": 3000, "env": ["DB_PASSWORD"], "connects": "$DB_HOST:5432", "log": "Кафе открыто", "pages": [{"path": "/", "status": 200, "body": "Заказов: 0"}]}]}}
---
$ docker compose up -d
> Оба запущены по порядку: сначала база, потом кафе.
$ docker compose ps -a
> Но кафе упало.
$ docker compose logs cafe
> База ещё просыпалась, `starting up`.
$ docker compose down
> Убираем и берём файл с условием.
$ cat right.yaml
> `healthcheck` спрашивает базу, готова ли она. `condition: service_healthy` велит кафе ждать ответа.
$ docker compose -f right.yaml up -d
> `-f` выбирает другой файл.
$ docker compose -f right.yaml ps
> База `healthy`, кафе работает.
$ curl http://localhost:8080
> Готово.
```

```pairs dk-q-152
Чего ждёт `depends_on`?
просто имя сервиса = контейнер запущен, а готов ли он, неизвестно
service_healthy = проверка здоровья прошла
service_completed_successfully = сервис закончил работу без ошибки
> Последнее нужно, когда перед запуском программы отдельный сервис обновляет таблицы.
```

## Данные на месте

```terminal docker
setup {"files": {"/home/trainee/station/compose.yaml": "services:\n  db:\n    image: postgres:18\n    environment:\n      POSTGRES_PASSWORD: mint\n    volumes:\n      - db-data:/var/lib/postgresql\n\nvolumes:\n  db-data:\n"}}
docker compose up -d
---
$ docker compose exec db psql -U postgres -c "CREATE TABLE menu (dish text, price int)"
> `psql` есть внутри образа базы, на компьютер его ставить не нужно.
$ docker compose exec db psql -U postgres -c "INSERT INTO menu VALUES ('суп', 90), ('пирог', 70)"
> Добавили две строки.
$ docker compose down
> Убираем всё, кроме тома.
$ docker compose up -d
> И поднимаем снова.
$ docker compose exec db psql -U postgres -c "SELECT * FROM menu"
> Меню пережило контейнер.
```

```work
Программа должна уметь ждать сама
`service_healthy` помогает только при запуске. А база может перезагрузиться и ночью, посреди работы. Поэтому в самой программе подключение повторяют: через секунду, через две, через четыре. В .NET это включает `EnableRetryOnFailure`, в других языках есть похожие настройки. Программу проверяют просто: `docker compose restart db`. Если она упала и не встала, повторов не хватает.
```

## Что запомнить

- `build: .` собирает свой образ, `${ИМЯ}` берётся из `.env`.
- «Запущен» и «готов» это разное: `healthcheck` и `service_healthy`.
- `docker compose exec db psql` пускает в базу без установки.
