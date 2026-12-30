# Свой сервер и ночные копии

На своём компьютере проект видишь только ты. Выложим его на небольшой сервер: адрес с замком, база внутри, наружу торчит одна дверь. И сразу сделаем то, о чём вспоминают поздно: **копии**, из которых мы хотя бы раз правда восстановились.

## Архив Горизонта

Иона перевела архив в новое здание. У входа поставили Кадди, вежливого швейцара: он встречает гостей, проверяет замок и ведёт внутрь. А каждую ночь тележка увозит копии листов в другой конец города. «В другой конец?» — удивился Тимур. «А если пожар?» — ответила Иона.

## Одна дверь наружу

```diagram
Человек <actor> | браузер или помощник

Caddy <interface> | HTTPS, заголовки, размер файлов

web <class> | виден только Caddy
worker <class> | не виден никому
db <data> | не видна никому

Копии <data> | другой сервер
---
Человек -> Caddy: 443
Caddy -> web: 8000 внутри
web -> db
worker -> db
db -> Копии: каждую ночь
---
1. Человек > Caddy: Сертификат он получает и продлевает сам.
2. Caddy > web: Дальше идёт обычный HTTP внутри одной машины.
3. db > Копии: На том же диске это не копия, а украшение.
> База без открытого порта это одна забота вместо десяти.
```

```yaml file compose.prod.yaml
# The server: docker compose -f compose.yaml -f compose.prod.yaml --profile app up -d --build --wait
services:
  db:
    ports: !reset []
    environment:
      POSTGRES_PASSWORD: ${DB_PASSWORD:?write it in .env}
    restart: unless-stopped

  migrate:
    environment: &secrets
      ARCHIVIST_DATABASE_URL: postgresql+asyncpg://archivist:${DB_PASSWORD}@db:5432/archivist

  web:
    ports: !reset []
    environment:
      <<: *secrets
      ARCHIVIST_PUBLIC_HOST: ${DOMAIN:?write it in .env}
      FORWARDED_ALLOW_IPS: "*" # Nobody but Caddy can reach this container.

  worker:
    environment: *secrets

  caddy:
    image: caddy:2-alpine
    restart: unless-stopped
    ports: ["80:80", "443:443", "443:443/udp"]
    environment:
      DOMAIN: ${DOMAIN}
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy:/data
    depends_on:
      web: { condition: service_healthy }

volumes:
  caddy:
```

```nginx file Caddyfile
{$DOMAIN} {
	request_body {
		max_size 25MB
	}
	header {
		Content-Security-Policy "default-src 'self'; frame-ancestors 'none'; form-action 'self'"
		Strict-Transport-Security "max-age=31536000"
		X-Content-Type-Options nosniff
		Referrer-Policy no-referrer
		-Server
	}
	@pages not path /api/* /mcp/*
	encode @pages zstd gzip
	reverse_proxy web:8000
}
```

```pairs av-q-2801
Соедини строку и беду.
Content-Security-Policy = чужой скрипт, если он всё-таки попал на страницу
max_size 25MB = файл на 40 ГБ, который съел бы диск
encode только для страниц = сжатие, из-за которого слова ответа приходят комками
ports: !reset [] = база, открытая всему интернету
> Последняя беда самая частая. Базы без пароля и с открытым портом роботы находят за минуты.
```

```bug av-q-2802
После выпуска вход работает, но ключ летает по сети открытым текстом. Почему кука без `secure`?
---
safe = request.url.scheme == "https"
# запуск: uvicorn archivist.main:create_app --host 0.0.0.0
# FORWARDED_ALLOW_IPS не задан <-
response.set_cookie(COOKIE, key, secure=safe)
> До сервера доходит обычный HTTP от Caddy. Что человек пришёл по HTTPS, сказано в заголовке, но верить ему Uvicorn начнёт, только если прокси указан как свой.
```

Дверь MCP до сих пор узнавала только `localhost`. Расскажем ей настоящее имя.

```python change src/archivist/settings.py
     files_dir: Path = Path("data/files")
     max_file_mb: int = 20
+    public_host: str = ""
 
```

```python change src/archivist/mcp_door.py
+def open_transport(settings: Settings) -> TransportSecuritySettings:
+    """A page of another site must not talk to us through a browser of a person, so we know our names."""
+    names = ["localhost:*", "127.0.0.1:*", *([settings.public_host] if settings.public_host else [])]
+    origins = [f"https://{settings.public_host}"] if settings.public_host else []
+    return TransportSecuritySettings(allowed_hosts=names, allowed_origins=[*origins, "http://localhost:*"])
+
+
 def open_mcp_door(app: FastAPI) -> MCPServer:
```

```python change src/archivist/mcp_door.py
 from mcp.server import MCPServer
+from mcp.server.transport_security import TransportSecuritySettings
 from mcp.types import ToolAnnotations
```

```python change src/archivist/mcp_door.py
 from archivist.people import NO_KEY, read_key, recognize
+from archivist.settings import Settings
 from archivist.tables import Person
```

```python change src/archivist/main.py
-from archivist.mcp_door import KeyRequired, open_mcp_door
+from archivist.mcp_door import KeyRequired, open_mcp_door, open_transport
 from archivist.panel_routes import router as panel
```

```python change src/archivist/main.py
     # Every call stands alone, so any copy of the server can take it.
-    door = app.state.mcp.streamable_http_app(streamable_http_path="/", stateless_http=True, json_response=True)
+    door = app.state.mcp.streamable_http_app(
+        streamable_http_path="/",
+        stateless_http=True,
+        json_response=True,
+        transport_security=open_transport(app.state.settings),
+    )
     app.mount("/mcp", KeyRequired(door, app))
```

```python change tests/test_mcp.py
     answer = await client.post("/mcp/", headers=headers, json={"jsonrpc": "2.0", "id": 1, "method": "ping"})
 
     assert answer.headers["content-type"].startswith("application/json")
+
+
+@pytest.mark.parametrize(("host", "status"), [("archive.example.org", 200), ("evil.example", 421)])
+async def test_the_door_knows_its_names(settings: Settings, host: str, status: int):
+    app = create_app(settings.model_copy(update={"public_host": "archive.example.org"}))
+    async with app.router.lifespan_context(app):
+        async with app.state.sessions() as db:
+            _, key = await add_person(db, f"Рен у {host}")
+        headers = {"Accept": "application/json, text/event-stream", "Authorization": f"Bearer {key}"}
+        async with AsyncClient(transport=ASGITransport(app), base_url=f"http://{host}", headers=headers) as client:
+            answer = await client.post("/mcp/", json={"jsonrpc": "2.0", "id": 1, "method": "ping"})
+
+    assert answer.status_code == status, answer.text
```

```python change tests/test_mcp.py
-from httpx2 import AsyncClient
+from httpx2 import ASGITransport, AsyncClient
 from mcp import Client
 
+from archivist.main import create_app
 from archivist.mcp_door import asking
+from archivist.people import add_person
+from archivist.settings import Settings
 from archivist.tables import Person
```

## Выпуск

```bash
ssh archivist@server
git clone https://github.com/ты/archivist && cd archivist
printf 'DOMAIN=archive.example.org\nDB_PASSWORD=%s\n' "$(openssl rand -hex 24)" > .env && chmod 600 .env
docker compose -f compose.yaml -f compose.prod.yaml --profile app up -d --build --wait
```

Домен должен указывать на адрес сервера ещё **до** запуска: иначе Caddy не докажет, что домен твой, и сертификата не будет. Настоящую модель на сервер без видеокарты не поставишь, поэтому впиши в `.env` адрес облачной или своей машины с картой.

## Копии

```bash file scripts/backup.sh
#!/bin/sh
# Every night from cron: 0 3 * * * cd ~/archivist && sh scripts/backup.sh /mnt/backup
set -eu
folder="$1/$(date +%F)"
mkdir -p "$folder"
compose="docker compose -f compose.yaml -f compose.prod.yaml --profile app"

$compose exec -T db pg_dump --username archivist --format custom archivist > "$folder/archivist.dump.part"
$compose exec -T web tar --create --directory /data/files . > "$folder/files.tar.part"
# The names appear only when both are complete, so a half of a copy never looks like a copy.
mv "$folder/archivist.dump.part" "$folder/archivist.dump"
mv "$folder/files.tar.part" "$folder/files.tar"

find "$1" -mindepth 1 -maxdepth 1 -type d -name '20??-??-??' -mtime +14 -exec rm -r {} +
echo "Saved to $folder"
```

```bash file scripts/restore.sh
#!/bin/sh
# Puts a copy back: sh scripts/restore.sh /mnt/backup/2027-01-15. Everything that is in the archive now is replaced.
set -eu
[ -f "$1/archivist.dump" ] && [ -f "$1/files.tar" ] || { echo "There is no whole copy in $1" >&2; exit 1; }
compose="docker compose -f compose.yaml -f compose.prod.yaml --profile app"

$compose stop web worker
$compose exec -T db pg_restore --username archivist --dbname archivist \
    --clean --if-exists --single-transaction < "$1/archivist.dump"
$compose run --rm --no-deps -T web sh -c 'rm -rf /data/files/* && tar --extract --directory /data/files' < "$1/files.tar"
$compose up -d --wait
```

```quiz av-q-2803
Копия делается каждую ночь уже год, и ни разу не пробовали восстановить. Сколько у проекта копий?
- [ ] 365
- [ ] 14
- [x] Неизвестно, возможно ни одной
> Файл мог быть пустым, пароль потерян, версия базы другой. Копией он становится после первого успешного восстановления.
```

```order av-q-2804
Проверка копий на пробном сервере. Расставь.
1. взять вчерашнюю копию
2. поднять пустой архив рядом
3. выполнить `restore.sh` и засечь время
4. задать три вопроса и открыть источник
5. записать время и дату в README
> Четвёртый шаг важнее третьего: «команда не ругалась» ещё не значит «архив работает».
```

```predict av-q-2805
Копия снимается в 3:00, сервер сгорел в 21:00, а восстановление заняло 4 минуты. Сколько часов работы потеряно?
---
print(21 - 3)
= 18
> Два разных вопроса: сколько данных готовы потерять и сколько времени готовы лежать. Для архива с редкими загрузками ночной копии хватает, для магазина нет.
```

```fill av-q-2806
Дамп и файлы снимаются не в один миг. Документ, который добавили между ними, будет в файлах, но не в базе. А если сначала снять файлы, то…
---
problem = "[[в базе останется документ без файла|ничего не изменится|копия станет меньше]]"
> Лишний файл никому не мешает, а запись без файла сломает чтение. Поэтому порядок такой: сначала база, потом файлы.
```

```python run
from datetime import date, timedelta

today = date(2027, 1, 31)
copies = [today - timedelta(days=age) for age in range(20)]
kept = [day for day in copies if (today - day).days <= 14]
print("снято:", len(copies), "осталось:", len(kept))
print("самая старая:", min(kept))
```

```text output
снято: 20 осталось: 15
самая старая: 2027-01-17
```

```work
Почему не Kubernetes?
Спросят почти наверняка. Хороший ответ короткий: «Это один сервер и сотня человек в день. Compose поднимается за минуту, и я понимаю каждую строку. В Kubernetes пошёл бы, когда понадобятся несколько машин, автоматическая замена упавших и несколько команд. Код к этому готов: состояние в базе, настройки снаружи, проверки здоровья есть». Так ты показываешь, что инструмент выбирают по задаче.
```

## Что запомнить

- Наружу смотрит только Caddy: замок, заголовки, предел размера.
- Прокси должен быть «своим», иначе сервер не узнает про HTTPS.
- Копия без проверенного восстановления не считается, а лежать она должна в другом месте.
