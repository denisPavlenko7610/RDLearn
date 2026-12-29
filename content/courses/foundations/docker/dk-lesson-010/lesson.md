# Метки и реестр: отдать образ другим

Образ собран, но лежит на твоём компьютере. Чтобы его запустил сервер, образ отправляют в реестр. А чтобы не перепутать вчерашний с сегодняшним, ему дают метку.

## Архив Горизонта

Мира подписала коробку «последняя». На следующий день появилась «последняя новая». Потом «последняя новая точно». На станции до сих пор спорят, из какой пили чай в среду.

## Полное имя

```text
registry.example/mira/cafe:1.2
└── реестр ────┘ └ кто ┘└ что ┘└ метка
```

Без реестра подразумевается Docker Hub, без метки подразумевается **`latest`**. Это обычная метка, а не «самая новая»: на что её поставили, на то она и указывает.

```terminal docker
setup {"files": {"/home/trainee/station/Dockerfile": "FROM nginx:1.29-alpine\nCOPY index.html /usr/share/nginx/html/\n", "/home/trainee/station/index.html": "<h1>Кафе, версия 1.2</h1>\n"}}
setup {"docker": {"accounts": ["docker.io"]}}
docker build -t cafe .
---
$ docker tag cafe mira/cafe:1.2
> `tag` не копирует, а даёт второе имя тому же образу.
$ docker tag cafe mira/cafe:latest
> И третье имя, для тех, кто не пишет версию.
$ docker images
> Номер ID один на всех: это один образ под тремя именами.
$ docker push mira/cafe:1.2
> Уезжают только слои, которых в реестре ещё нет.
$ docker push mira/cafe:latest
> Второй раз отправлять почти нечего.
```

```quiz dk-q-101
Ты выпустил `mira/cafe:1.3` и не тронул `latest`. Что получит `docker pull mira/cafe`?
- [ ] 1.3, она новее
- [x] То, на что `latest` поставили раньше
- [ ] Ошибку
> `latest` не двигается сама. Поэтому на сервере пишут точную версию, а не `latest`.
```

## На другом компьютере

```terminal docker
setup {"files": {"/home/trainee/station/Dockerfile": "FROM nginx:1.29-alpine\nCOPY index.html /usr/share/nginx/html/\n", "/home/trainee/station/index.html": "<h1>Кафе, версия 1.2</h1>\n"}}
setup {"docker": {"accounts": ["docker.io"]}}
docker build -t mira/cafe:1.2 .
docker push mira/cafe:1.2
docker rmi mira/cafe:1.2
---
$ docker images
> Представим, что это сервер: образа здесь нет.
$ docker run -d --name cafe -p 80:80 mira/cafe:1.2
> Docker скачал его сам. Ни кода, ни Dockerfile серверу не нужно.
$ curl http://localhost
> Работает ровно то, что собрали и проверили.
```

```order dk-q-102
Выпусти версию 1.3 и поставь её на сервер.
1. docker build -t mira/cafe:1.3 .
2. docker push mira/cafe:1.3
3. ssh server
4. docker rm -f cafe
5. docker run -d --name cafe -p 80:80 mira/cafe:1.3
> Если 1.3 сломалась, возвращают 1.2: тот же `docker run` с другой меткой. Откат за секунды.
```

```work
Метка из коммита
Номер версии придумывают люди, а метку для сервера ставит машина: короткий номер коммита, `cafe:9f3c2ab`. По ней сразу видно, какой код работает, и две сборки не перепутать. Своим образам нужен закрытый реестр: GitHub Container Registry, Azure, AWS или свой. А базовые образы закрепляют: `node:24-alpine` через месяц станет другим. Самое строгое закрепление это отпечаток, `node@sha256:...`.
```

## Что запомнить

- Имя образа: реестр, владелец, название, метка.
- `latest` это просто метка, на сервере пиши точную версию.
- `build`, `push`, на другом конце `run`: код серверу не нужен.
