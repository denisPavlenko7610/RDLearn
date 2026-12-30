# Дверь для чужих помощников

У разработчика уже открыт помощник в редакторе. Ему не нужна ещё одна вкладка, ему нужно, чтобы **его** помощник умел заглядывать в твой архив. Для этого есть общий язык, MCP. Инструменты у нас готовы, осталось показать их наружу. Это самая дешёвая новая возможность во всём проекте.

## Архив Горизонта

Дельта прикручена к полу в другом крыле порта и в архив ходить не может. Рен прорубил в стене окошко с тремя кнопками: список, поиск, страница. Кнопки «сжечь» нет, хотя Дельта спрашивала.

## Что отдаём

Чужому помощнику отдаём **источники**, а не готовый ответ. Модель у него своя, и часто сильнее нашей. Пусть отвечает сама, а мы дадим то, чего у неё нет: документы.

```diagram
Помощник в редакторе <actor> | своя модель

Дверь MCP <interface> | три инструмента
Страница <interface> | для людей

Desk <class> | поиск и чтение

PostgreSQL <data> | куски и векторы
---
Помощник в редакторе -> Дверь MCP: search, open_page
Дверь MCP -> Desk
Страница -> Desk: через агента
Desk -> PostgreSQL
---
1. Помощник в редакторе > Дверь MCP: Стандартный протокол, ничего про нас он не знает.
2. Дверь MCP > Desk: Тот же класс, который служит нашему агенту.
3. Desk > PostgreSQL: Один поиск на всех, и чинится он один раз.
> Две двери, одна комната.
```

```quiz av-q-1901
Почему не сделать один инструмент `ask`, который сразу отвечает?
- [x] Ответила бы наша маленькая модель, а чужая сильная только переписала бы его
- [ ] MCP такое запрещает
- [ ] Так было бы слишком быстро
> Можно добавить и его, когда у нас появится то, чего нет у чужой модели. Пока сильная сторона архива это поиск и точные ссылки.
```

## Сервер

```bash
uv add mcp
```

```ini change pyproject.toml
     "fastapi>=0.170",
+    "mcp>=2.4",
     "openai>=3.76",
```

```python file src/archivist/mcp_door.py
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import FastAPI
from mcp.server import MCPServer
from mcp.types import ToolAnnotations
from pydantic import Field

from archivist.agent import Desk
from archivist.llm import Call

READS = ToolAnnotations(read_only_hint=True, open_world_hint=False)


def open_mcp_door(app: FastAPI) -> MCPServer:
    """The same tools that our own agent has, for assistants of other people."""
    mcp = MCPServer(
        "archivist",
        version="1.0.0",
        instructions="Документы архива. Отвечай только по найденному и называй документ и страницу.",
        log_level=None,  # Otherwise it takes over the logs of the whole program.
    )

    @asynccontextmanager
    async def open_desk() -> AsyncIterator[Desk]:
        async with app.state.sessions() as db:
            yield Desk(db, app.state.models)

    @mcp.tool(annotations=READS)
    async def list_documents() -> str:
        """Список документов архива. Начни с него, если непонятно, где искать."""
        async with open_desk() as desk:
            return await desk.use(Call("", "list_documents", {}))

    @mcp.tool(annotations=READS)
    async def search(question: Annotated[str, Field(max_length=500, description="Один короткий вопрос")]) -> str:
        """Поиск по словам и по смыслу. Возвращает отрывки с именем документа и страницей."""
        async with open_desk() as desk:
            return await desk.use(Call("", "search", {"question": question}))

    @mcp.tool(annotations=READS)
    async def open_page(document: str, page: Annotated[int, Field(ge=1)]) -> str:
        """Страница документа целиком, когда найденного отрывка мало."""
        async with open_desk() as desk:
            return await desk.use(Call("", "open_page", {"document": document, "page": page}))

    return mcp
```

```python change src/archivist/main.py
 from archivist.llm import Models, open_models
+from archivist.mcp_door import open_mcp_door
 from archivist.search_routes import router as search
```

```python change src/archivist/main.py
     app.state.files = FileStore(settings.files_dir, settings.max_file_mb * 1024**2)
-    yield
+    async with app.state.mcp.session_manager.run():
+        yield
     await engine.dispose()
```

```python change src/archivist/main.py
         return {"ready": True}
 
+    app.state.mcp = open_mcp_door(app)
+    # Every call stands alone, so any copy of the server can take it.
+    door = app.state.mcp.streamable_http_app(streamable_http_path="/", stateless_http=True, json_response=True)
+    app.mount("/mcp", door)
+
     # The last one: it answers to every address that nobody has taken.
```

```pairs av-q-1902
Соедини строку и её смысл.
read_only_hint=True = помощник не станет спрашивать разрешение на каждый поиск
instructions = чужая модель узнаёт наши правила про ссылки
stateless_http=True = перезапустили сервер, и никто не потерял разговор
session_manager.run() = без этого дверь нарисована, но не открывается
> Подсказка `read_only_hint` это обещание, а не замок. Замок в том, что пишущих инструментов просто нет.
```

```bug av-q-1903
Проверяющий подключил архив и случайно удалил документ. Кто виноват?
---
@mcp.tool()
async def delete_document(document: str) -> str: <-
    """Удаляет документ. Используй осторожно."""
> Слова «используй осторожно» никого не останавливают. То, чего нельзя сделать случайно, не показывают в двери для чтения.
```

## Подключить своего помощника

Команда зависит от программы, а вот смысл один: адрес и имя. Для помощников, которые читают файл с настройками, он выглядит примерно так.

```json
{
    "mcpServers": {
        "archivist": {"type": "http", "url": "http://localhost:8000/mcp/"}
    }
}
```

Теперь спроси в редакторе: «посмотри в archivist, сколько стоит провезти собаку, и назови страницу». Помощник сам выберет `search`.

```python run
calls = [
    ("list_documents", {}),
    ("search", {"question": "цена места для собаки"}),
    ("open_page", {"document": "pets.md", "page": 1}),
]
sizes = {"list_documents": 20, "search": 900, "open_page": 350}
total = 0
for name, arguments in calls:
    total += sizes[name]
    print(f"{name:15} {arguments}  +{sizes[name]} токенов")
print("в чужом контексте занято:", total)
```

```text output
list_documents  {}  +20 токенов
search          {'question': 'цена места для собаки'}  +900 токенов
open_page       {'document': 'pets.md', 'page': 1}  +350 токенов
в чужом контексте занято: 1270
```

Каждый ответ инструмента ложится в **чужой** контекст и чужой счёт. Поэтому поиск возвращает четыре отрывка, а не сорок.

```predict av-q-1904
В архиве 3000 документов, имя в среднем 8 токенов. Сколько токенов займёт список без нашего `limit(100)`?
---
print(3000 * 8)
= 24000
> Чужая модель захлебнулась бы списком имён. У каждого инструмента есть потолок ответа.
```

## Проверка

Клиент из той же библиотеки подключается прямо к серверу, без сети. Дополнительно проверим, что дверь стоит на своём адресе.

```python file tests/test_mcp.py
import pytest
from fastapi import FastAPI
from httpx2 import AsyncClient
from mcp import Client

pytestmark = pytest.mark.anyio


async def test_another_assistant_can_only_read(archive: AsyncClient, app: FastAPI):
    async with Client(app.state.mcp) as assistant:
        tools = (await assistant.list_tools()).tools

    assert {tool.name for tool in tools} == {"list_documents", "search", "open_page"}
    assert all(tool.annotations.read_only_hint for tool in tools)


async def test_another_assistant_gets_places_and_not_answers(archive: AsyncClient, app: FastAPI):
    async with Client(app.state.mcp) as assistant:
        names = (await assistant.call_tool("list_documents", {})).content[0].text
        found = (await assistant.call_tool("search", {"question": "справка от ветеринара"})).content[0].text
        page = (await assistant.call_tool("open_page", {"document": "refunds.md", "page": 1})).content[0].text
        wrong = await assistant.call_tool("open_page", {"document": "refunds.md", "page": 0})

    assert names == "pets.md\nrefunds.md"
    assert '<источник номер="1" документ="pets.md" страница="1"' in found
    assert "касса номер 3" in page
    assert wrong.is_error


async def test_the_door_has_its_address(client: AsyncClient):
    headers = {"Accept": "application/json, text/event-stream", "Host": "localhost:8000"}
    answer = await client.post("/mcp/", headers=headers, json={"jsonrpc": "2.0", "id": 1, "method": "ping"})

    assert answer.headers["content-type"].startswith("application/json")
```

```fill av-q-1905
Дверь слушает только знакомые имена хоста: `localhost` и `127.0.0.1`. Это защита от…
---
attack = "[[страницы в браузере, которая стучится в твой localhost|медленной базы|забытых паролей]]"
> Чужой сайт может подменить имя и заставить твой браузер ходить к локальным сервисам. На своём сервере в список добавим его имя.
```

```order av-q-1906
Расставь, как рассказать о новой двери людям.
1. одна строка: что теперь можно спросить
2. адрес и кусочек настроек
3. пример вопроса и ответа
4. чего дверь не умеет
> Четвёртая строка снимает главный страх: «а он ничего не испортит?»
```

```work
MCP в резюме
Слово появилось в вакансиях быстро, и половина кандидатов видела его только в статьях. У тебя есть сервер, которым пользуется настоящий помощник в редакторе. На собеседовании спросят не про протокол, а про решения: что отдавать, что нет, сколько текста возвращать, кто за это платит. Покажи на экране, как твой редактор отвечает по твоему архиву. Это тридцать секунд, после которых вопросов «а вы правда это делали?» не бывает.
```

## Что запомнить

- Чужому помощнику отдаём источники, а отвечает он своей моделью.
- Дверь и наш агент пользуются одним `Desk`: чинится всё один раз.
- Пишущих инструментов нет, у каждого ответа есть потолок.
