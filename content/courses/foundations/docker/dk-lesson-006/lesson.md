# Слои и быстрая сборка

Каждая строка Dockerfile оставляет **слой**, layer. Docker помнит готовые слои и повторяет только то, что изменилось. От порядка строк зависит, ждать две секунды или две минуты.

## Архив Горизонта

Рен менял надпись на роботе и каждый раз собирал его с первого винта. «Так положено», объяснял он. Мира спросила, кем положено. Рен подумал и признался: им самим, в прошлый вторник.

## Кэш идёт сверху вниз

Правило простое: слой берут готовым, пока не изменились сама строка и файлы, которые она копирует. Первый изменившийся слой портит **все следующие**.

```terminal docker
setup {"files": {"/home/trainee/station/Dockerfile": "FROM node:24-alpine\nWORKDIR /app\nCOPY . .\nRUN npm ci\nCMD [\"node\", \"server.js\"]\n", "/home/trainee/station/package.json": "{\"dependencies\": {\"express\": \"^5.2.0\", \"zod\": \"^4.0.0\"}}\n", "/home/trainee/station/package-lock.json": "{\"lockfileVersion\": 3}\n", "/home/trainee/station/server.js": "app.listen(3000)\n"}}
---
$ docker build -t cafe .
> Первый раз выполняется всё.
$ docker build -t cafe .
> Ничего не поменялось: каждый шаг `CACHED`.
$ echo "// новая вывеска" >> server.js
> Меняем одну строчку кода.
$ docker build -t cafe .
> `COPY . .` изменился, а за ним пропал и кэш `npm ci`. Библиотеки те же, но ставятся заново.
```

## Редкое выше, частое ниже

Библиотеки меняются раз в неделю, код каждые пять минут. Значит, сначала копируем список библиотек и ставим их, а код кладём последним.

```terminal docker
setup {"files": {"/home/trainee/station/Dockerfile": "FROM node:24-alpine\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci\nCOPY . .\nCMD [\"node\", \"server.js\"]\n", "/home/trainee/station/package.json": "{\"dependencies\": {\"express\": \"^5.2.0\", \"zod\": \"^4.0.0\"}}\n", "/home/trainee/station/package-lock.json": "{\"lockfileVersion\": 3}\n", "/home/trainee/station/server.js": "app.listen(3000)\n"}}
docker build -t cafe .
---
$ echo "// новая вывеска" >> server.js
> Та же правка.
$ docker build -t cafe .
> `npm ci` взят готовым. Заново выполнился один `COPY . .`.
$ docker history cafe
> `history` показывает слои и вес каждого. Больше всего занимают база и библиотеки.
```

```order dk-q-061
Расставь строки так, чтобы правка кода не ставила библиотеки заново.
1. FROM python:3.14-slim
2. WORKDIR /app
3. COPY requirements.txt .
4. RUN pip install --no-cache-dir -r requirements.txt
5. COPY . .
6. CMD ["python", "weather.py"]
> Сначала список библиотек, потом установка, код в самом конце.
```

## Удалённый файл всё ещё весит

Слой не меняется никогда. Удалил файл в следующей строке, но в прошлом слое он остался.

```terminal docker
setup {"files": {"/home/trainee/station/Dockerfile": "FROM python:3.14-slim\nRUN apt-get update && apt-get install -y build-essential\nRUN apt-get purge -y --auto-remove build-essential\n", "/home/trainee/station/Thin": "FROM python:3.14-slim\nRUN apt-get update && apt-get install -y curl && rm -rf /var/lib/apt/lists/*\n"}}
---
$ docker build -t heavy .
> Поставили инструменты и в следующей строке удалили.
$ docker history heavy
> Слой с инструментами на месте, удаление ничего не освободило.
$ docker build -t thin -f Thin .
> `-f` выбирает другой файл. Здесь установка и уборка стоят в одной строке через `&&`.
$ docker images
> Сравни размеры.
```

```quiz dk-q-062
В Dockerfile есть `COPY key.pem .`, а ниже `RUN rm key.pem`. Можно ли достать ключ из образа?
- [ ] Нет, файл удалён
- [x] Да, он лежит в слое, который создал `COPY`
- [ ] Только если знать пароль
> Секрет, который однажды попал в слой, остаётся там навсегда. Такой ключ меняют, а образ собирают заново.
```

```work
Кэш на сервере сборки
На ноутбуке кэш копится сам, а сервер сборки каждый раз начинает с чистого листа. Поэтому кэш слоёв там хранят отдельно: `docker buildx build --cache-from ... --cache-to ...`. В проекте с тяжёлыми библиотеками это разница между двумя и двенадцатью минутами на каждый коммит. А для секретов при сборке есть `RUN --mount=type=secret`: файл виден одной команде и в слой не попадает.
```

## Что запомнить

- Изменившийся слой портит кэш всех следующих.
- Сначала список библиотек и установка, потом код.
- Удалять нужно в той же строке `RUN`, что и ставить.
