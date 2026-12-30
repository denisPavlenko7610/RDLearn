# Кто стучится

Сейчас любой, кто знает адрес, читает документы и может их удалить. На своём компьютере это удобно, а на сервере кончится плохо. Введём людей и ключи. Паролей заводить не станем: пароль придумывает человек, поэтому его крадут, повторяют и забывают. Ключ придумает программа, и он сразу будет хорошим.

## Архив Горизонта

Вера спросила, кто заходил ночью в архив. Мира пожала плечами: «Кто-то вежливый». Утром в двери появилась щёлка для ключа, а рядом тетрадь с именами. Хранительницей записали Иону: удалять листы теперь может только она.

## Что мы кладём в базу

Самого ключа в базе нет, только его **отпечаток**. Украдут базу, и войти с отпечатком не выйдет.

```diagram
Ключ <data> | у человека, показан один раз

Отпечаток SHA-256 <step> | в одну сторону

Таблица people <data> | имя, отпечаток, права
---
Ключ -> Отпечаток SHA-256: при каждом запросе
Отпечаток SHA-256 -> Таблица people: ищем строку
---
1. Ключ > Отпечаток SHA-256: Считается за миллионную долю секунды.
2. Отпечаток SHA-256 > Таблица people: Нашлась строка, значит, мы знаем, кто это.
> Обратной стрелки нет: из отпечатка ключ не получить.
```

```quiz av-q-2001
Для паролей берут медленный Argon2, а мы взяли быстрый SHA-256. Почему так можно?
- [x] Ключ случайный и длинный: перебирать его бесполезно даже очень быстро
- [ ] SHA-256 новее
- [ ] Argon2 не умеет хранить ключи
> Медленный отпечаток спасает короткие человеческие пароли. У ключа 256 случайных бит, перебор не успеет и за время жизни Солнца. А проверять его надо на каждый запрос.
```

```predict av-q-2002
Во сколько раз больше вариантов у ключа из 32 случайных байтов, чем у пароля из восьми строчных букв?
---
print(len(str(2**256 // 26**8)))
= 66
> Это число из 66 цифр. Поэтому и задержку после неверного ключа мы не ставим: угадывать нечего.
```

## Человек и его ключ

```python file src/archivist/people.py
"""Who is asking. Add a person with: uv run python -m archivist.people "Иона" --keeper"""

import argparse
import asyncio
import hashlib
import secrets
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.requests import HTTPConnection
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine

from archivist.db import Db
from archivist.settings import Settings
from archivist.tables import Person

COOKIE = "archivist_key"
NO_KEY = {"WWW-Authenticate": "Bearer"}

router = APIRouter(prefix="/api", tags=["people"])


def fingerprint(key: str) -> str:
    return hashlib.sha256(key.encode()).hexdigest()


async def add_person(db: AsyncSession, name: str, **rights: object) -> tuple[Person, str]:
    """The key is seen only here. We keep its fingerprint, so nobody can read it from the database."""
    key = "arv_" + secrets.token_urlsafe(32)
    person = Person(name=name, key_hash=fingerprint(key), **rights)
    db.add(person)
    await db.commit()
    return person, key


async def recognize(db: AsyncSession, key: str) -> Person | None:
    return await db.scalar(select(Person).where(Person.key_hash == fingerprint(key)))


def read_key(request: HTTPConnection) -> str:
    """A program sends the key in a header, a browser keeps it in a cookie."""
    kind, _, key = request.headers.get("authorization", "").partition(" ")
    return key if kind.lower() == "bearer" else request.cookies.get(COOKIE, "")


async def get_person(request: Request, db: Db) -> Person:
    if person := await recognize(db, read_key(request)):
        return person
    raise HTTPException(401, "Нужен ключ", headers=NO_KEY)


PersonDep = Annotated[Person, Depends(get_person)]


async def get_keeper(person: PersonDep) -> Person:
    if person.keeper:
        return person
    raise HTTPException(403, "Это может только хранитель")


class Key(BaseModel):
    key: str = Field(max_length=200)


class PersonView(BaseModel):
    name: str
    keeper: bool


@router.post("/enter", status_code=204)
async def enter(body: Key, request: Request, db: Db, response: Response) -> None:
    """The browser hides this cookie from scripts and never sends it from other sites."""
    if await recognize(db, body.key) is None:
        raise HTTPException(401, "Такого ключа нет", headers=NO_KEY)
    safe = request.url.scheme == "https"
    response.set_cookie(COOKIE, body.key, max_age=30 * 86400, httponly=True, samesite="strict", secure=safe)


@router.post("/leave", status_code=204)
async def leave(response: Response) -> None:
    response.delete_cookie(COOKIE)


@router.get("/me")
async def who_am_i(person: PersonDep) -> PersonView:
    return PersonView(name=person.name, keeper=person.keeper)


async def main() -> None:
    parser = argparse.ArgumentParser(description="Adds a person and shows the key once.")
    parser.add_argument("name")
    parser.add_argument("--keeper", action="store_true", help="may add and remove documents")
    engine = create_async_engine(Settings().database_url)
    async with AsyncSession(engine) as db:
        _, key = await add_person(db, **vars(parser.parse_args()))
    await engine.dispose()
    print(key)


if __name__ == "__main__":
    asyncio.run(main())
```

```pairs av-q-2003
Соедини свойство куки и беду, от которой оно спасает.
httponly = чужой скрипт на странице не прочитает ключ
samesite="strict" = другой сайт не нажмёт «удалить» от твоего имени
secure = ключ не полетит по сети открытым текстом
max_age = забытая вкладка в чужом компьютере не останется открытой навсегда
> Поэтому ключ лежит в куке, а не в `localStorage`, откуда его достанет любой скрипт.
```

```bug av-q-2004
Кто-то нашёл чужой ключ прямо в журнале сервера. Какая строка его туда положила?
---
def read_key(request):
    key = request.query_params.get("key", "") <-
    return key or request.cookies.get("archivist_key", "")
> Адреса пишут в журнал все: сервер, прокси, история браузера. Секрет носят в заголовке, в теле или в куке, но не в адресе.
```

## Закрыть двери

Самая частая дыра это маршрут, который **забыли** закрыть. Поэтому не ставим проверку на каждый, а закрываем все группы в одном месте.

```python change src/archivist/main.py
-from fastapi import FastAPI, HTTPException
+from fastapi import Depends, FastAPI, HTTPException
 from fastapi.staticfiles import StaticFiles
```

```python change src/archivist/main.py
 from archivist.mcp_door import open_mcp_door
+from archivist.people import get_person
+from archivist.people import router as people
 from archivist.search_routes import router as search
```

```python change src/archivist/main.py
-    app.include_router(documents)
-    app.include_router(search)
-    app.include_router(ask)
+    app.include_router(people)
+    for router in (documents, search, ask):
+        app.include_router(router, dependencies=[Depends(get_person)])
 
```

```python change src/archivist/main.py
     door = app.state.mcp.streamable_http_app(streamable_http_path="/", stateless_http=True, json_response=True)
-    app.mount("/mcp", door)
+    app.mount("/mcp", KeyRequired(door, app))
 
```

```python change src/archivist/main.py
-from archivist.mcp_door import open_mcp_door
+from archivist.mcp_door import KeyRequired, open_mcp_door
 from archivist.people import get_person
```

Добавляет и удаляет документы только хранитель.

```python change src/archivist/documents.py
-from fastapi import APIRouter, HTTPException, Response, UploadFile
+from fastapi import APIRouter, Depends, HTTPException, Response, UploadFile
 from fastapi.concurrency import run_in_threadpool
```

```python change src/archivist/documents.py
 from archivist.files import Files, FileStore, FileTooBig
+from archivist.people import get_keeper
 from archivist.sources import load_page
```

```python change src/archivist/documents.py
-@router.post("", status_code=201)
+@router.post("", status_code=201, dependencies=[Depends(get_keeper)])
 async def upload(file: UploadFile, db: Db, files: Files, response: Response) -> DocumentView:
```

```python change src/archivist/documents.py
-@router.delete("/{document_id}", status_code=204)
+@router.delete("/{document_id}", status_code=204, dependencies=[Depends(get_keeper)])
 async def remove(document_id: UUID, db: Db, files: Files) -> None:
```

Дверь MCP это отдельное приложение, наши `Depends` до неё не достают. Поставим перед ней маленького привратника.

```python change src/archivist/mcp_door.py
 from fastapi import FastAPI
+from fastapi.requests import HTTPConnection
+from fastapi.responses import JSONResponse
 from mcp.server import MCPServer
```

```python change src/archivist/mcp_door.py
 from pydantic import Field
+from starlette.types import ASGIApp, Receive, Scope, Send
 
 from archivist.agent import Desk
 from archivist.llm import Call
+from archivist.people import NO_KEY, read_key, recognize
 
 READS = ToolAnnotations(read_only_hint=True, open_world_hint=False)
 
 
+class KeyRequired:
+    """Stands before a door that knows nothing about our people."""
+
+    def __init__(self, door: ASGIApp, app: FastAPI):
+        self.door = door
+        self.app = app
+
+    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
+        async with self.app.state.sessions() as db:
+            person = await recognize(db, read_key(HTTPConnection(scope)))
+        if person is None:
+            await JSONResponse({"detail": "Нужен ключ"}, 401, NO_KEY)(scope, receive, send)
+        else:
+            await self.door(scope, receive, send)
+
+
 def open_mcp_door(app: FastAPI) -> MCPServer:
```

```quiz av-q-2005
Читатель без прав хранителя нажал «удалить». Какой ответ правильный?
- [ ] 401: войди заново
- [x] 403: мы знаем, кто ты, но тебе нельзя
- [ ] 200 и ничего не удалить
> 401 значит «кто ты?», и страница покажет окно входа. 403 значит «я тебя узнал», и вход не поможет.
```

## Таблица и страница

```python change src/archivist/tables.py
         TSVECTOR, Computed("to_tsvector('russian', heading || ' ' || text)", persisted=True), deferred=True
     )
 
 
+class Person(Base):
+    """Somebody with a key. The key itself is not here."""
+
+    __tablename__ = "people"
+
+    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
+    name: Mapped[str]
+    key_hash: Mapped[str] = mapped_column(unique=True)
+    keeper: Mapped[bool] = mapped_column(default=False, server_default=false())
+    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
+
+
 class Talk(Base):
```

```python change src/archivist/tables.py
-from sqlalchemy import Computed, DateTime, ForeignKey, Identity, Index, MetaData, Text, func
+from sqlalchemy import Computed, DateTime, ForeignKey, Identity, Index, MetaData, Text, false, func
 from sqlalchemy.dialects.postgresql import JSONB, TSVECTOR
```

```python file migrations/versions/0006_people.py
"""people"""

import sqlalchemy as sa
from alembic import op

revision = "0006"
down_revision = "0005"


def upgrade() -> None:
    op.create_table(
        "people",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.Text(), nullable=False),
        sa.Column("key_hash", sa.Text(), nullable=False),
        sa.Column("keeper", sa.Boolean(), server_default=sa.false(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_people"),
        sa.UniqueConstraint("key_hash", name="uq_people_key_hash"),
    )


def downgrade() -> None:
    op.drop_table("people")
```

На странице добавим окно входа. Поле имеет вид пароля, поэтому браузер сам предложит запомнить ключ.

```html change src/archivist/web/index.html
         <p class="text"></p>
     </dialog>
+    <dialog id="enter">
+        <form>
+            <label>Ключ <input type="password" name="key" required autocomplete="current-password"></label>
+            <button>Войти</button>
+            <p role="alert"></p>
+        </form>
+    </dialog>
 </body>
```

```css change src/archivist/web/style.css
-#page { max-width: 42rem; width: calc(100% - 2rem); border: 1px solid var(--line); border-radius: .8rem; }
+dialog { max-width: 42rem; border: 1px solid var(--line); border-radius: .8rem; }
+#page { width: calc(100% - 2rem); }
 #page form { float: right; }
 #page .text { white-space: pre-wrap; }
+.reader aside label, .reader #documents button { display: none; }
```

```javascript change src/archivist/web/app.js
-async function call(path, options) {
-    const response = await fetch(path, options);
+async function call(path, body, method = body ? 'POST' : 'GET') {
+    const form = body instanceof FormData;
+    const response = await fetch(path, {
+        method,
+        headers: body && !form ? {'Content-Type': 'application/json'} : {},
+        body: body && !form ? JSON.stringify(body) : body,
+    });
     if (response.ok) return response;
+    if (response.status === 401) find('enter').open || find('enter').showModal();
     const {detail} = await response.json().catch(() => ({}));
```

```javascript change src/archivist/web/app.js
             if (!confirm(`Удалить «${name}» из архива?`)) return;
-            await call(`/api/documents/${id}`, {method: 'DELETE'});
+            await call(`/api/documents/${id}`, undefined, 'DELETE');
             await showDocuments();
```

```javascript change src/archivist/web/app.js
         body.append('file', file);
-        await call('/api/documents', {method: 'POST', body}).catch(error => {
+        await call('/api/documents', body).catch(error => {
             trouble.textContent = `${file.name}: ${error.message}`;
```

```javascript change src/archivist/web/app.js
-        const response = await call('/api/ask', {
-            method: 'POST',
-            headers: {'Content-Type': 'application/json'},
-            body: JSON.stringify({question, talk_id: talkId}),
-        });
+        const response = await call('/api/ask', {question, talk_id: talkId});
         for await (const [name, data] of readEvents(response)) {
```

```javascript change src/archivist/web/app.js
-await showDocuments();
+// The person
+
+async function meet() {
+    const me = await (await call('/api/me')).json();
+    document.body.classList.toggle('reader', !me.keeper);
+    find('enter').close();
+    await showDocuments();
+}
+
+find('enter').onsubmit = async event => {
+    event.preventDefault();
+    try {
+        await call('/api/enter', {key: event.target.key.value.trim()});
+        await meet();
+    } catch (error) {
+        find('enter').querySelector('[role=alert]').textContent = error.message;
+    }
+};
+
+meet().catch(() => {});
```

```quiz av-q-2006
Мы спрятали кнопку «удалить» у читателя. Хватит ли этого?
- [ ] Да, нажать-то нечего
- [x] Нет: запрос можно послать и без кнопки, поэтому права проверяет сервер
- [ ] Да, если сжать JavaScript
> Спрятанная кнопка это вежливость, а не защита. Всё, что приходит из браузера, мог написать кто угодно.
```

## Проверка

Тестам теперь тоже нужны ключи. Фикстура `enter` выдаёт клиента с любыми правами.

```python change tests/conftest.py
 @pytest.fixture
-async def client(app: FastAPI) -> AsyncIterator[AsyncClient]:
-    async with AsyncClient(transport=ASGITransport(app), base_url="http://test") as client:
-        yield client
+def enter(app: FastAPI) -> Enter:
+    """Gives a client with a key of its own. No name means no key."""
+
+    async def enter(name: str = "", **rights: object) -> AsyncClient:
+        headers = {}
+        if name:
+            async with app.state.sessions() as db:
+                _, key = await add_person(db, name, **rights)
+            headers["Authorization"] = f"Bearer {key}"
+        return AsyncClient(transport=ASGITransport(app), base_url="http://test", headers=headers)
+
+    return enter
+
+
+@pytest.fixture
+async def client(enter: Enter) -> AsyncClient:
+    return await enter("Иона", keeper=True)
 
```

```python change tests/conftest.py
 from archivist.main import create_app
+from archivist.people import add_person
 from archivist.settings import Settings
```

```python change tests/conftest.py
 EXAMPLES = {path.name: path.read_bytes() for path in Path("examples").iterdir()}
+type Enter = Callable[..., Awaitable[AsyncClient]]
 
```

```python change tests/conftest.py
-from collections.abc import AsyncIterator
+from collections.abc import AsyncIterator, Awaitable, Callable
 from pathlib import Path
```

```python file tests/test_people.py
import pytest
from fastapi import FastAPI
from httpx2 import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from archivist.people import add_person
from archivist.tables import Person
from tests.conftest import Enter

pytestmark = pytest.mark.anyio
OPEN = {"/healthz", "/readyz", "/api/enter", "/api/leave"}


async def test_every_other_address_asks_for_a_key(app: FastAPI, enter: Enter):
    stranger = await enter()

    for path, methods in app.openapi()["paths"].items():
        for method in methods if path not in OPEN else []:
            address = path.replace("{document_id}", "0" * 32).replace("{talk_id}", "0" * 32).replace("{page}", "1")
            answer = await stranger.request(method, address)
            assert answer.status_code == 401, (method, path)
    assert (await stranger.post("/mcp/", json={})).status_code == 401


async def test_a_reader_cannot_change_the_archive(client: AsyncClient, enter: Enter):
    reader = await enter("Лада")
    file = {"file": ("rules.md", b"Be kind.")}
    document = (await client.post("/api/documents", files=file)).json()

    assert (await reader.get("/api/me")).json() == {"name": "Лада", "keeper": False}
    assert len((await reader.get("/api/documents")).json()) == 1
    assert (await reader.post("/api/documents", files=file)).status_code == 403
    assert (await reader.delete(f"/api/documents/{document['id']}")).status_code == 403


async def test_a_browser_enters_with_a_cookie(enter: Enter, db: AsyncSession):
    _, key = await add_person(db, "Зоя")
    browser = await enter()

    assert (await browser.post("/api/enter", json={"key": key + "x"})).status_code == 401
    cookie = (await browser.post("/api/enter", json={"key": key})).headers["set-cookie"].lower()

    assert "httponly" in cookie and "samesite=strict" in cookie
    assert (await browser.get("/api/me")).json()["name"] == "Зоя"
    await browser.post("/api/leave")
    assert (await browser.get("/api/me")).status_code == 401


async def test_the_key_is_not_in_the_database(db: AsyncSession):
    person, key = await add_person(db, "Рен")

    row = (await db.execute(select(Person.__table__).where(Person.id == person.id))).one()

    assert key not in str(row)
```

Первый тест обходит **все** адреса из описания сервера. Появится новый маршрут без ключа, и тест упадёт сам, даже если о нём забыли.

```python run
import hashlib
import secrets

key = "arv_" + secrets.token_urlsafe(32)
saved = hashlib.sha256(key.encode()).hexdigest()
print("длина ключа:", len(key), "| длина отпечатка:", len(saved))
print("тот же ключ:", hashlib.sha256(key.encode()).hexdigest() == saved)
print("чужой ключ:", hashlib.sha256(b"arv_guess").hexdigest() == saved)
```

```text output
длина ключа: 47 | длина отпечатка: 64
тот же ключ: True
чужой ключ: False
```

```order av-q-2007
Лада потеряла ноутбук с ключом. Расставь действия.
1. удалить её строку из people
2. завести её заново и отдать новый ключ
3. посмотреть, что спрашивали со старым ключом
4. спокойно поговорить, как хранить новый
> Сначала закрывают дверь, потом выясняют. Поэтому отзыв ключа должен занимать секунды, а не согласование.
```

```work
А где вход через компанию?
В организации людей не заводят руками: берут общий вход (OIDC), и он сообщает имя и группы. Скажи об этом сам: «Ключи здесь для маленькой команды и для программ. Для компании я подключил бы её вход, а в нашем коде поменялось бы одно место, `get_person`». То, что замена занимает один файл, важнее, чем то, что она уже сделана.
```

## Что запомнить

- Ключ придумывает программа, а в базе лежит только отпечаток.
- Все группы маршрутов закрыты в одном месте, и тест обходит каждый адрес.
- 401 это «кто ты», 403 это «тебе нельзя», а спрятанная кнопка не защита.
