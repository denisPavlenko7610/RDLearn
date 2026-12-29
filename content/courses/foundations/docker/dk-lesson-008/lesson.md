# Настройки снаружи: ENV, ARG и команда

Образ один, а мест, где он работает, несколько: твой компьютер, проверка, боевой сервер. Адрес базы и пароль у каждого свои. Значит, в образ их не кладут, а передают при запуске.

## Архив Горизонта

Для каждой станции Иона собирала отдельную коробку: в одной написано «Доброе утро», в другой «Добрый вечер». К весне коробок стало сорок, и все отличались одной фразой. Сорок первая здоровалась «Доброе».

## Переменные окружения

`ENV` в Dockerfile задаёт значение по умолчанию, `-e` при запуске его заменяет.

```terminal docker
setup {"files": {"/home/trainee/station/Dockerfile": "FROM node:24-alpine\nWORKDIR /app\nCOPY hello.js .\nENV GREETING=\"Доброе утро\" STATION=Земля\nCMD [\"node\", \"hello.js\"]\n", "/home/trainee/station/hello.js": "console.log(process.env.GREETING)\n", "/home/trainee/station/evening.env": "GREETING=Добрый вечер\nSTATION=Орбита\n"}}
setup {"docker": {"programs": [{"command": "node hello.js", "port": 3000, "log": "$GREETING, станция $STATION"}]}}
docker build -t hello .
---
$ docker run -d --name morning hello
> Запускаем как есть.
$ docker logs morning
> Без ключей работают значения из образа.
$ docker run -d --name mars -e STATION=Марс hello
> Теперь скажем, где мы.
$ docker logs mars
> `-e` заменил одно значение, второе осталось.
$ docker run -d --name evening --env-file evening.env hello
> А здесь обе настройки берутся из файла.
$ docker logs evening
> Когда настроек много, их держат в файле. В репозиторий такой файл не кладут.
```

```pairs dk-q-081
Когда действует?
ENV = и при сборке, и в каждом контейнере
ARG = только во время сборки
-e = в одном контейнере, при запуске
> `ARG` передают ключом `--build-arg`. Так выбирают, например, версию базового образа.
```

```terminal docker
setup {"files": {"/home/trainee/station/Dockerfile": "ARG NODE=24\nFROM node:$NODE-alpine\nARG BUILD=local\nRUN echo $BUILD > /build.txt\nCMD [\"cat\", \"/build.txt\"]\n"}}
---
$ docker build -t info --build-arg BUILD=42 .
> Значение нужно только во время сборки.
$ docker run --rm info
> Оно записано в файл.
$ docker run --rm info env
> А переменной `BUILD` в контейнере нет.
```

Пароль нельзя передавать ни через `ENV`, ни через `ARG`: оба видны в `docker history`.

## CMD и ENTRYPOINT

`CMD` легко заменить: всё, что стоит после имени образа, встаёт на его место. **`ENTRYPOINT`** остаётся всегда, а слова после имени становятся его аргументами.

```terminal docker
setup {"files": {"/home/trainee/station/Cmd": "FROM alpine\nCMD [\"echo\", \"доброе утро\"]\n", "/home/trainee/station/Entry": "FROM alpine\nENTRYPOINT [\"echo\", \"станция:\"]\nCMD [\"Земля\"]\n"}}
docker build -t cmd -f Cmd .
docker build -t entry -f Entry .
---
$ docker run --rm cmd
> Без слов работает `CMD`.
$ docker run --rm cmd whoami
> Слова заменили команду целиком.
$ docker run --rm entry
> `ENTRYPOINT` плюс `CMD` как аргумент по умолчанию.
$ docker run --rm entry Марс
> Заменился только аргумент. Так делают образы, которые ведут себя как программа.
```

```quiz dk-q-082
Почему пишут `CMD ["node", "server.js"]`, а не `CMD node server.js`?
- [ ] Так быстрее
- [x] Программа запускается сама, без оболочки, и слышит сигнал остановки
- [ ] Второй вариант не работает
> Без скобок главной программой станет `sh`. Она не передаст сигнал дальше, и `docker stop` будет ждать десять секунд, а потом убьёт.
```

```work
Один образ на весь путь
Образ, который проверили, должен оказаться на боевом сервере байт в байт. Поэтому его не собирают заново для каждого места, а меняют только переменные. Собрал отдельно для сервера, значит, проверял не то, что запустил. Пароли на серверах приходят из хранилища секретов, и программа читает их из файла: в `docker inspect` файл не виден, а переменная видна.
```

## Что запомнить

- Образ один, настройки приходят через `-e` или `--env-file`.
- `ARG` только для сборки, `ENV` остаётся в контейнере, пароли ни туда, ни туда.
- `CMD` заменяют, `ENTRYPOINT` дополняют. Пиши обе со скобками.
