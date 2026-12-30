# Страница, на которой всё видно

Пока Архивариус живёт в командной строке, его оценишь только ты. Сделаем страницу: слева документы и их состояние, справа разговор, у каждой цитаты кнопка, которая открывает место в документе. Обойдёмся одним HTML, одним CSS и сотней строк JavaScript: это проект про помощника, а не про сборку фронтенда.

## Архив Горизонта

Иона два дня слушала, как Архивариус отвечает из трубки. «Умный, — согласилась она. — А показать?» Зоя принесла доску: слева список книг, справа окошко для вопросов, а под каждым ответом закладка. Иона нажала на закладку и впервые улыбнулась.

## Показать страницу документа

Кнопка источника должна открыть **место**, а не весь файл. Дадим серверу умение собрать текст одной страницы из её кусков. Оно ещё дважды пригодится: агенту и другим помощникам.

```python change src/archivist/sources.py
 from archivist.search import Found
-from archivist.tables import Chunk
+from archivist.tables import Chunk, Document
 
```

```python change src/archivist/sources.py
     heading: str
     text: str
 
 
+async def load_page(db: AsyncSession, document: Document, page: int) -> str:
+    """The text of one page as we have read it, or an empty string when there is no such page."""
+    chunks = await db.scalars(
+        select(Chunk).where(Chunk.document_id == document.id, Chunk.page == page).order_by(Chunk.position)
+    )
+    parts, heading = [], ""
+    for chunk in chunks:
+        if chunk.heading != heading:
+            heading = chunk.heading
+            parts.append(heading)
+        parts.append(chunk.text)
+    return "\n\n".join(parts)
+
+
 async def gather(db: AsyncSession, found: list[Found], limit: int = LIMIT) -> list[Source]:
```

```python change src/archivist/documents.py
 from archivist.files import Files, FileStore, FileTooBig
+from archivist.sources import load_page
 from archivist.tables import Document
```

```python change src/archivist/documents.py
     problem: str | None
     created_at: datetime
 
 
+class PageView(BaseModel):
+    document: str
+    page: int
+    text: str
+
+
 async def add_document(db: Db, files: FileStore, name: str, source: BinaryIO) -> tuple[Document, bool]:
```

```python change src/archivist/documents.py
+@router.get("/{document_id}/pages/{page}")
+async def show_page(document_id: UUID, page: int, db: Db) -> PageView:
+    """The place that a source points to."""
+    document = await db.get(Document, document_id)
+    text = await load_page(db, document, page) if document else ""
+    if not text:
+        raise HTTPException(404, "Такой страницы нет")
+    return PageView(document=document.name, page=page, text=text)
+
+
 @router.delete("/{document_id}", status_code=204)
```

```quiz av-q-1701
Мы показываем текст, который **прочитал** Архивариус, а не красивый исходный PDF. Что в этом полезного?
- [x] Сразу видно, если документ прочитался криво: таблица рассыпалась, строки слиплись
- [ ] PDF в браузере показать нельзя
- [ ] Так меньше букв
> Половина загадочных ответов объясняется одним взглядом на прочитанный текст. Ссылку на исходный файл можно добавить рядом.
```

## Каркас страницы

```html file src/archivist/web/index.html
<!doctype html>
<html lang="ru">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Архивариус</title>
    <link rel="stylesheet" href="style.css">
    <script type="module" src="app.js"></script>
</head>
<body>
    <aside>
        <h1>Архивариус</h1>
        <label class="button">
            Добавить документ
            <input id="file" type="file" accept=".md,.txt,.pdf" multiple>
        </label>
        <p id="trouble" role="alert"></p>
        <ul id="documents"></ul>
    </aside>
    <main>
        <div id="talk" aria-live="polite"></div>
        <form id="form">
            <input id="question" name="question" maxlength="500" required autocomplete="off"
                   aria-label="Вопрос" placeholder="Спроси о документах">
            <button>Спросить</button>
        </form>
    </main>
    <dialog id="page">
        <form method="dialog"><button aria-label="Закрыть">×</button></form>
        <h2></h2>
        <p class="text"></p>
    </dialog>
</body>
</html>
```

```pairs av-q-1702
Соедини кусочек разметки и того, кому он помогает.
aria-live="polite" = человек с экранным диктором услышит новый ответ
role="alert" = беда с загрузкой не останется незамеченной
<dialog> = окно с клавишей Esc и правильным фокусом бесплатно
maxlength="500" = сервер всё равно откажет, но человек узнает раньше
> Всё это умеет сам браузер. Библиотека понадобится, когда страниц станет много.
```

```css file src/archivist/web/style.css
:root { color-scheme: light dark; --line: light-dark(#d8d3c8, #3a3f4b); --quiet: light-dark(#6d6a63, #9aa1af); }
* { box-sizing: border-box; }
body {
    margin: 0; height: 100dvh; display: grid; grid-template-columns: 18rem 1fr;
    font: 1rem/1.5 system-ui, sans-serif; background: light-dark(#fbf9f4, #1b1e25);
}
aside { padding: 1rem; border-right: 1px solid var(--line); overflow: auto; }
h1 { font-size: 1.3rem; margin: 0 0 1rem; }
main { display: grid; grid-template-rows: 1fr auto; min-width: 0; min-height: 0; }
#talk { overflow: auto; padding: 1.5rem max(1rem, 50% - 22rem); }
#form { display: flex; gap: .5rem; padding: 1rem max(1rem, 50% - 22rem); border-top: 1px solid var(--line); }
#question { flex: 1; min-width: 0; padding: .6rem .8rem; font: inherit; border: 1px solid var(--line); border-radius: .5rem; }
button, .button {
    padding: .5rem .9rem; font: inherit; cursor: pointer;
    border: 1px solid var(--line); border-radius: .5rem; background: light-dark(#fff, #272b35);
}
.button { display: block; text-align: center; }
.button input { position: absolute; opacity: 0; width: 1px; }
.button:focus-within { outline: 2px solid Highlight; }
#documents { list-style: none; padding: 0; }
#documents li { display: flex; gap: .5rem; align-items: baseline; justify-content: space-between; overflow-wrap: anywhere; }
#documents span { flex: 1; }
#documents small { white-space: nowrap; }
#documents small, .step { color: var(--quiet); }
#documents button { border: 0; background: none; padding: 0 .3rem; }
#trouble { color: light-dark(#a4262c, #ff9a9a); min-height: 1.5rem; margin: .5rem 0; }
.question { font-weight: 600; margin: 1.5rem 0 .3rem; }
.answer { margin: 0; white-space: pre-wrap; }
.draft { color: var(--quiet); }
.place { font-size: .85em; padding: .1rem .45rem; margin-right: .4rem; }
#page { max-width: 42rem; width: calc(100% - 2rem); border: 1px solid var(--line); border-radius: .8rem; }
#page form { float: right; }
#page .text { white-space: pre-wrap; }
@media (max-width: 45rem) {
    body { grid-template-columns: 1fr; grid-template-rows: auto 1fr; }
    aside { border: 0; border-bottom: 1px solid var(--line); max-height: 35dvh; }
}
```

## Прочитать поток

Готовый `EventSource` браузера умеет только `GET`, а у нас вопрос летит в `POST`. Не страшно: событие это несколько строк и пустая строка после них. Прочтём сами.

```python run
stream = [
    'event: step\ndata: {"text": "Ищу"}\n\nevent: wo',
    'rd\ndata: {"text": "Место "}\n\nevent: word\nda',
    'ta: {"text": "стоит"}\n\n',
]
buffer = ""
for piece in stream:
    buffer += piece
    *ready, buffer = buffer.split("\n\n")
    for block in ready:
        print(dict(line.split(": ", 1) for line in block.split("\n")))
print("осталось:", repr(buffer))
```

```text output
{'event': 'step', 'data': '{"text": "Ищу"}'}
{'event': 'word', 'data': '{"text": "Место "}'}
{'event': 'word', 'data': '{"text": "стоит"}'}
осталось: ''
```

Сеть режет поток где попало, даже посреди слова `word`. Поэтому последний, недописанный кусочек остаётся в `buffer` и ждёт продолжения.

```javascript file src/archivist/web/app.js
const find = id => document.getElementById(id);
const [list, talk, trouble] = ['documents', 'talk', 'trouble'].map(find);
let talkId = null;

/** Text goes to the page only through textContent, so a document can never bring its own HTML. */
function add(parent, tag, className, text = '') {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    parent.append(element);
    return element;
}

async function call(path, options) {
    const response = await fetch(path, options);
    if (response.ok) return response;
    const {detail} = await response.json().catch(() => ({}));
    throw new Error(typeof detail === 'string' ? detail : `Сервер ответил ${response.status}`);
}

// Documents

const states = {waiting: 'читаю…', ready: 'готов', failed: 'не прочитан'};

async function showDocuments() {
    const documents = await (await call('/api/documents')).json();
    list.replaceChildren();
    for (const {id, name, status, problem} of documents) {
        const item = add(list, 'li', status);
        add(item, 'span', '', name);
        add(item, 'small', '', states[status]).title = problem ?? '';
        const remove = add(item, 'button', '', '×');
        remove.ariaLabel = `Удалить ${name}`;
        remove.onclick = async () => {
            if (!confirm(`Удалить «${name}» из архива?`)) return;
            await call(`/api/documents/${id}`, {method: 'DELETE'});
            await showDocuments();
        };
    }
    if (documents.some(({status}) => status === 'waiting')) setTimeout(showDocuments, 1500);
}

find('file').onchange = async ({target}) => {
    trouble.textContent = '';
    for (const file of target.files) {
        const body = new FormData();
        body.append('file', file);
        await call('/api/documents', {method: 'POST', body}).catch(error => {
            trouble.textContent = `${file.name}: ${error.message}`;
        });
    }
    target.value = '';
    await showDocuments();
};

// Answers

async function* readEvents(response) {
    let buffer = '';
    for await (const piece of response.body.pipeThrough(new TextDecoderStream())) {
        const blocks = (buffer + piece).split('\n\n');
        buffer = blocks.pop();
        for (const block of blocks) {
            const [, name, data] = /^event: (.*)\ndata: (.*)/.exec(block) ?? [];
            if (name) yield [name, JSON.parse(data)];
        }
    }
}

function showAnswer(paragraph, {text, sources}) {
    paragraph.classList.remove('draft');
    paragraph.textContent = text;
    for (const source of sources) {
        const place = add(paragraph.parentElement, 'button', 'place', `[${source.number}] ${source.document}, с. ${source.page}`);
        place.onclick = () => showPage(source);
    }
}

async function showPage({document_id: id, page}) {
    const {document: name, text} = await (await call(`/api/documents/${id}/pages/${page}`)).json();
    const dialog = find('page');
    dialog.querySelector('h2').textContent = `${name}, страница ${page}`;
    dialog.querySelector('.text').textContent = text;
    dialog.showModal();
}

async function ask(question) {
    const turn = add(talk, 'section', '');
    add(turn, 'p', 'question', question);
    const step = add(turn, 'p', 'step', 'Думаю');
    const answer = add(turn, 'p', 'answer draft');
    turn.scrollIntoView({behavior: 'smooth'});
    let finished = false;
    try {
        const response = await call('/api/ask', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({question, talk_id: talkId}),
        });
        for await (const [name, data] of readEvents(response)) {
            if (name === 'step') step.textContent = data.text;
            if (name === 'word') answer.textContent += data.text;
            if (name === 'error') throw new Error(data.text);
            if (name === 'done') {
                finished = true;
                talkId = data.talk_id;
                showAnswer(answer, data.answer);
            }
        }
        if (!finished) throw new Error('Связь оборвалась. Спроси ещё раз.');
        step.remove();
    } catch (error) {
        answer.remove();
        step.textContent = error.message;
    }
}

find('form').onsubmit = async event => {
    event.preventDefault();
    const [form, input] = [event.target, find('question')];
    const button = form.querySelector('button');
    const question = input.value.trim();
    if (!question || button.disabled) return;
    input.value = '';
    button.disabled = true;
    await ask(question);
    button.disabled = false;
    input.focus();
};

await showDocuments();
```

```bug av-q-1703
В одном документе лежало `<img src=x onerror=…>`, и страница выполнила чужой код. Какая строка впустила?
---
const answer = document.createElement('p');
answer.className = 'answer';
answer.innerHTML = data.text; <-
talk.append(answer);
> Текст ответа приходит из модели, а та читала чужой файл. Всё чужое кладут через `textContent`: браузер покажет буквы, а не выполнит их.
```

```quiz av-q-1704
Связь пропала на середине. Как страница это поймёт?
- [ ] Придёт событие `error`
- [x] Поток кончится, а события `done` не было
- [ ] Никак
> О том, что провод перерезан, по проводу не сообщат. Поэтому у хорошего ответа всегда есть явный конец.
```

## Подключить к серверу

```python change src/archivist/main.py
 from contextlib import asynccontextmanager
+from pathlib import Path
 
 from fastapi import FastAPI, HTTPException
+from fastapi.staticfiles import StaticFiles
 from sqlalchemy import text
```

```python change src/archivist/main.py
 from archivist.search_routes import router as search
 from archivist.settings import Settings
 
+WEB = Path(__file__).parent / "web"
+
```

```python change src/archivist/main.py
         return {"ready": True}
 
+    # The last one: it answers to every address that nobody has taken.
+    app.mount("/", StaticFiles(directory=WEB, html=True))
     return app
```

Теперь нужны две программы: сервер и работник. Открой `http://localhost:8000`, положи оба файла из `examples` и спроси про собаку.

```bash
uv run uvicorn --factory archivist.main:create_app --reload
uv run python -m archivist.worker
```

```fill av-q-1705
Маршруты проверяются сверху вниз. Если `mount("/")` поставить первым, адрес `/api/documents` вернёт…
---
status = [[404|200|201]]
> Папка с файлами заберёт все адреса себе и честно скажет, что файла `api/documents` в ней нет.
```

```python file tests/test_page.py
import pytest
from httpx2 import AsyncClient

pytestmark = pytest.mark.anyio


async def test_the_page_and_its_parts_are_served(client: AsyncClient):
    page = await client.get("/")

    assert page.status_code == 200
    for part in ("style.css", "app.js"):
        assert part in page.text
        assert (await client.get(f"/{part}")).status_code == 200


async def test_a_source_opens_its_page(archive: AsyncClient):
    documents = {item["name"]: item["id"] for item in (await archive.get("/api/documents")).json()}
    address = f"/api/documents/{documents['pets.md']}/pages"

    page = (await archive.get(f"{address}/1")).json()

    assert (page["document"], page["page"]) == ("pets.md", 1)
    assert page["text"].startswith("Животные на борту\n\nДействует с 1 марта.\n\nЖивотные на борту / Собаки и кошки")
    assert (await archive.get(f"{address}/9")).status_code == 404
```

```order av-q-1706
Расставь, что видит человек после вопроса.
1. свой вопрос и слово «Думаю»
2. «Ищу в документах», потом «Читаю: pets.md»
3. серый черновик растёт по словам
4. чёрный проверенный ответ и кнопки источников
> Между первым и последним проходят секунды, но ни одна из них не пустая.
```

```predict av-q-1707
Документ читается 20 секунд, страница спрашивает о нём раз в полторы. Сколько запросов уйдёт?
---
import math
print(math.ceil(20 / 1.5))
= 14
> Четырнадцать крошечных запросов и ни одного, когда ждать нечего. Для одного человека это проще постоянной связи.
```

```work
Первое, что увидят, это не код
Работодатель откроет ссылку раньше, чем репозиторий. За десять секунд должно стать понятно, что это: документы слева, вопрос справа, источник под ответом. Поэтому запиши короткое видео или гифку на двадцать секунд: положил файл, спросил, нажал на источник, спросил то, чего нет, увидел «не нашёл». Поставь её первой строкой README. Последний кадр с честным отказом запоминается сильнее всего.
```

## Что запомнить

- Поток читаем по кусочкам, недописанное ждёт в буфере, конец обозначен явно.
- Чужой текст попадает на страницу только через `textContent`.
- Источник открывает прочитанную страницу: видно и правду, и беды чтения.
