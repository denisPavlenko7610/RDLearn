# Когда одного поиска мало

«Я с собакой 10 кг, сдам билет за 5 часов. Сколько вернут и где поедет собака?» Здесь два вопроса и два документа. Один поиск приносит что-то одно. Человек поискал бы дважды. Дадим модели **инструменты** и позволим ей самой решать, что искать дальше. Но с пределом и только когда простая дорога не справилась.

## Архив Горизонта

Аравинд получил трудную записку. Быстрый помощник принёс один листок и развёл руками. Тогда позвали дотошного: тот сходил в архив три раза, открыл страницу целиком и вернулся с двумя листками. Дотошный медленнее, поэтому его зовут вторым.

## Сначала дешёвая дорога

```diagram
Вопрос <data> | от человека

Простая дорога <step> | один поиск, один ответ

Агент <class> | ищет, читает, снова ищет

Ответ <data> | с источниками
Не знаю <data> | честно
---
Вопрос -> Простая дорога
Простая дорога -> Ответ: хватило
Простая дорога -> Агент: не нашла
Агент -> Ответ
Агент -> Не знаю: предел шагов
---
1. Вопрос > Простая дорога: Так заканчиваются почти все вопросы.
2. Простая дорога > Агент: Только здесь платим больше.
3. Агент > Ответ: Собрал из нескольких мест.
4. Агент > Не знаю: Четыре шага, и хватит.
> Агент это запасной игрок. Выпускаем его, когда основной не справился.
```

```quiz av-q-1801
Почему не отдавать агенту сразу все вопросы?
- [x] На простой вопрос он тратит в несколько раз больше времени и токенов, а ответ тот же
- [ ] Агент глупее
- [ ] Инструменты можно вызвать только раз в день
> «Сколько стоит провезти собаку?» решает один поиск. Дорогой путь нужен дорогим вопросам.
```

## Вызов инструмента за дверью

Модель не запускает код. Она отвечает: «вызови `search` с такими словами», а вызываем **мы** и возвращаем результат. Научим дверь этому виду ответа.

```python change src/archivist/llm.py
+import json
 from collections.abc import AsyncIterator
-from dataclasses import dataclass
-from typing import Protocol
+from dataclasses import dataclass, field
+from typing import Any, Protocol
 
```

```python change src/archivist/llm.py
-type Message = dict[str, str]
+type Message = dict[str, Any]
+
+
+@dataclass(frozen=True)
+class Call:
+    """The model asks us to use a tool. The arguments are its words, so they may be nonsense."""
+
+    id: str
+    name: str
+    arguments: dict[str, Any]
 
 
```

```python change src/archivist/llm.py
     text: str
     input_tokens: int = 0
     output_tokens: int = 0
+    calls: list[Call] = field(default_factory=list)
+
+    def as_message(self) -> Message:
+        """The way back into the conversation: a model must see what it has asked for."""
+        calls = [
+            {
+                "id": call.id,
+                "type": "function",
+                "function": {"name": call.name, "arguments": json.dumps(call.arguments, ensure_ascii=False)},
+            }
+            for call in self.calls
+        ]
+        return {"role": "assistant", "content": self.text} | ({"tool_calls": calls} if calls else {})
 
```

```python change src/archivist/llm.py
-    async def chat(self, messages: list[Message]) -> Reply: ...
+    async def chat(self, messages: list[Message], tools: list[dict] | None = None) -> Reply: ...
 
```

```python change src/archivist/llm.py
-    async def chat(self, messages: list[Message]) -> Reply:
-        answer = await self.client.chat.completions.create(
-            model=self.settings.chat_model, messages=messages, temperature=0
-        )
-        usage = answer.usage
+    async def chat(self, messages: list[Message], tools: list[dict] | None = None) -> Reply:
+        extra = {"tools": tools} if tools else {}
+        answer = await self.client.chat.completions.create(
+            model=self.settings.chat_model, messages=messages, temperature=0, **extra
+        )
+        usage, message = answer.usage, answer.choices[0].message
         return Reply(
-            answer.choices[0].message.content or "",
+            message.content or "",
             usage.prompt_tokens if usage else 0,
             usage.completion_tokens if usage else 0,
+            [read_call(call) for call in message.tool_calls or []],
         )
```

```python change src/archivist/llm.py
+def read_call(call: Any) -> Call:
+    try:
+        arguments = json.loads(call.function.arguments or "{}")
+    except json.JSONDecodeError:
+        arguments = {}
+    return Call(call.id, call.function.name, arguments if isinstance(arguments, dict) else {})
+
+
 def open_models(settings: Settings) -> Models:
```

```bug av-q-1802
Агент по кругу просит один и тот же поиск, будто не видит результата. Чего не хватает в истории?
---
reply = await models.chat(messages, TOOLS)
for call in reply.calls:
    result = await desk.use(call)
    messages.append({"role": "tool", "tool_call_id": call.id, "content": result}) <-
> Перед результатом должна стоять просьба самой модели: `messages.append(reply.as_message())`. Без неё результат ничей, и большинство серверов ответит ошибкой.
```

## Инструменты

Их три, и все только **читают**. Описание инструмента это тоже промпт: модель выбирает по нему.

```python file src/archivist/agent.py
from collections.abc import AsyncIterator
from dataclasses import replace

from sqlalchemy import exists, select
from sqlalchemy.ext.asyncio import AsyncSession

from archivist import prompts
from archivist.answer import NOTHING, Answer, Step, find_problems, read_answer, repair, tell
from archivist.llm import Call, Message, Models
from archivist.search import find
from archivist.sources import Source, gather, load_page
from archivist.tables import Document

MAX_STEPS = 4
MAX_CALLS = 3


def tool(name: str, description: str, **fields: str) -> dict:
    kinds = {
        field: {"type": "integer" if field == "page" else "string", "description": text}
        for field, text in fields.items()
    }
    parameters = {"type": "object", "properties": kinds, "required": list(kinds), "additionalProperties": False}
    return {"type": "function", "function": {"name": name, "description": description, "parameters": parameters}}


TOOLS = [
    tool("list_documents", "Список документов архива. Начни с него, если непонятно, где искать."),
    tool("search", "Поиск по словам и по смыслу. Один вызов на одну тему.", question="Один короткий вопрос"),
    tool("open_page", "Страница документа целиком, когда отрывка мало.", document="Имя документа", page="Номер"),
]


class Desk:
    """Uses the tools for a model and gives every found passage a number that never changes."""

    def __init__(self, db: AsyncSession, models: Models):
        self.db = db
        self.models = models
        self.sources: list[Source] = []

    async def use(self, call: Call) -> str:
        """The answer is always a text: a model can correct a wrong call when it knows what is wrong."""
        match call.name, call.arguments:
            case "list_documents", _:
                names = await self.db.scalars(
                    select(Document.name).where(Document.status == "ready").order_by(Document.name).limit(100)
                )
                return "\n".join(names) or "Архив пуст."
            case "search", {"question": str(question)} if question.strip():
                found = await find(self.db, self.models, question[:500], count=4)
                return self.show(await gather(self.db, found))
            case "open_page", {"document": str(name), "page": int(page)}:
                return self.show(await self.open_page(name, page))
        return f"Так вызвать {call.name} нельзя. Проверь имя инструмента и аргументы."

    async def open_page(self, name: str, page: int) -> list[Source]:
        ready = select(Document).where(Document.name == name, Document.status == "ready")
        document = await self.db.scalar(ready.limit(1))
        text = await load_page(self.db, document, page) if document else ""
        return [Source(1, document.id, document.name, page, "", text)] if text else []

    def show(self, sources: list[Source]) -> str:
        return "\n\n".join(prompts.show_source(self.keep(source)) for source in sources) or "Ничего не нашлось."

    def keep(self, source: Source) -> Source:
        for known in self.sources:
            if (known.document_id, known.page, known.text) == (source.document_id, source.page, source.text):
                return known
        numbered = replace(source, number=len(self.sources) + 1)
        self.sources.append(numbered)
        return numbered


def describe(call: Call) -> str:
    match call.name, call.arguments:
        case "search", {"question": question}:
            return f"Ищу: {question}"
        case "open_page", {"document": document, "page": page}:
            return f"Открываю {document}, страница {page}"
    return "Смотрю список документов"


async def dig(db: AsyncSession, models: Models, question: str) -> AsyncIterator[Step | Answer]:
    """The model decides what to look at next. It has a few steps, and then it has to answer."""
    desk = Desk(db, models)
    messages: list[Message] = [
        {"role": "system", "content": prompts.AGENT},
        {"role": "user", "content": question},
    ]
    for _ in range(MAX_STEPS):
        reply = await models.chat(messages, TOOLS)
        if not reply.calls:
            break
        messages.append(reply.as_message())
        for number, call in enumerate(reply.calls):
            if number < MAX_CALLS:
                yield Step(describe(call)[:200])
                result = await desk.use(call)
            else:
                result = "Слишком много вызовов сразу. Повтори самый нужный."
            messages.append({"role": "tool", "tool_call_id": call.id, "content": result})
    else:
        reply = await models.chat([*messages, {"role": "user", "content": prompts.ENOUGH}])

    text = reply.text
    if problems := find_problems(text, desk.sources, question):
        text = await repair(models, messages, text, problems)
    yield NOTHING if find_problems(text, desk.sources, question) else read_answer(text, desk.sources)


async def investigate(db: AsyncSession, models: Models, question: str) -> AsyncIterator[Step | str | Answer]:
    """The cheap way first. Only when it finds nothing, the agent goes to look around."""
    async for event in tell(db, models, question):
        if event is not NOTHING:
            yield event
    if event is NOTHING:
        if await db.scalar(select(exists().where(Document.status == "ready"))):
            yield Step("Ищу глубже")
            async for event in dig(db, models, question):
                yield event
        else:
            yield NOTHING
```

```pairs av-q-1803
Соедини предел и историю, из-за которой он нужен.
MAX_STEPS = 4 = модель двадцать раз переписывала один и тот же поиск
MAX_CALLS = 3 = за один шаг попросила открыть сорок страниц
question[:500] = в поиск улетела целая страница текста
ENOUGH в конце = шаги кончились, а найденного уже хватало для ответа
> У каждого цикла с моделью есть потолок. Без него счёт узнаёшь утром.
```

Промпт агента отличается от обычного одним: он говорит, **когда остановиться**.

```python change src/archivist/prompts.py
 SOURCE = """\
 <источник номер="{number}" документ="{document}" страница="{page}" раздел="{heading}">
 {text}
 </источник>"""
 
+
+def show_source(source: "Source") -> str:
+    return SOURCE.format(**vars(source))
+
+
+AGENT = (
+    ANSWER
+    + """
+7. Источники находишь сам: разбей вопрос на части и ищи каждую отдельно.
+8. Не нашлось, поищи другими словами. Два раза пусто, значит, в архиве этого нет.
+9. Как только источников хватает, сразу отвечай. Лишние поиски никому не нужны."""
+)
+
+ENOUGH = "Искать больше нельзя. Ответь по тому, что уже нашёл, или напиши: НЕ ЗНАЮ."
+
```

```python change src/archivist/prompts.py
 """Every word that we say to a model. A change of the words is a change of the version."""
 
+from typing import TYPE_CHECKING
+
+if TYPE_CHECKING:
+    from archivist.sources import Source
+
 ANSWER_VERSION = "answer@1"
```

```python change src/archivist/answer.py
-    texts = [prompts.SOURCE.format(**vars(source)) for source in sources]
     return [
         {"role": "system", "content": prompts.ANSWER},
-        {"role": "user", "content": prompts.QUESTION.format(sources="\n\n".join(texts), question=question)},
+        {
+            "role": "user",
+            "content": prompts.QUESTION.format(
+                sources="\n\n".join(map(prompts.show_source, sources)), question=question
+            ),
+        },
     ]
```

```python change src/archivist/ask_routes.py
-from archivist.answer import Answer, Step, tell
+from archivist.agent import investigate
+from archivist.answer import Answer, Step
 from archivist.db import Db
```

```python change src/archivist/ask_routes.py
-        async for event in tell(db, models, clear):
+        async for event in investigate(db, models, clear):
```

```python change src/archivist/fakes.py
-    async def chat(self, messages: list[Message]) -> Reply:
+    async def chat(self, messages: list[Message], tools: list[dict] | None = None) -> Reply:
+        if tools:
+            return Reply("НЕ ЗНАЮ")  # It is not clever enough to use them.
         text = self.reply(messages[-1]["content"])
```

## Цикл на ладони

```python run
def model(seen):
    if "билет" not in seen:
        return ("search", "возврат билета за 5 часов")
    if "собака" not in seen:
        return ("search", "где едет собака 10 кг")
    return ("answer", "Вернут половину [1]. Собака поедет на нижней палубе [2].")

ARCHIVE = {"возврат билета за 5 часов": "билет: вернут половину", "где едет собака 10 кг": "собака: нижняя палуба"}
seen = ""
for step in range(1, 5):
    action, text = model(seen)
    print(step, action, "|", text)
    if action == "answer":
        break
    seen += ARCHIVE[text]
```

```text output
1 search | возврат билета за 5 часов
2 search | где едет собака 10 кг
3 answer | Вернут половину [1]. Собака поедет на нижней палубе [2].
```

```walk
steps = 0
found = False
for _ in range(4):
    steps += 1
    if found:
        break
else:
    print("искать больше нельзя")
print("шагов:", steps)
---
Агенту дано четыре шага, считаем их сами.
> 1-2
На каждом шаге модель либо зовёт инструмент, либо отвечает.
> 3-4
Ответила сама: выходим через `break`, и `else` не сработает.
> 5-6
Ни разу не ответила: цикл дошёл до конца, и сработал `else`. Просим ответить по найденному.
> 7-8
```

```quiz av-q-1804
Модель попросила `open_page` с аргументом `"page": "пятая"`. Что вернёт `Desk.use`?
- [ ] Упадёт с ошибкой, человек увидит «не получилось»
- [x] Текст «так вызвать нельзя», и модель попробует правильно
- [ ] Откроет первую страницу
> Для модели ошибка это тоже подсказка. Молчание или падение отняли бы у неё шанс исправиться.
```

## Проверка

```python change tests/samples.py
     """Answers with the given texts one after another and remembers what it was asked."""
 
-    def __init__(self, *replies: str):
+    def __init__(self, *replies: str | Call):
         self.replies = list(replies)
```

```python change tests/samples.py
-    async def chat(self, messages: list[Message]) -> Reply:
-        self.asked.append(messages)
-        return Reply(self.replies.pop(0), 100, 10)
+    async def chat(self, messages: list[Message], tools: list[dict] | None = None) -> Reply:
+        self.asked.append(list(messages))
+        reply = self.replies.pop(0)
+        return Reply("", 100, 10, [reply]) if isinstance(reply, Call) else Reply(reply, 100, 10)
```

```python change tests/samples.py
-from archivist.llm import Message, Reply
+from archivist.llm import Call, Message, Reply
 
```

```python file tests/test_agent.py
import pytest
from httpx2 import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from archivist.agent import MAX_STEPS, investigate
from archivist.answer import Answer, Step
from archivist.llm import Call
from tests.samples import ScriptedModels

pytestmark = pytest.mark.anyio
QUESTION = "Я с собакой 10 кг, сдам билет за 5 часов. Сколько вернут и где поедет собака?"


def search(question: str) -> Call:
    return Call("1", "search", {"question": question})


async def run(db: AsyncSession, models: ScriptedModels, question: str = QUESTION) -> tuple[list[str], Answer]:
    events = [event async for event in investigate(db, models, question)]
    return [event.text for event in events if isinstance(event, Step)], events[-1]


async def test_the_agent_collects_an_answer_from_two_documents(archive: AsyncClient, db: AsyncSession):
    models = ScriptedModels(
        "НЕ ЗНАЮ",
        search("возврат билета меньше чем за сутки"),
        search("отсек для животных тяжелее 8 кг"),
        "Вернут половину [1]. Собака поедет в отсеке для животных [2].",
    )

    steps, answer = await run(db, models)

    assert steps[-3:] == [
        "Ищу глубже",
        "Ищу: возврат билета меньше чем за сутки",
        "Ищу: отсек для животных тяжелее 8 кг",
    ]
    assert [source.number for source in answer.sources] == [1, 2]
    assert answer.sources[0].document == "refunds.md"


async def test_a_simple_question_never_wakes_the_agent(archive: AsyncClient, db: AsyncSession):
    models = ScriptedModels("Нужна справка от ветеринара [1].")

    steps, answer = await run(db, models, "Какая справка нужна для животного?")

    assert answer.known
    assert "Ищу глубже" not in steps


async def test_the_agent_always_stops(archive: AsyncClient, db: AsyncSession):
    models = ScriptedModels("НЕ ЗНАЮ", *[search("бассейн")] * MAX_STEPS, "НЕ ЗНАЮ")

    _, answer = await run(db, models, "Есть ли бассейн?")

    assert answer.known is False
    assert "Искать больше нельзя" in models.asked[-1][-1]["content"]


async def test_a_wrong_call_is_explained_to_the_model(archive: AsyncClient, db: AsyncSession):
    calls = [Call("1", "open_page", {"document": "pets.md", "page": "пятая"}), Call("2", "delete_all", {})]
    page = Call("3", "open_page", {"document": "pets.md", "page": 1})
    models = ScriptedModels("НЕ ЗНАЮ", *calls, page, "Рептилий не берём [1].")

    _, answer = await run(db, models, "Можно с игуаной?")

    assert "Так вызвать open_page нельзя" in models.asked[2][-1]["content"]
    assert "Так вызвать delete_all нельзя" in models.asked[3][-1]["content"]
    assert (answer.sources[0].document, answer.sources[0].page) == ("pets.md", 1)
```

```fill av-q-1805
У одного и того же отрывка номер не меняется, сколько раз его ни найди. Поэтому метод `keep` сначала…
---
known = next((s for s in self.sources if s.text == source.text), None)
return [[known or self.number(source)|self.number(source)|None]]
> Иначе один абзац был бы и [2], и [5], а человек увидел бы под ответом две одинаковые кнопки.
```

```predict av-q-1806
Простая дорога стоит 2 000 токенов, агент ещё 9 000. Он нужен в каждом десятом вопросе. Сколько токенов в среднем?
---
print(2000 + 9000 // 10)
= 2900
> Отдай агенту всё подряд, и вышло бы девять тысяч на каждый вопрос. Лестница экономит втрое.
```

```order av-q-1807
Агент отвечает плохо. Расставь, что проверить.
1. какие шаги он сделал и в каком порядке
2. что ему вернули инструменты
3. понятно ли описание инструментов
4. хватает ли предела шагов
> Читай разговор модели с инструментами как переписку двух людей. Обычно видно, где они не поняли друг друга.
```

```work
«Почему вы не взяли LangGraph?»
Спросят, если в вакансии он назван. Ответ: «Мой агент это цикл на тридцать строк: четыре шага, три инструмента для чтения, никаких пауз и веток. Граф с сохранением состояния взял бы, когда понадобится ждать человека между шагами, продолжать после перезапуска или вести несколько веток сразу». Так видно, что ты понимаешь, что библиотека даёт, а не только её название. А тот, кто написал цикл сам, разберётся в любой из них за день.
```

## Что запомнить

- Сначала дешёвая дорога, агент только когда она не справилась.
- У цикла есть предел шагов, предел вызовов и последний вопрос «отвечай по найденному».
- Инструменты только читают, а ошибка вызова возвращается модели текстом.
