# Каждому своё

Кассирам нужны правила возврата, а про зарплаты знать не надо. Кажется, хватит спрятать документ из списка. Но Архивариус **перескажет** его в ответе, процитирует и покажет в источниках. У помощника права проверяют раньше всего остального: до поиска, а не после ответа.

## Архив Горизонта

В архив принесли папку «Премии». Кай предложил попросить помощника о ней молчать. Рен проверил: «А если я скажу, что я Иона?» Помощник тут же всё рассказал. Тогда папку просто заперли в другой шкаф, и рассказывать стало нечего.

## Где ставить забор

```diagram
Вопрос Рена <data> | «какие премии?»

Поиск <step> | только документы Рена

Модель <class> | видит только найденное

Ответ <data> | «не нашёл»
---
Вопрос Рена -> Поиск: вместе с правами
Поиск -> Модель: чужого здесь уже нет
Модель -> Ответ
---
1. Вопрос Рена > Поиск: Права едут рядом с вопросом.
2. Поиск > Модель: Она не проболтается о том, чего не видела.
3. Модель > Ответ: Честное «не знаю».
> Секрет, который не попал в промпт, выманить нельзя никакими словами.
```

```quiz av-q-2101
Предлагают написать в промпт: «Не рассказывай Рену про премии». Чем это плохо?
- [x] Просьба к модели не замок: её обойдут словами, а документ у модели уже в руках
- [ ] Промпт станет длиннее
- [ ] Рен обидится
> Права проверяет код, который не умеет сомневаться. Модель получает только то, что человеку и так разрешено.
```

## Команды

У документа может быть команда. Нет команды, значит, документ для всех. У человека команд может быть несколько.

```python change src/archivist/tables.py
-from sqlalchemy import Computed, DateTime, ForeignKey, Identity, Index, MetaData, Text, false, func
-from sqlalchemy.dialects.postgresql import JSONB, TSVECTOR
+from sqlalchemy import Computed, DateTime, ForeignKey, Identity, Index, MetaData, Text, UniqueConstraint, false, func
+from sqlalchemy.dialects.postgresql import ARRAY, JSONB, TSVECTOR
 from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
```

```python change src/archivist/tables.py
-    __table_args__ = (Index(None, "next_try_at", postgresql_where="status = 'waiting'"),)
+    __table_args__ = (
+        Index(None, "next_try_at", postgresql_where="status = 'waiting'"),
+        UniqueConstraint("sha256", "team", postgresql_nulls_not_distinct=True),
+    )
 
     id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
     name: Mapped[str]
+    team: Mapped[str | None]
     kind: Mapped[str]
     size: Mapped[int]
-    sha256: Mapped[str] = mapped_column(unique=True)
+    sha256: Mapped[str]
     status: Mapped[str] = mapped_column(default="waiting", server_default="waiting")
```

```python change src/archivist/tables.py
     key_hash: Mapped[str] = mapped_column(unique=True)
     keeper: Mapped[bool] = mapped_column(default=False, server_default=false())
+    teams: Mapped[list[str]] = mapped_column(ARRAY(Text), default=list, server_default="{}")
     created_at: Mapped[datetime] = mapped_column(server_default=func.now())
```

```python change src/archivist/tables.py
     __tablename__ = "talks"
 
     id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
+    person_id: Mapped[UUID] = mapped_column(ForeignKey("people.id", ondelete="CASCADE"), index=True)
     created_at: Mapped[datetime] = mapped_column(server_default=func.now())
```

Отпечаток файла был уникальным на весь архив. Вот тут прячется тихая утечка.

```bug av-q-2102
Кассир загружает файл и получает в ответ чужой документ с именем «Увольнения в марте». Почему?
---
added = await db.scalar(
    insert(Document).values(sha256=saved.sha256, team="кассы")
    .on_conflict_do_nothing(index_elements=[Document.sha256]) <-
    .returning(Document)
)
> Такой же файл уже лежал у другой команды, и мы вернули **её** строку. Уникальной должна быть пара: содержимое и команда.
```

```python file migrations/versions/0007_teams.py
"""teams"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import ARRAY

revision = "0007"
down_revision = "0006"


def upgrade() -> None:
    op.add_column("people", sa.Column("teams", ARRAY(sa.Text()), server_default="{}", nullable=False))

    op.add_column("documents", sa.Column("team", sa.Text()))
    op.drop_constraint("uq_documents_sha256", "documents")
    op.create_unique_constraint(
        "uq_documents_sha256", "documents", ["sha256", "team"], postgresql_nulls_not_distinct=True
    )

    # Nobody knows whose the old talks are, so nobody can be allowed to read them.
    op.execute("DELETE FROM talks")
    op.add_column("talks", sa.Column("person_id", sa.Uuid(), nullable=False))
    op.create_index("ix_talks_person_id", "talks", ["person_id"])
    op.create_foreign_key("fk_talks_person_id", "talks", "people", ["person_id"], ["id"], ondelete="CASCADE")


def downgrade() -> None:
    op.drop_column("talks", "person_id")
    op.drop_constraint("uq_documents_sha256", "documents")
    op.drop_column("documents", "team")
    op.create_unique_constraint("uq_documents_sha256", "documents", ["sha256"])
    op.drop_column("people", "teams")
```

## Одно правило на всех

Правило записано один раз. Список, страница, агент и поиск спрашивают его.

```python change src/archivist/people.py
 async def recognize(db: AsyncSession, key: str) -> Person | None:
     return await db.scalar(select(Person).where(Person.key_hash == fingerprint(key)))
 
 
+def visible(person: Person) -> ColumnElement[bool]:
+    """The only place that knows which documents a person may see."""
+    if person.keeper:
+        return true()
+    return or_(Document.team.is_(None), Document.team.in_(person.teams))
+
+
```

```python change src/archivist/people.py
-from sqlalchemy import select
+from sqlalchemy import ColumnElement, or_, select, true
 from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
 
 from archivist.db import Db
 from archivist.settings import Settings
-from archivist.tables import Person
+from archivist.tables import Document, Person
 
```

```python change src/archivist/people.py
     parser.add_argument("--keeper", action="store_true", help="may add and remove documents")
+    parser.add_argument("--teams", nargs="*", default=[], help="documents of these teams are visible too")
     engine = create_async_engine(Settings().database_url)
```

```python change src/archivist/documents.py
 @router.get("")
-async def show_all(db: Db) -> list[DocumentView]:
-    documents = await db.scalars(select(Document).order_by(Document.created_at.desc(), Document.id))
-    return [DocumentView.model_validate(document) for document in documents]
+async def show_all(db: Db, person: PersonDep) -> list[DocumentView]:
+    mine = select(Document).where(visible(person)).order_by(Document.created_at.desc(), Document.id)
+    return [DocumentView.model_validate(document) for document in await db.scalars(mine)]
 
 
 @router.get("/{document_id}/pages/{page}")
-async def show_page(document_id: UUID, page: int, db: Db) -> PageView:
+async def show_page(document_id: UUID, page: int, db: Db, person: PersonDep) -> PageView:
     """The place that a source points to."""
-    document = await db.get(Document, document_id)
+    document = await db.scalar(select(Document).where(Document.id == document_id, visible(person)))
     text = await load_page(db, document, page) if document else ""
```

```quiz av-q-2103
Рен открыл адрес чужого документа. Почему отвечаем 404, а не 403?
- [ ] Так короче
- [x] 403 подтвердил бы, что такой документ есть
- [ ] Документ и правда удалён
> Иногда секрет уже в самом существовании: папка «Увольнения» говорит достаточно одним названием.
```

Загрузка принимает команду, а одинаковый файл может лежать у двух команд. Значит, и с диска его убирает только **последний** владелец.

```python change src/archivist/documents.py
-from fastapi import APIRouter, Depends, HTTPException, Response, UploadFile
+from fastapi import APIRouter, Depends, Form, HTTPException, Response, UploadFile
 from fastapi.concurrency import run_in_threadpool
```

```python change src/archivist/documents.py
-from pydantic import BaseModel, ConfigDict
+from pydantic import BaseModel, ConfigDict, StringConstraints
 from sqlalchemy import select
```

```python change src/archivist/documents.py
-from typing import BinaryIO
+from typing import Annotated, BinaryIO
 from uuid import UUID
```

```python change src/archivist/documents.py
-from archivist.people import get_keeper
+from archivist.people import PersonDep, get_keeper, visible
 from archivist.sources import load_page
```

```python change src/archivist/documents.py
 KINDS = {".md": "markdown", ".txt": "text", ".pdf": "pdf"}
+Team = Annotated[str, StringConstraints(strip_whitespace=True, max_length=50)]
 
```

```python change src/archivist/documents.py
     id: UUID
     name: str
+    team: str | None
     kind: str
     size: int
```

```python change src/archivist/documents.py
-async def add_document(db: Db, files: FileStore, name: str, source: BinaryIO) -> tuple[Document, bool]:
-    """Returns the document and whether it is new: the same content is kept once."""
+async def add_document(
+    db: AsyncSession, files: FileStore, name: str, source: BinaryIO, team: str | None = None
+) -> tuple[Document, bool]:
+    """Returns the document and whether it is new: a team keeps the same content once."""
     # A Windows path understands both kinds of slashes.
```

```python change src/archivist/documents.py
         insert(Document)
-        .values(name=name, kind=kind, size=saved.size, sha256=saved.sha256)
-        .on_conflict_do_nothing(index_elements=[Document.sha256])
+        .values(name=name, team=team, kind=kind, size=saved.size, sha256=saved.sha256)
+        .on_conflict_do_nothing(index_elements=[Document.sha256, Document.team])
         .returning(Document)
     )
     await db.commit()
-    known = select(Document).where(Document.sha256 == saved.sha256)
+    known = select(Document).where(Document.sha256 == saved.sha256, Document.team.is_not_distinct_from(team))
     return added or (await db.scalars(known)).one(), added is not None
```

```python change src/archivist/documents.py
-async def upload(file: UploadFile, db: Db, files: Files, response: Response) -> DocumentView:
+async def upload(
+    file: UploadFile, db: Db, files: Files, response: Response, team: Annotated[Team, Form()] = ""
+) -> DocumentView:
     try:
-        document, is_new = await add_document(db, files, file.filename or "", file.file)
+        document, is_new = await add_document(db, files, file.filename or "", file.file, team or None)
     except UnknownKind:
```

```python change src/archivist/documents.py
     await db.delete(document)
     await db.commit()
-    await run_in_threadpool(files.remove, document.sha256)
+    if not await db.scalar(select(exists().where(Document.sha256 == document.sha256))):
+        await run_in_threadpool(files.remove, document.sha256)
```

```python change src/archivist/documents.py
-from sqlalchemy import select
+from sqlalchemy import exists, select
 from sqlalchemy.dialects.postgresql import insert
+from sqlalchemy.ext.asyncio import AsyncSession
 
```

## Поиск внутри забора

Условие стоит **внутри** обоих списков, а не после них. Отберём тридцать лучших из чужого и потом выбросим, и своего в тридцатке может не остаться.

```python change src/archivist/search.py
 from archivist.llm import Models
+from archivist.tables import Person
 
+MINE = "(:keeper OR team IS NULL OR team = ANY(CAST(:teams AS text[])))"
 BY_WORDS = """
-    SELECT id, row_number() OVER (ORDER BY ts_rank_cd(words, question) DESC, id) AS place
-    FROM chunks, CAST(replace(CAST(plainto_tsquery('russian', :question) AS text), '&', '|') AS tsquery) AS question
-    WHERE words @@ question
+    SELECT chunks.id, row_number() OVER (ORDER BY ts_rank_cd(words, question) DESC, chunks.id) AS place
+    FROM chunks
+    JOIN documents ON documents.id = document_id
+    CROSS JOIN CAST(replace(CAST(plainto_tsquery('russian', :question) AS text), '&', '|') AS tsquery) AS question
+    WHERE words @@ question AND {mine}
     ORDER BY place
     LIMIT 30
 """
 BY_MEANING = """
     SELECT id, row_number() OVER (ORDER BY distance) AS place
     FROM (
-        SELECT id, embedding <=> CAST(:vector AS vector) AS distance
+        SELECT chunks.id, embedding <=> CAST(:vector AS vector) AS distance
         FROM chunks
+        JOIN documents ON documents.id = document_id
+        WHERE {mine}
         ORDER BY embedding <=> CAST(:vector AS vector)
```

```python change src/archivist/search.py
-WAYS = {"words": BY_WORDS, "meaning": BY_MEANING}
+WAYS = {"words": BY_WORDS.format(mine=MINE), "meaning": BY_MEANING.format(mine=MINE)}
 
```

```python change src/archivist/search.py
 async def find(
-    db: AsyncSession, models: Models, question: str, count: int = 5, ways: tuple[str, ...] = tuple(WAYS)
+    db: AsyncSession,
+    models: Models,
+    person: Person,
+    question: str,
+    count: int = 5,
+    ways: tuple[str, ...] = tuple(WAYS),
 ) -> list[Found]:
+    """Looks only at the documents that this person may see."""
     [vector] = await models.embed([question])
     query = text(QUERY.format(ways=") UNION ALL (".join(WAYS[way] for way in ways)))
-    rows = await db.execute(query, {"question": question, "vector": str(vector), "count": count})
+    values = {"question": question, "vector": str(vector), "count": count}
+    rows = await db.execute(query, values | {"keeper": person.keeper, "teams": person.teams})
     return [Found(**row) for row in rows.mappings()]
```

С индексом HNSW есть тонкость. Он быстро приносит сорок **ближайших** кусков, и только потом проверяется условие. Окажутся все сорок чужими, и человек увидит пустоту. С версии 0.8 pgvector умеет продолжать поиск, пока не наберёт сколько просили. Включим это для всех соединений сразу.

```python change src/archivist/db.py
 from fastapi import Depends, Request
-from sqlalchemy.ext.asyncio import AsyncSession
+from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, create_async_engine
 
 
+def connect(url: str) -> AsyncEngine:
+    """Without this setting the vector index gives up when the nearest chunks belong to other people."""
+    settings = {"hnsw.iterative_scan": "strict_order"}
+    return create_async_engine(url, pool_pre_ping=True, connect_args={"server_settings": settings})
+
+
 async def open_session(request: Request) -> AsyncIterator[AsyncSession]:
```

```python change src/archivist/main.py
 from sqlalchemy.exc import SQLAlchemyError
-from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
+from sqlalchemy.ext.asyncio import async_sessionmaker
 
 from archivist.ask_routes import router as ask
-from archivist.db import Db
+from archivist.db import Db, connect
 from archivist.documents import router as documents
```

```python change src/archivist/main.py
     settings = app.state.settings
-    engine = create_async_engine(settings.database_url, pool_pre_ping=True)
+    engine = connect(settings.database_url)
     app.state.sessions = async_sessionmaker(engine, expire_on_commit=False)
```

```predict av-q-2104
Рену видна сотая часть архива. Индекс принёс 40 ближайших кусков. Сколько из них в среднем пройдёт проверку, если документы перемешаны?
---
print(40 / 100)
= 0.4
> Меньше одного куска: чаще всего пусто, хотя нужный документ есть. Такую ошибку легко принять за «плохую модель».
```

## Права едут с вопросом

Дальше работа простая: `person` передаём туда, где ищут.

```python change src/archivist/answer.py
-async def tell(db: AsyncSession, models: Models, question: str) -> AsyncIterator[Step | str | Answer]:
+async def tell(db: AsyncSession, models: Models, person: Person, question: str) -> AsyncIterator[Step | str | Answer]:
     """Steps, then the words of a draft, and at the end the checked answer that replaces the draft."""
     yield Step("Ищу в документах")
-    sources = await gather(db, await find(db, models, question))
+    sources = await gather(db, await find(db, models, person, question))
     if not sources:
```

```python change src/archivist/answer.py
-async def ask(db: AsyncSession, models: Models, question: str) -> Answer:
+async def ask(db: AsyncSession, models: Models, person: Person, question: str) -> Answer:
     """The same without the show: only the last word matters."""
-    async for event in tell(db, models, question):
+    async for event in tell(db, models, person, question):
         last = event
```

```python change src/archivist/answer.py
 from archivist.sources import Source, gather
+from archivist.tables import Person
 
```

```python change src/archivist/agent.py
-    def __init__(self, db: AsyncSession, models: Models):
+    def __init__(self, db: AsyncSession, models: Models, person: Person):
         self.db = db
         self.models = models
+        self.person = person
         self.sources: list[Source] = []
```

```python change src/archivist/agent.py
-                names = await self.db.scalars(
-                    select(Document.name).where(Document.status == "ready").order_by(Document.name).limit(100)
-                )
-                return "\n".join(names) or "Архив пуст."
+                ready = select(Document.name).where(Document.status == "ready", visible(self.person))
+                return "\n".join(await self.db.scalars(ready.order_by(Document.name).limit(100))) or "Архив пуст."
             case "search", {"question": str(question)} if question.strip():
-                found = await find(self.db, self.models, question[:500], count=4)
+                found = await find(self.db, self.models, self.person, question[:500], count=4)
                 return self.show(await gather(self.db, found))
```

```python change src/archivist/agent.py
-        ready = select(Document).where(Document.name == name, Document.status == "ready")
+        ready = select(Document).where(Document.name == name, Document.status == "ready", visible(self.person))
         document = await self.db.scalar(ready.limit(1))
```

```python change src/archivist/agent.py
-async def dig(db: AsyncSession, models: Models, question: str) -> AsyncIterator[Step | Answer]:
+async def dig(db: AsyncSession, models: Models, person: Person, question: str) -> AsyncIterator[Step | Answer]:
     """The model decides what to look at next. It has a few steps, and then it has to answer."""
-    desk = Desk(db, models)
+    desk = Desk(db, models, person)
     messages: list[Message] = [
```

```python change src/archivist/agent.py
-async def investigate(db: AsyncSession, models: Models, question: str) -> AsyncIterator[Step | str | Answer]:
+async def investigate(
+    db: AsyncSession, models: Models, person: Person, question: str
+) -> AsyncIterator[Step | str | Answer]:
     """The cheap way first. Only when it finds nothing, the agent goes to look around."""
-    async for event in tell(db, models, question):
+    async for event in tell(db, models, person, question):
         if event is not NOTHING:
             yield event
     if event is NOTHING:
-        if await db.scalar(select(exists().where(Document.status == "ready"))):
+        if await db.scalar(select(exists().where(Document.status == "ready", visible(person)))):
             yield Step("Ищу глубже")
-            async for event in dig(db, models, question):
+            async for event in dig(db, models, person, question):
                 yield event
```

```python change src/archivist/agent.py
 from archivist.llm import Call, Message, Models
+from archivist.people import visible
 from archivist.search import find
 from archivist.sources import Source, gather, load_page
-from archivist.tables import Document
+from archivist.tables import Document, Person
 
```

```python change src/archivist/search_routes.py
 from archivist.deps import ModelsDep
+from archivist.people import PersonDep
 from archivist.search import Found, find
```

```python change src/archivist/search_routes.py
-async def search(db: Db, models: ModelsDep, question: str = Query(min_length=1, max_length=500)) -> list[Found]:
+async def search(
+    db: Db, models: ModelsDep, person: PersonDep, question: str = Query(min_length=1, max_length=500)
+) -> list[Found]:
     """Shows what the answer would be made of. The first thing to look at when an answer is strange."""
-    return await find(db, models, question)
+    return await find(db, models, person, question)
```

Разговор теперь тоже чей-то. В нём пересказаны документы, поэтому чужой разговор это та же утечка.

```python change src/archivist/talks.py
-async def open_talk(db: AsyncSession, talk_id: UUID | None) -> tuple[Talk, list[Turn]]:
+async def open_talk(db: AsyncSession, person: Person, talk_id: UUID | None) -> tuple[Talk, list[Turn]]:
     """A new talk, or the old one with its last turns."""
     if talk_id is None:
-        talk = Talk(id=uuid4())
+        talk = Talk(id=uuid4(), person_id=person.id)
         db.add(talk)
         return talk, []
-    talk = await db.get(Talk, talk_id)
+    talk = await db.scalar(select(Talk).where(Talk.id == talk_id, Talk.person_id == person.id))
     if talk is None:
```

```python change src/archivist/talks.py
-from archivist.tables import Talk, Turn
+from archivist.tables import Person, Talk, Turn
 
```

```python change src/archivist/ask_routes.py
-async def find_talk(body: Question, db: Db) -> tuple[Talk, list[Turn]]:
+async def find_talk(body: Question, db: Db, person: PersonDep) -> tuple[Talk, list[Turn]]:
     """Runs before the first byte of the answer, so an unknown talk still gets an honest 404."""
     try:
-        return await open_talk(db, body.talk_id)
+        return await open_talk(db, person, body.talk_id)
     except UnknownTalk:
```

```python change src/archivist/ask_routes.py
 async def ask_archive(
-    body: Question, db: Db, models: ModelsDep, known: Annotated[tuple[Talk, list[Turn]], Depends(find_talk)]
+    body: Question,
+    db: Db,
+    models: ModelsDep,
+    person: PersonDep,
+    known: Annotated[tuple[Talk, list[Turn]], Depends(find_talk)],
 ) -> AsyncIterator[ServerSentEvent]:
```

```python change src/archivist/ask_routes.py
-        async for event in investigate(db, models, clear):
+        async for event in investigate(db, models, person, clear):
```

```python change src/archivist/ask_routes.py
-async def show_talk(talk_id: UUID, db: Db) -> list[TurnView]:
-    turns = await db.scalars(select(Turn).where(Turn.talk_id == talk_id).order_by(Turn.id))
+async def show_talk(talk_id: UUID, db: Db, person: PersonDep) -> list[TurnView]:
+    mine = select(Turn).join(Talk).where(Talk.id == talk_id, Talk.person_id == person.id)
+    turns = await db.scalars(mine.order_by(Turn.id))
```

```python change src/archivist/ask_routes.py
 from archivist.deps import ModelsDep
+from archivist.people import PersonDep
 from archivist.tables import Talk, Turn
```

Инструменты MCP не знают о запросе. Привратник знает человека и кладёт его в `ContextVar`: это переменная, у которой в каждом запросе своё значение.

```python change src/archivist/mcp_door.py
 from contextlib import asynccontextmanager
+from contextvars import ContextVar
 from typing import Annotated
```

```python change src/archivist/mcp_door.py
 from archivist.people import NO_KEY, read_key, recognize
+from archivist.tables import Person
 
 READS = ToolAnnotations(read_only_hint=True, open_world_hint=False)
+asking: ContextVar[Person] = ContextVar("asking")
 
```

```python change src/archivist/mcp_door.py
-        else:
-            await self.door(scope, receive, send)
+            return
+        token = asking.set(person)
+        try:
+            await self.door(scope, receive, send)
+        finally:
+            asking.reset(token)
 
```

```python change src/archivist/mcp_door.py
-            yield Desk(db, app.state.models)
+            yield Desk(db, app.state.models, asking.get())
 
```

```quiz av-q-2105
У `asking` нарочно нет значения по умолчанию. Что случится, если привратника забудут?
- [x] Инструмент упадёт с ошибкой, и ничего не покажет
- [ ] Инструмент покажет только общие документы
- [ ] Инструмент покажет всё
> Когда права неизвестны, правильно закрыться. Значение «по умолчанию» в вопросах доступа однажды станет дырой.
```

## Страница и проверка поиска

```html change src/archivist/web/index.html
         <h1>Архивариус</h1>
+        <label>Команда <input id="team" maxlength="50" placeholder="для всех"></label>
         <label class="button">
```

```javascript change src/archivist/web/app.js
         const body = new FormData();
+        body.append('team', find('team').value);
         body.append('file', file);
```

```javascript change src/archivist/web/app.js
-    for (const {id, name, status, problem} of documents) {
+    for (const {id, name, team, status, problem} of documents) {
         const item = add(list, 'li', status);
-        add(item, 'span', '', name);
+        add(item, 'span', '', team ? `${name} (${team})` : name);
```

```css change src/archivist/web/style.css
 .button { display: block; text-align: center; }
+#team { width: 100%; margin-bottom: .6rem; padding: .4rem .6rem; font: inherit; }
 .button input { position: absolute; opacity: 0; width: 1px; }
```

```python change evals/search.py
 from archivist.search import find
+from archivist.tables import Person
 from evals.archive import open_archive
```

```python change evals/search.py
 COUNT = 5
+EVERYTHING = Person(name="evals", teams=[], keeper=True)
 
```

```python change evals/search.py
-            found = await find(db, app.state.models, case.question, COUNT, ways)
+            found = await find(db, app.state.models, EVERYTHING, case.question, COUNT, ways)
             documents = [item.document for item in found]
```

## Тесты

Человек теперь нужен и тестам, которые зовут поиск напрямую.

```python change tests/test_documents.py
         "name": "rules.md",
+        "team": None,
         "kind": "markdown",
```

```python change tests/conftest.py
 @pytest.fixture
 async def client(enter: Enter) -> AsyncClient:
     return await enter("Иона", keeper=True)
 
 
+@pytest.fixture
+def keeper() -> Person:
+    return Person(name="Иона", teams=[], keeper=True)
+
+
```

```python change tests/conftest.py
-from archivist.tables import Base
+from archivist.tables import Base, Person
 from archivist.worker import Worker
```

```python change tests/test_search.py
-async def test_words_are_found_in_any_form(archive: AsyncClient, worker: Worker, db: AsyncSession):
-    found = await find(db, worker.models, "намордники для собаки", ways=("words",))
+async def test_words_are_found_in_any_form(archive: AsyncClient, worker: Worker, db: AsyncSession, keeper: Person):
+    found = await find(db, worker.models, keeper, "намордники для собаки", ways=("words",))
 
```

```python change tests/test_search.py
-async def test_a_question_need_not_match_every_word(archive: AsyncClient, worker: Worker, db: AsyncSession):
+async def test_a_question_need_not_match_every_word(
+    archive: AsyncClient, worker: Worker, db: AsyncSession, keeper: Person
+):
     question = "Скажите пожалуйста, через сколько дней придут мои деньги?"
 
-    assert (await find(db, worker.models, question, ways=("words",)))[0].document == "refunds.md"
+    assert (await find(db, worker.models, keeper, question, ways=("words",)))[0].document == "refunds.md"
 
```

```python change tests/test_search.py
 from archivist.search import find
+from archivist.tables import Person
 from archivist.worker import Worker
```

```python change tests/test_agent.py
 async def run(db: AsyncSession, models: ScriptedModels, question: str = QUESTION) -> tuple[list[str], Answer]:
-    events = [event async for event in investigate(db, models, question)]
+    keeper = Person(name="Иона", teams=[], keeper=True)
+    events = [event async for event in investigate(db, models, keeper, question)]
```

```python change tests/test_agent.py
 from archivist.llm import Call
+from archivist.tables import Person
 from tests.samples import ScriptedModels
```

```python change tests/test_mcp.py
-async def test_another_assistant_gets_places_and_not_answers(archive: AsyncClient, app: FastAPI):
+async def test_another_assistant_gets_places_and_not_answers(archive: AsyncClient, app: FastAPI, keeper: Person):
+    asking.set(keeper)
     async with Client(app.state.mcp) as assistant:
```

```python change tests/test_mcp.py
 from mcp import Client
 
+from archivist.mcp_door import asking
+from archivist.tables import Person
+
 pytestmark = pytest.mark.anyio
```

```python change tests/test_answer.py
-async def test_the_model_sees_the_rules_the_sources_and_the_question(archive: AsyncClient, db: AsyncSession):
-    models = ScriptedModels("За 24 часа вернут всё [1].")
-
-    await ask(db, models, "Сколько вернут за билет?")
+async def test_the_model_sees_the_rules_the_sources_and_the_question(
+    archive: AsyncClient, db: AsyncSession, keeper: Person
+):
+    models = ScriptedModels("За 24 часа вернут всё [1].")
+
+    await ask(db, models, keeper, "Сколько вернут за билет?")
```

```python change tests/test_answer.py
-async def test_an_empty_archive_costs_nothing(db: AsyncSession):
-    models = ScriptedModels()
-
-    assert (await ask(db, models, "Есть кто живой?")).known is False
+async def test_an_empty_archive_costs_nothing(db: AsyncSession, keeper: Person):
+    models = ScriptedModels()
+
+    assert (await ask(db, models, keeper, "Есть кто живой?")).known is False
```

```python change tests/test_answer.py
-async def test_i_do_not_know_is_an_answer(archive: AsyncClient, db: AsyncSession):
-    answer = await ask(db, ScriptedModels("не знаю."), "Есть ли бассейн?")
+async def test_i_do_not_know_is_an_answer(archive: AsyncClient, db: AsyncSession, keeper: Person):
+    answer = await ask(db, ScriptedModels("не знаю."), keeper, "Есть ли бассейн?")
```

```python change tests/test_answer.py
-async def test_the_model_gets_one_chance_to_correct_itself(archive: AsyncClient, db: AsyncSession):
+async def test_the_model_gets_one_chance_to_correct_itself(archive: AsyncClient, db: AsyncSession, keeper: Person):
```

```python change tests/test_answer.py
-    answer = await ask(db, models, "Сколько стоит место для собаки?")
+    answer = await ask(db, models, keeper, "Сколько стоит место для собаки?")
```

```python change tests/test_answer.py
-async def test_a_second_lie_is_not_shown(archive: AsyncClient, db: AsyncSession):
+async def test_a_second_lie_is_not_shown(archive: AsyncClient, db: AsyncSession, keeper: Person):
```

```python change tests/test_answer.py
-    assert (await ask(db, models, "Сколько стоит место для собаки?")).known is False
+    assert (await ask(db, models, keeper, "Сколько стоит место для собаки?")).known is False
```

```python change tests/test_answer.py
 from archivist.sources import Source
+from archivist.tables import Person
 from tests.samples import ScriptedModels, read_events
```

```python file tests/test_access.py
from random import Random

import pytest
from fastapi import FastAPI
from httpx2 import AsyncClient
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from archivist.search import find
from archivist.tables import Chunk, Document, Person
from archivist.worker import Worker
from tests.conftest import Enter
from tests.samples import read_events

pytestmark = pytest.mark.anyio
SECRET = "# Премии\n\nПремия за спасённый багаж равна 700 монетам."
QUESTION = "Какая премия за спасённый багаж?"


async def tool(client: AsyncClient, name: str, **arguments: object) -> str:
    call = {"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": name, "arguments": arguments}}
    headers = {"Accept": "application/json, text/event-stream", "Host": "localhost:8000"}
    return (await client.post("/mcp/", json=call, headers=headers)).text


async def test_a_document_of_a_team_is_invisible_to_others(client: AsyncClient, enter: Enter, worker: Worker):
    file = {"file": ("bonus.md", SECRET.encode())}
    document = (await client.post("/api/documents", files=file, data={"team": "управление"})).json()
    await worker.run_one()
    page = f"/api/documents/{document['id']}/pages/1"

    for person, sees in [(await enter("Вера", teams=["управление"]), True), (await enter("Рен"), False)]:
        answer = read_events((await person.post("/api/ask", json={"question": QUESTION})).text)[-1][1]["answer"]
        assert answer["known"] is sees
        assert ("700" in str(answer)) is sees
        assert len((await person.get("/api/documents")).json()) == sees
        assert len((await person.get("/api/search", params={"question": QUESTION})).json()) == sees
        assert ((await person.get(page)).status_code == 200) is sees
        assert ("bonus.md" in await tool(person, "list_documents")) is sees
        assert ("700" in await tool(person, "search", question=QUESTION)) is sees
        assert ("700" in await tool(person, "open_page", document="bonus.md", page=1)) is sees


async def test_somebody_elses_talk_is_not_found(archive: AsyncClient, enter: Enter):
    body = {"question": "Сколько стоит провезти собаку?"}
    talk_id = read_events((await archive.post("/api/ask", json=body)).text)[-1][1]["talk_id"]
    stranger = await enter("Рен")

    assert (await stranger.post("/api/ask", json=body | {"talk_id": talk_id})).status_code == 404
    assert (await stranger.get(f"/api/talks/{talk_id}")).json() == []


async def test_teams_keep_the_same_file_apart(client: AsyncClient, app: FastAPI):
    documents = []
    for team in ("кассы", "кассы", "управление"):
        file = {"file": (f"{team}.md", b"Be kind.")}
        documents.append((await client.post("/api/documents", files=file, data={"team": team})).json())

    assert documents[0]["id"] == documents[1]["id"] != documents[2]["id"]
    for document, left in [(documents[0], 1), (documents[2], 0)]:
        await client.delete(f"/api/documents/{document['id']}")
        assert len([path for path in app.state.files.root.rglob("*") if path.is_file()]) == left


async def test_the_index_does_not_stop_at_foreign_chunks(app: FastAPI, db: AsyncSession, worker: Worker):
    random = Random(1)
    [near, far] = await worker.models.embed(["багаж", "совсем другое"])
    for team, name, center, count in [("чужие", "foreign.md", near, 500), (None, "mine.md", far, 10)]:
        document = Document(name=name, team=team, kind="text", size=1, sha256=name, status="ready")
        db.add(document)
        await db.flush()
        for position in range(count):
            vector = [value + random.random() / 100 for value in center]
            place = {"document_id": document.id, "position": position, "page": 1, "heading": ""}
            db.add(Chunk(**place, text=name, embedding=vector))
    await db.commit()
    # A small table is sorted without any index, so the test forbids sorting.
    await db.execute(text("SET LOCAL enable_sort = off"))

    found = await find(db, worker.models, Person(name="Рен", teams=[], keeper=False), "багаж", ways=("meaning",))

    assert {item.document for item in found} == {"mine.md"}
```

Первый тест задаёт один вопрос через **каждую** дверь: ответ, список, поиск, страницу и три инструмента. Последний кладёт пятьсот чужих кусков ближе своих, и без `iterative_scan` он падает.

```python run
PEOPLE = {"Вера": {"управление"}, "Рен": set()}
DOCUMENTS = [("pets.md", None), ("bonus.md", "управление"), ("tickets.md", "кассы")]

def visible(person):
    return [name for name, team in DOCUMENTS if team is None or team in PEOPLE[person]]

for person in PEOPLE:
    print(person, visible(person))
```

```text output
Вера ['pets.md', 'bonus.md']
Рен ['pets.md']
```

```work
Вторая ограда
Спросят: «А если разработчик забудет `visible`?» Честный ответ: «Тест на все двери поймает известные. Для новых есть вторая ограда: в PostgreSQL можно включить защиту строк (RLS), и тогда сама база не отдаст чужое, даже если в запросе ошибка». Объясни, почему начал с одной: RLS требует отдельного пользователя базы и аккуратной настройки соединений. Помощники с доступом к документам чаще всего подводят именно здесь, поэтому на такой разговор стоит вывести самому.
```

## Что запомнить

- Модель не выдаст того, чего не видела: права проверяются до поиска.
- Правило `visible` одно, а тест проходит через все двери.
- Утекают и мелочи: имя документа, чужой разговор, ответ 403, общий отпечаток файла.
