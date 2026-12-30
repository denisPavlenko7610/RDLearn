# Слова по мере рождения

Модель на обычном компьютере пишет ответ пять-десять секунд. Пустой экран всё это время выглядит поломкой. Отдадим ответ **потоком**: что сейчас происходит, слова по мере рождения и в конце проверенный итог. Главная трудность: проверка идёт в конце, а слова уже на экране.

## Архив Горизонта

Тимур диктует новости по радио по мере поступления. В конце каждого выпуска говорит: «А теперь проверено». Иногда поправляется. Люди привыкли: сначала быстро, потом точно.

## Поток из-за двери

```python change src/archivist/llm.py
-from dataclasses import dataclass
-from typing import Protocol
+from collections.abc import AsyncIterator
+from dataclasses import dataclass
+from typing import Protocol
 
```

```python change src/archivist/llm.py
     async def chat(self, messages: list[Message]) -> Reply: ...
 
+    def stream(self, messages: list[Message]) -> AsyncIterator[str | Reply]:
+        """Words as they are born, and the whole reply at the end."""
+        ...
+
```

```python change src/archivist/llm.py
             usage.prompt_tokens if usage else 0,
             usage.completion_tokens if usage else 0,
         )
 
+    async def stream(self, messages: list[Message]) -> AsyncIterator[str | Reply]:
+        text, usage = "", None
+        chunks = await self.client.chat.completions.create(
+            model=self.settings.chat_model,
+            messages=messages,
+            temperature=0,
+            stream=True,
+            stream_options={"include_usage": True},
+        )
+        # Leaving the block closes the connection, so a model does not write for a person who has left.
+        async with chunks:
+            async for chunk in chunks:
+                usage = chunk.usage or usage
+                if chunk.choices and (piece := chunk.choices[0].delta.content):
+                    text += piece
+                    yield piece
+        yield Reply(text, usage.prompt_tokens if usage else 0, usage.completion_tokens if usage else 0)
+
```

```python change src/archivist/fakes.py
     async def chat(self, messages: list[Message]) -> Reply:
         text = self.reply(messages[-1]["content"])
         return Reply(text, sum(len(message["content"]) for message in messages) // 4, len(text) // 4)
 
+    async def stream(self, messages: list[Message]) -> AsyncIterator[str | Reply]:
+        reply = await self.chat(messages)
+        for word in re.findall(r"\S+\s*", reply.text):
+            yield word
+        yield reply
+
```

```python change src/archivist/fakes.py
 import math
 import re
 import zlib
+from collections.abc import AsyncIterator
 
```

```quiz av-q-1601
Поток заканчивается объектом `Reply`. Зачем, если все слова уже отданы?
- [x] В нём число токенов и целый текст для проверки
- [ ] Чтобы поток не был пустым
- [ ] Так требует Python
> Число токенов приходит последним кусочком. Кто не дочитал поток до конца, тот не узнает, сколько потратил.
```

## Ответ как цепочка событий

Функция `ask` превращается в рассказчика: сообщает шаг, отдаёт слова, а последним отдаёт проверенный `Answer`. Обычный ответ «всё сразу» это просто последнее событие.

```python change src/archivist/answer.py
 import re
+from collections.abc import AsyncIterator
 from dataclasses import dataclass, field
```

```python change src/archivist/answer.py
 NOTHING = Answer("В документах я этого не нашёл. Попробуй спросить другими словами.", known=False)
 
 
+@dataclass(frozen=True)
+class Step:
+    """What is going on while there is nothing to read yet."""
+
+    text: str
+
+
```

```python change src/archivist/answer.py
-async def ask(db: AsyncSession, models: Models, question: str) -> Answer:
-    sources = await gather(db, await find(db, models, question))
-    if not sources:
-        return NOTHING
-    messages = build_messages(question, sources)
-    text = (await models.chat(messages)).text
-    if problems := find_problems(text, sources, question):
-        text = await repair(models, messages, text, problems)
-        if find_problems(text, sources, question):
-            return NOTHING
-    return read_answer(text, sources)
+async def tell(db: AsyncSession, models: Models, question: str) -> AsyncIterator[Step | str | Answer]:
+    """Steps, then the words of a draft, and at the end the checked answer that replaces the draft."""
+    yield Step("Ищу в документах")
+    sources = await gather(db, await find(db, models, question))
+    if not sources:
+        yield NOTHING
+        return
+    names = ", ".join(dict.fromkeys(source.document for source in sources))
+    yield Step(f"Читаю: {names}")
+    messages = build_messages(question, sources)
+    text = ""
+    async for piece in models.stream(messages):
+        if isinstance(piece, str):
+            yield piece
+        else:
+            text = piece.text
+    if problems := find_problems(text, sources, question):
+        yield Step("Проверяю ответ ещё раз")
+        text = await repair(models, messages, text, problems)
+        if find_problems(text, sources, question):
+            yield NOTHING
+            return
+    yield read_answer(text, sources)
+
+
+async def ask(db: AsyncSession, models: Models, question: str) -> Answer:
+    """The same without the show: only the last word matters."""
+    async for event in tell(db, models, question):
+        last = event
+    return last
```

```python run
import asyncio

async def tell(words, checked):
    yield ("шаг", "Ищу в документах")
    for word in words:
        yield ("слово", word)
    yield ("итог", checked)

async def show():
    screen = ""
    async for kind, text in tell(["Место ", "стоит ", "50 ", "монет"], "Место стоит 15 монет [1]"):
        screen = screen + text if kind == "слово" else text if kind == "итог" else screen
        print(f"{kind:6} | {screen}")

asyncio.run(show())
```

```text output
шаг    | 
слово  | Место 
слово  | Место стоит 
слово  | Место стоит 50 
слово  | Место стоит 50 монет
итог   | Место стоит 15 монет [1]
```

Черновик с выдуманным числом мелькнул и заменился проверенным. Пока идёт черновик, страница рисует его **серым**: видно, что это ещё не слово Архивариуса.

```quiz av-q-1602
А если показывать непроверенное нельзя вовсе, например в медицине?
- [ ] Поток там невозможен, и человек смотрит в пустоту
- [x] Показывать только шаги, а текст отдать целиком после проверки
- [ ] Показать мелким шрифтом
> Поток это не только слова. Честные шаги «ищу», «читаю правила», «проверяю» уже снимают тревогу.
```

## Маршрут с событиями

```python change src/archivist/ask_routes.py
+from collections.abc import AsyncIterator
 from uuid import UUID
 
 from fastapi import APIRouter, HTTPException
+from fastapi.sse import EventSourceResponse, ServerSentEvent
 from pydantic import BaseModel, Field
```

```python change src/archivist/ask_routes.py
-from archivist.answer import Answer, ask
+from archivist.answer import Answer, Step, tell
 from archivist.db import Db
```

```python change src/archivist/ask_routes.py
+import logging
 from collections.abc import AsyncIterator
 from uuid import UUID
```

```python change src/archivist/ask_routes.py
 router = APIRouter(prefix="/api", tags=["ask"])
+log = logging.getLogger("archivist.ask")
 
```

```python change src/archivist/ask_routes.py
 class AnswerView(BaseModel):
     talk_id: UUID
     answer: Answer
 
 
+class Text(BaseModel):
+    text: str
+
+
 class TurnView(BaseModel):
```

```python change src/archivist/ask_routes.py
-@router.post("/ask")
-async def ask_archive(body: Question, db: Db, models: ModelsDep) -> AnswerView:
-    try:
-        talk, turns = await open_talk(db, body.talk_id)
-    except UnknownTalk:
-        raise HTTPException(404, "Такого разговора нет") from None
-    clear = await make_clear(models, turns, body.question)
-    answer = await ask(db, models, clear)
-    db.add(remember(talk, body.question, clear, answer))
-    await db.commit()
-    return AnswerView(talk_id=talk.id, answer=answer)
+async def find_talk(body: Question, db: Db) -> tuple[Talk, list[Turn]]:
+    """Runs before the first byte of the answer, so an unknown talk still gets an honest 404."""
+    try:
+        return await open_talk(db, body.talk_id)
+    except UnknownTalk:
+        raise HTTPException(404, "Такого разговора нет") from None
+
+
+@router.post("/ask", response_class=EventSourceResponse)
+async def ask_archive(
+    body: Question, db: Db, models: ModelsDep, known: Annotated[tuple[Talk, list[Turn]], Depends(find_talk)]
+) -> AsyncIterator[ServerSentEvent]:
+    talk, turns = known
+    try:
+        clear = await make_clear(models, turns, body.question)
+        async for event in tell(db, models, clear):
+            if isinstance(event, Step):
+                yield ServerSentEvent(event="step", data=Text(text=event.text))
+            elif isinstance(event, str):
+                yield ServerSentEvent(event="word", data=Text(text=event))
+            else:
+                db.add(remember(talk, body.question, clear, event))
+                await db.commit()
+                yield ServerSentEvent(event="done", data=AnswerView(talk_id=talk.id, answer=event))
+    except Exception:
+        # The status 200 has already gone, so the trouble travels as an event too.
+        log.exception("The answer in the talk %s is broken", talk.id)
+        yield ServerSentEvent(event="error", data=Text(text="Не получилось ответить. Попробуй ещё раз."))
```

```python change src/archivist/ask_routes.py
 import logging
 from collections.abc import AsyncIterator
+from typing import Annotated
 from uuid import UUID
 
-from fastapi import APIRouter, HTTPException
+from fastapi import APIRouter, Depends, HTTPException
 from fastapi.sse import EventSourceResponse, ServerSentEvent
```

```python change src/archivist/ask_routes.py
-from archivist.tables import Turn
+from archivist.tables import Talk, Turn
 from archivist.talks import UnknownTalk, make_clear, open_talk, remember
```

```pairs av-q-1603
Соедини событие и что делает страница.
step = одна строка «Читаю: pets.md»
word = дописывает серый черновик
done = заменяет черновик проверенным текстом и рисует источники
error = убирает черновик и предлагает повторить
> Четыре события и ни одного лишнего. По отсутствию `done` видно, что связь оборвалась.
```

```bug av-q-1604
При неизвестном разговоре страница получает 200 и пустоту вместо 404. Почему?
---
@router.post("/ask", response_class=EventSourceResponse)
async def ask_archive(body: Question, db: Db):
    talk = await open_talk(db, body.talk_id) <-
    yield ServerSentEvent(event="step", data="…")
> В генераторе код начинает работать, когда ответ уже начался, и кода 404 больше не послать. Всё, что может отказать, проверяют заранее, в зависимости.
```

## Проверка потока

Тестам нужен маленький читатель событий. Он же покажет, как просто устроен этот вид ответа.

```python change tests/samples.py
+import json
+
 from archivist.fakes import FakeModels
 from archivist.llm import Message, Reply
```

```python change tests/samples.py
+def read_events(body: str) -> list[tuple[str, dict]]:
+    """Every event is a couple of lines: its name and its data."""
+    events = []
+    for block in body.strip().split("\n\n"):
+        fields = dict(line.split(": ", 1) for line in block.splitlines() if not line.startswith(":"))
+        if fields:
+            events.append((fields["event"], json.loads(fields["data"])))
+    return events
+
+
 def make_pdf(*pages: str) -> bytes:
```

```python change tests/test_talks.py
 async def ask(client: AsyncClient, question: str, talk_id: str | None = None) -> dict:
     answer = await client.post("/api/ask", json={"question": question, "talk_id": talk_id})
     assert answer.status_code == 200, answer.text
-    return answer.json()
+    name, data = read_events(answer.text)[-1]
+    assert name == "done"
+    return data
```

```python change tests/test_talks.py
-from tests.samples import ScriptedModels
+from tests.samples import ScriptedModels, read_events
 
```

```python change tests/test_answer.py
 async def test_an_answer_shows_the_place_it_comes_from(archive: AsyncClient):
-    answer = (await archive.post("/api/ask", json={"question": "Сколько стоит провезти собаку?"})).json()
+    body = {"question": "Сколько стоит провезти собаку?"}
+    events = read_events((await archive.post("/api/ask", json=body)).text)
 
-    answer = answer["answer"]
+    names = [name for name, _ in events]
+    assert names[:2] == ["step", "step"]
+    assert set(names[2:-1]) == {"word"}
+    assert names[-1] == "done"
+    answer = events[-1][1]["answer"]
+    assert "".join(data["text"] for name, data in events if name == "word") == answer["text"]
     assert answer["known"] is True
```

```python change tests/test_answer.py
+async def test_a_broken_model_is_reported_as_an_event(archive: AsyncClient, app: FastAPI):
+    app.state.models = ScriptedModels()
+
+    events = read_events((await archive.post("/api/ask", json={"question": "Можно с собакой?"})).text)
+
+    assert events[-1][0] == "error"
+    assert "pop" not in events[-1][1]["text"]
+
+
 async def test_the_model_sees_the_rules_the_sources_and_the_question(archive: AsyncClient, db: AsyncSession):
```

```python change tests/test_answer.py
 import pytest
+from fastapi import FastAPI
 from httpx2 import AsyncClient
```

```python change tests/test_answer.py
-from tests.samples import ScriptedModels
+from tests.samples import ScriptedModels, read_events
 
```

```predict av-q-1605
Ответ пишется 8 секунд, первое слово через 0,7. Какую часть времени человек смотрит в пустоту?
---
print(f"{0.7 / 8:.0%}")
= 9%
> Было сто процентов. Модель та же, компьютер тот же, поменялся только порядок доставки.
```

```fill av-q-1606
Человек закрыл вкладку на втором слове. Что остановит модель?
---
[[async with chunks|if chunks|for chunks]]:
    async for chunk in chunks: ...
> FastAPI закроет генератор, выход из блока закроет соединение с моделью, и она перестанет писать для пустой комнаты.
```

```order av-q-1607
Расставь жизнь одного ответа.
1. зависимость нашла разговор или ответила 404
2. шаги: ищу, читаю
3. слова черновика
4. проверка, иногда исправление
5. запись в базу и событие done
> Записываем только итог. Оборванный ответ в историю не попадёт.
```

```work
Подумай, что человек прочтёт раньше проверки
Честный разговор на ревью: «За три секунды до проверки человек уже видит неверную цену. Это допустимо?» Для справочной да, если черновик выглядит черновиком. Для денег нет, там показываем только шаги. Принеси это решение сам, вместе с причиной, и запиши в README одной строкой. Команды ценят тех, кто видит такую мелочь раньше юристов.
```

## Что запомнить

- Поток это шаги, слова черновика и проверенный итог, который его заменяет.
- Всё, что может отказать, проверяем до первого байта, остальное приходит событием.
- Ушёл человек, закрылась и связь с моделью.
