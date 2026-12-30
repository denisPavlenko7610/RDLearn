# Транспорт и права

Выберем, как передавать сообщения, и не дадим серверу выйти за свою папку.

## Архив Горизонта

Сервер файлов получил путь `docs/../../keys.txt` и честно его открыл.

## Два транспорта

```python run
import json

line = json.dumps({"jsonrpc": "2.0", "id": 1, "method": "tools/list"})
message = json.loads(line)
print("\n" in line, message["method"])
```

```text output
False tools/list
```

stdio: сервер запускается как дочерний процесс, сообщения идут строками JSON через стандартный ввод и вывод, а журнал пишут в stderr, чтобы не портить поток. Streamable HTTP: сервер отдельный, клиент шлёт POST на один адрес и получает JSON или поток событий. Для сети нужны авторизация и проверка заголовка `Origin`.

```quiz ai-q-238
Куда stdio-сервер пишет отладочный журнал?
- [x] В stderr
- [ ] В stdout вместе с ответами
- [ ] Никуда, журнал запрещён
> Лишняя строка в stdout ломает разбор сообщений.
```

## Песочница путей

```python run
import posixpath

ROOT = "/srv/docs"

def resolve(name):
    path = posixpath.normpath(posixpath.join(ROOT, name))
    if path != ROOT and not path.startswith(ROOT + "/"):
        raise PermissionError(name)
    return path

for name in ["guide.txt", "../keys.txt", "/etc/passwd"]:
    try:
        print(resolve(name))
    except PermissionError:
        print("запрещено:", name)
```

```text output
/srv/docs/guide.txt
запрещено: ../keys.txt
запрещено: /etc/passwd
```

Сначала путь приводят к простому виду, потом проверяют, что он внутри разрешённой папки. Для настоящих файлов нужен `Path.resolve()`, чтобы ссылка внутри папки не увела наружу. Права процесса тоже ограничивают: сервер получает только то, что ему нужно.

```fill ai-q-239
Убрать из пути лишние переходы вверх.
---
path = posixpath.[[normpath|basename|splitext]](path)
> normpath разворачивает «..» до проверки.
```

## Найди ошибку

```python run
ROOT = "/srv/docs"
path = "/srv/docs-private/keys.txt"
print(path.startswith(ROOT))
```

```text output
True
```

Соседняя папка `docs-private` начинается теми же буквами. Сравнивай с `ROOT + "/"`.

```work
Чужой сервер это чужая программа
Локальный сервер MCP запускается с твоими правами: он может прочитать всё, что можешь ты. Поэтому ставят от известного автора, закрепляют версию и дают одну папку. Ключ для него заводят отдельный, с самыми узкими правами.
```

## Что запомнить

- stdio для локального сервера, HTTP для сетевого.
- Путь нормализуют до проверки.
- Сервер получает наименьшие нужные права.
