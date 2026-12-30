# Принять файл

Документ попадает в архив через загрузку. Кажется, что тут делать нечего: принял и сохранил. На деле именно здесь приходят файл на гигабайт, один и тот же договор пять раз и имя `../../.env`. Разберёмся с ними у входа.

## Архив Горизонта

Лада носит бумаги в архив. Иона поставила у двери весы, штамп и список. Весы, чтобы никто не принёс шкаф. Штамп, чтобы узнавать, что уже приносили. А список, чтобы папка «Правила новые последние точно» получила нормальное имя.

## Отпечаток вместо имени

На диске файл хранится под **отпечатком** своего содержимого, SHA-256. Одинаковые файлы дают одинаковый отпечаток, поэтому повтор виден сразу. А имя, которое придумал человек, лежит в базе и до диска не доходит.

```python run
import hashlib

files = {"Правила.md": b"dogs", "Правила (1).md": b"dogs", "../../.env": b"cats"}
for name, content in files.items():
    print(name.ljust(16), hashlib.sha256(content).hexdigest()[:12])
```

```text output
Правила.md       23bcd2d83d4c
Правила (1).md   23bcd2d83d4c
../../.env       d936608baaac
```

```quiz av-q-401
Чем хорош отпечаток вместо имени на диске?
- [x] Повторы видны, а имя с `../` никогда не станет путём
- [ ] Отпечаток короче имени
- [ ] Так файлы открываются быстрее
> Одно решение закрыло две беды. Такие и стоит искать.
```

```python file src/archivist/files.py
import hashlib
from dataclasses import dataclass
from pathlib import Path
from tempfile import NamedTemporaryFile
from typing import Annotated, BinaryIO

from fastapi import Depends, Request

PIECE = 1024 * 1024


class FileTooBig(Exception):
    pass


@dataclass(frozen=True)
class SavedFile:
    sha256: str
    size: int


class FileStore:
    """Keeps the originals under the fingerprint of their content, so the same file is kept once."""

    def __init__(self, root: Path, max_bytes: int):
        self.root = root
        self.max_bytes = max_bytes

    def path(self, sha256: str) -> Path:
        return self.root / sha256[:2] / sha256

    def save(self, source: BinaryIO) -> SavedFile:
        """Copies piece by piece: a file of a gigabyte must not visit the memory of the server."""
        self.root.mkdir(parents=True, exist_ok=True)
        digest, size = hashlib.sha256(), 0
        with NamedTemporaryFile(dir=self.root, delete=False) as target:
            temporary = Path(target.name)
            try:
                while piece := source.read(PIECE):
                    size += len(piece)
                    if size > self.max_bytes:
                        raise FileTooBig
                    digest.update(piece)
                    target.write(piece)
            except BaseException:
                target.close()
                temporary.unlink(missing_ok=True)
                raise
        saved = SavedFile(digest.hexdigest(), size)
        self.path(saved.sha256).parent.mkdir(exist_ok=True)
        temporary.replace(self.path(saved.sha256))
        return saved

    def remove(self, sha256: str) -> None:
        self.path(sha256).unlink(missing_ok=True)


def get_files(request: Request) -> FileStore:
    return request.app.state.files


Files = Annotated[FileStore, Depends(get_files)]
```

Сначала пишем во временный файл, потом **переименовываем**. Переименование происходит разом: либо файл целиком на месте, либо его нет. Половинки не бывает, даже если выключить свет.

```bug av-q-402
Работник иногда читает половину документа. Какая строка виновата?
---
target = open(store.path(sha256), "wb") <-
for piece in pieces:
    target.write(piece)
target.close()
> Файл виден всем с первой секунды записи. Временное имя и переименование в конце прячут недописанное.
```

## Маршруты

```python file src/archivist/documents.py
from datetime import datetime
from pathlib import PureWindowsPath
from typing import BinaryIO
from uuid import UUID

from fastapi import APIRouter, HTTPException, Response, UploadFile
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, ConfigDict
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert

from archivist.db import Db
from archivist.files import Files, FileStore, FileTooBig
from archivist.tables import Document

KINDS = {".md": "markdown", ".txt": "text", ".pdf": "pdf"}

router = APIRouter(prefix="/api/documents", tags=["documents"])


class UnknownKind(Exception):
    pass


class DocumentView(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    kind: str
    size: int
    status: str
    problem: str | None
    created_at: datetime


async def add_document(db: Db, files: FileStore, name: str, source: BinaryIO) -> tuple[Document, bool]:
    """Returns the document and whether it is new: the same content is kept once."""
    # A Windows path understands both kinds of slashes.
    name = PureWindowsPath(name).name
    kind = KINDS.get(PureWindowsPath(name).suffix.lower())
    if kind is None:
        raise UnknownKind
    saved = await run_in_threadpool(files.save, source)
    added = await db.scalar(
        insert(Document)
        .values(name=name, kind=kind, size=saved.size, sha256=saved.sha256)
        .on_conflict_do_nothing(index_elements=[Document.sha256])
        .returning(Document)
    )
    await db.commit()
    known = select(Document).where(Document.sha256 == saved.sha256)
    return added or (await db.scalars(known)).one(), added is not None


@router.post("", status_code=201)
async def upload(file: UploadFile, db: Db, files: Files, response: Response) -> DocumentView:
    try:
        document, is_new = await add_document(db, files, file.filename or "", file.file)
    except UnknownKind:
        raise HTTPException(415, f"Подойдут файлы: {', '.join(KINDS)}") from None
    except FileTooBig:
        raise HTTPException(413, f"Файл больше {files.max_bytes // 1024**2} МБ") from None
    if not is_new:
        response.status_code = 200
    return DocumentView.model_validate(document)


@router.get("")
async def show_all(db: Db) -> list[DocumentView]:
    documents = await db.scalars(select(Document).order_by(Document.created_at.desc(), Document.id))
    return [DocumentView.model_validate(document) for document in documents]


@router.delete("/{document_id}", status_code=204)
async def remove(document_id: UUID, db: Db, files: Files) -> None:
    document = await db.get(Document, document_id)
    if document is None:
        raise HTTPException(404, "Такого документа нет")
    await db.delete(document)
    await db.commit()
    await run_in_threadpool(files.remove, document.sha256)
```

Сама работа живёт в `add_document`, а маршрут только переводит её беды на язык HTTP. Скоро ту же функцию позовёт загрузчик примеров, которому никакой HTTP не нужен.

```pairs av-q-403
Соедини приём и беду, от которой он спасает.
on_conflict_do_nothing = двое загрузили одно и то же в одну секунду
run_in_threadpool = запись на диск остановила бы всех остальных людей
Сначала commit, потом удалить файл = запись есть, а файла уже нет
PureWindowsPath(...).name = имя «..\\..\\secret.md» с чужого компьютера
> Для второй строки есть и правило ruff: группа ASYNC ловит медленные вызовы внутри `async def`.
```

```quiz av-q-404
Повторная загрузка возвращает 200 и тот же документ, а не ошибку. Почему так?
- [x] Человек хотел, чтобы документ был в архиве. Он там есть, значит, всё хорошо
- [ ] Ошибку сложнее написать
- [ ] Код 409 запрещён
> Повторить загрузку безопасно. Это свойство ещё пригодится, когда связь оборвётся на середине.
```

Подключим к приложению. Библиотеке для форм нужен маленький помощник: `uv add python-multipart`.

```ini change pyproject.toml
     "pydantic-settings>=2.16",
+    "python-multipart>=0.0.37",
     "sqlalchemy[asyncio]>=2.1",
```

```python change src/archivist/main.py
 from archivist.db import Db
+from archivist.documents import router as documents
+from archivist.files import FileStore
 from archivist.settings import Settings
```

```python change src/archivist/main.py
 async def lifespan(app: FastAPI) -> AsyncIterator[None]:
-    engine = create_async_engine(app.state.settings.database_url, pool_pre_ping=True)
+    settings = app.state.settings
+    engine = create_async_engine(settings.database_url, pool_pre_ping=True)
     app.state.sessions = async_sessionmaker(engine, expire_on_commit=False)
+    app.state.files = FileStore(settings.files_dir, settings.max_file_mb * 1024**2)
     yield
```

```python change src/archivist/main.py
     app.state.settings = settings or Settings()
+    app.include_router(documents)
 
```

## Проверить всё неприятное

```python file tests/test_documents.py
import pytest
from fastapi import FastAPI
from httpx2 import AsyncClient, Response

pytestmark = pytest.mark.anyio


async def upload(client: AsyncClient, name: str = "rules.md", content: bytes = b"# Rules\n\nBe kind.") -> Response:
    return await client.post("/api/documents", files={"file": (name, content)})


async def test_a_new_document_waits_for_reading(client: AsyncClient):
    answer = await upload(client)

    assert answer.status_code == 201
    assert answer.json() | {"id": "", "created_at": ""} == {
        "id": "",
        "name": "rules.md",
        "kind": "markdown",
        "size": 17,
        "status": "waiting",
        "problem": None,
        "created_at": "",
    }


async def test_the_same_content_is_kept_once(client: AsyncClient):
    first, second = await upload(client), await upload(client, name="copy.md")

    assert (first.status_code, second.status_code) == (201, 200)
    assert first.json()["id"] == second.json()["id"]
    assert len((await client.get("/api/documents")).json()) == 1


async def test_a_name_never_becomes_a_path(client: AsyncClient):
    assert (await upload(client, name="..\\..\\/secret.md")).json()["name"] == "secret.md"


async def test_strange_kinds_and_giants_are_refused(client: AsyncClient, app: FastAPI):
    app.state.files.max_bytes = 10

    assert (await upload(client, name="cat.gif")).status_code == 415
    assert (await upload(client, content=b"a" * 11)).status_code == 413
    assert list(app.state.files.root.iterdir()) == []


async def test_a_removed_document_leaves_the_disk(client: AsyncClient, app: FastAPI):
    document = (await upload(client)).json()

    assert (await client.delete(f"/api/documents/{document['id']}")).status_code == 204
    assert (await client.delete(f"/api/documents/{document['id']}")).status_code == 404
    assert [path for path in app.state.files.root.rglob("*") if path.is_file()] == []
```

```predict av-q-405
Предел 20 МБ, пришёл файл на 1 ГБ. Сколько мегабайт сервер успеет записать на диск?
---
limit, piece, written = 20, 1, 0
while written <= limit:
    written += piece
    if written > limit:
        break
print(written - piece)
= 20
> И сразу сотрёт. Поэтому считают на ходу, а не верят заголовку с размером: его пишет сам отправитель.
```

```fill av-q-406
Кто решает, что перед нами: картинка, документ или вирус с именем `rules.pdf`?
---
trust = "[[содержимое|имя|размер]]"
> По имени выбираем читателя, а он откроет файл и скажет, если внутри другое. Это следующий урок.
```

```work
Вход в систему самое скучное и самое атакуемое место
Любая форма загрузки однажды увидит гигантский файл, пустой файл, имя из четырёхсот символов и архив, который распаковывается в терабайт. На ревью ищут три вещи: предел размера считается на ходу, имя не попадает в путь, вид файла из списка разрешённых. Все три у тебя есть, и на каждую есть тест. Скажи об этом сам, не дожидаясь вопроса.
```

## Что запомнить

- Файл хранится под отпечатком, имя живёт в базе.
- Пишем во временный и переименовываем, предел считаем на ходу.
- Повторная загрузка не ошибка, а тот же документ.
