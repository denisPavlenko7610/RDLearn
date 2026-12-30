# Сломать нарочно

Модель однажды не ответит. Работник однажды умрёт на середине документа. Лучше увидеть это сейчас, по своей воле, чем ночью по чужой. Устроим учения: ломаем по одной вещи, смотрим, что видит человек, и чиним то, за что стыдно.

## Архив Горизонта

Дельта предложила учения. Сначала выключили свет, потом увели переводчика, потом впустили сразу сто человек. Архивариус терял голос, но каждый раз показывал рукой: «Вот нужная страница, прочти сам». Иона решила, что это и есть хорошее воспитание.

## Что бывает и что должно быть

```diagram
Нет модели <data> | самое частое
Работник умер <data> | посреди документа
Нет базы <data> | редко, но больно
Толпа <data> | все сразу

Места без ответа <step> | поиск по словам
Другой работник <step> | через пять минут
Не готов <step> | 503 и ожидание
Очередь <step> | «жду очереди»
---
Нет модели -> Места без ответа
Работник умер -> Другой работник
Нет базы -> Не готов
Толпа -> Очередь
---
1. Нет модели > Места без ответа: Напишем сегодня.
2. Работник умер > Другой работник: Уже умеем: аренда документа из седьмого урока.
3. Нет базы > Не готов: Уже умеем: `/readyz`.
4. Толпа > Очередь: Уже умеем, осталось измерить.
> У каждой беды есть ответ. Нет ответа, значит, его придумает дежурный в три часа ночи.
```

```quiz av-q-2901
Модель лежит уже час. Что полезнее всего для человека?
- [ ] «Ошибка 500»
- [ ] Крутящийся кружок
- [x] «Модель не отвечает, вот места в документах, где об этом написано»
> Половина пользы архива это поиск, и модель для него не обязательна. Отказала часть, пусть остальное работает.
```

## Модель не отвечает

Сначала пусть дверь к моделям говорит об этом **одним** словом. Остальной код не должен знать про ошибки чужой библиотеки.

```python change src/archivist/llm.py
+class ModelsDown(Exception):
+    """The models do not answer. It is not our mistake, and it will pass."""
+
+
+@contextmanager
+def reaching() -> Iterator[None]:
+    """The rest of the program must not know the errors of somebody's library."""
+    try:
+        yield
+    except (APIConnectionError, InternalServerError, RateLimitError) as error:
+        raise ModelsDown(str(error)) from error
+
+
 class RemoteModels:
```

```python change src/archivist/llm.py
-from openai import AsyncOpenAI
+from openai import APIConnectionError, AsyncOpenAI, InternalServerError, RateLimitError
 
```

```python change src/archivist/llm.py
 import json
-from collections.abc import AsyncIterator
+from collections.abc import AsyncIterator, Iterator
+from contextlib import contextmanager
 from dataclasses import dataclass, field
```

```python change src/archivist/llm.py
         for start in range(0, len(texts), BATCH):
-            answer = await self.client.embeddings.create(
-                model=self.settings.embedding_model, input=texts[start : start + BATCH], encoding_format="float"
-            )
+            with reaching():
+                answer = await self.client.embeddings.create(
+                    model=self.settings.embedding_model, input=texts[start : start + BATCH], encoding_format="float"
+                )
             vectors += [item.embedding for item in sorted(answer.data, key=lambda item: item.index)]
```

```python change src/archivist/llm.py
         extra = {"tools": tools} if tools else {}
-        answer = await self.client.chat.completions.create(messages=messages, **self.rules, **extra)
+        with reaching():
+            answer = await self.client.chat.completions.create(messages=messages, **self.rules, **extra)
         usage, message = answer.usage, answer.choices[0].message
```

```python change src/archivist/llm.py
         text, usage = "", None
-        chunks = await self.client.chat.completions.create(
-            messages=messages, stream=True, stream_options={"include_usage": True}, **self.rules
-        )
+        with reaching():
+            chunks = await self.client.chat.completions.create(
+                messages=messages, stream=True, stream_options={"include_usage": True}, **self.rules
+            )
         # Leaving the block closes the connection, so a model does not write for a person who has left.
```

Поиск без вектора умеет только по словам. Пусть так и делает.

```python change src/archivist/search.py
-from archivist.llm import Models
-from archivist.tables import Person
+from archivist.llm import Models, ModelsDown
+from archivist.tables import EMBEDDING_SIZE, Person
 
```

```python change src/archivist/search.py
-    """Looks only at the documents that this person may see."""
-    [vector] = await models.embed([question])
+    """Looks only at the documents that this person may see. Words can be found without any model."""
+    try:
+        [vector] = await models.embed([question])
+    except ModelsDown:
+        ways, vector = ("words",), [1.0] + [0.0] * (EMBEDDING_SIZE - 1)
     query = text(QUERY.format(ways=") UNION ALL (".join(WAYS[way] for way in ways)))
```

А ответ превращается в список мест.

```python change src/archivist/answer.py
 NOTHING = Answer("В документах я этого не нашёл. Попробуй спросить другими словами.", known=False)
+ONLY_PLACES = "Модель сейчас не отвечает, поэтому ответа нет. Но вот места в документах, где это может быть."
 
```

```python change src/archivist/answer.py
     messages = build_messages(question, sources)
-    text = ""
-    async for piece in models.stream(messages):
-        if isinstance(piece, str):
-            yield piece
-        else:
-            text = piece.text
-    if problems := find_problems(text, sources, question):
-        yield Step("Проверяю ответ ещё раз")
-        text = await repair(models, messages, text, problems)
-        if find_problems(text, sources, question):
-            yield NOTHING
-            return
-    yield read_answer(text, sources)
+    text = ""
+    try:
+        async for piece in models.stream(messages):
+            if isinstance(piece, str):
+                yield piece
+            else:
+                text = piece.text
+        if problems := find_problems(text, sources, question):
+            yield Step("Проверяю ответ ещё раз")
+            text = await repair(models, messages, text, problems)
+    except ModelsDown:
+        yield Answer(ONLY_PLACES, known=False, sources=sources[:3])
+        return
+    yield NOTHING if find_problems(text, sources, question) else read_answer(text, sources)
```

```python change src/archivist/answer.py
-from archivist.llm import Message, Models
+from archivist.llm import Message, Models, ModelsDown
 from archivist.search import find
```

```python change src/archivist/talks.py
     content = f"Разговор:\n{said}\n\nНовый вопрос: {question}"
-    reply = await models.chat([{"role": "system", "content": prompts.REWRITE}, {"role": "user", "content": content}])
-    clear = reply.text.strip()
+    messages = [{"role": "system", "content": prompts.REWRITE}, {"role": "user", "content": content}]
+    try:
+        clear = (await models.chat(messages)).text.strip()
+    except ModelsDown:
+        return question
     return clear if 0 < len(clear) <= 500 else question
```

```python change src/archivist/talks.py
-from archivist.llm import Models
+from archivist.llm import Models, ModelsDown
 from archivist.tables import Person, Talk, Turn
```

```bug av-q-2902
Архив «честно не знает» ни одного ответа, а в журнале пусто. Кто спрятал беду?
---
try:
    reply = await models.chat(messages)
except Exception: <-
    return NOTHING
> Поймали всё подряд и выдали отказ модели за отсутствие ответа. Ловят точную ошибку и говорят о ней **другими** словами, чем «не нашёл».
```

```quiz av-q-2903
Работник получил `ModelsDown` на середине документа. Что с ним будет?
- [x] Попробует снова через минуту, потом позже, и только после трёх раз сдастся
- [ ] Документ пропадёт
- [ ] Работник остановится навсегда
> Так он устроен с седьмого урока. А если модели не было весь день, документы станут «не прочитаны», и хранитель увидит это в списке.
```

## Толпа

Проверим числами, а не верой. Двадцать человек спрашивают без остановки, и мы засекаем главное: когда пришло **первое слово**.

```python file evals/load.py
"""A crowd that asks at the same time: uv run python -m evals.load http://localhost:8000 arv_… --people 20"""

import argparse
import asyncio
from collections import Counter
from statistics import quantiles
from time import perf_counter

from httpx2 import AsyncClient, Limits

from evals.cases import read_cases


async def ask(client: AsyncClient, question: str) -> tuple[str, float, float]:
    """Returns how it ended, and the seconds before the first word and before the end."""
    started, first = perf_counter(), 0.0
    async with client.stream("POST", "/api/ask", json={"question": question}) as answer:
        if answer.status_code != 200:
            return str(answer.status_code), 0, 0
        event = ""
        async for line in answer.aiter_lines():
            if line.startswith("event: "):
                event = line.removeprefix("event: ")
                if event in ("word", "done") and not first:
                    first = perf_counter() - started
    return event, first, perf_counter() - started


async def person(client: AsyncClient, number: int, until: float, results: list) -> None:
    questions = [case.question for case in read_cases()]
    while perf_counter() < until:
        results.append(await ask(client, questions[number % len(questions)]))
        number += 1


def show(name: str, seconds: list[float]) -> None:
    cuts = quantiles(seconds, n=100)
    print(f"{name:14} обычно {cuts[49]:.2f} с, невезучие {cuts[94]:.2f} с")


async def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("address")
    parser.add_argument("key")
    parser.add_argument("--people", type=int, default=20)
    parser.add_argument("--seconds", type=int, default=20)
    options = parser.parse_args()
    results: list[tuple[str, float, float]] = []
    headers = {"Authorization": f"Bearer {options.key}"}
    limits = Limits(max_connections=options.people)
    async with AsyncClient(base_url=options.address, headers=headers, timeout=180, limits=limits) as client:
        until = perf_counter() + options.seconds
        await asyncio.gather(*[person(client, number, until, results) for number in range(options.people)])
    print(dict(Counter(end for end, _, _ in results)), f"{len(results) / options.seconds:.1f} ответов в секунду")
    done = [result for result in results if result[0] == "done"]
    show("первое слово", [first for _, first, _ in done])
    show("весь ответ", [total for _, _, total in done])


if __name__ == "__main__":
    asyncio.run(main())
```

Для такого опыта подними дневной предел: `ARCHIVIST_DAILY_QUESTIONS=100000` и `ARCHIVIST_DAILY_TOKENS=100000000`. Мы запускали с ненастоящей моделью на одном сервере, и это время **без** модели: всё, что добавляет Архивариус.

```bash
uv run python -m evals.load http://localhost:8000 arv_… --people 20
{'done': 643} 80.4 ответов в секунду
первое слово   обычно 0.21 с, невезучие 0.26 с
весь ответ     обычно 0.25 с, невезучие 0.30 с
```

```predict av-q-2904
Мест у модели четыре, ответ занимает 9 секунд, пришли 20 человек. Сколько ждёт последний, пока начнут отвечать ему?
---
places, seconds, people = 4, 9, 20
print((people - 1) // places * seconds)
= 36
> Поэтому «жду очереди» честнее молчания. А в отчёте смотрят на невезучих: обычный человек и так доволен.
```

```order av-q-2905
Расставь учения от безопасных к страшным.
1. остановить модель и задать вопрос
2. убить работника посреди большого файла
3. остановить базу на минуту
4. восстановить архив из копии на чистом сервере
> Каждое записывают в две строки: что сделали и что увидел человек. Через год эти записи спасут чей-то вечер.
```

## Проверка

```python file tests/test_failures.py
from collections.abc import AsyncIterator

import httpx2
import pytest
from fastapi import FastAPI
from httpx2 import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from archivist.llm import Message, ModelsDown, Reply
from archivist.tables import Document
from archivist.worker import Worker
from tests.samples import read_events
from tests.test_llm import connect

pytestmark = pytest.mark.anyio


class DeadModels:
    async def embed(self, texts: list[str]) -> list[list[float]]:
        raise ModelsDown

    async def chat(self, messages: list[Message], tools: list[dict] | None = None) -> Reply:
        raise ModelsDown

    async def stream(self, messages: list[Message]) -> AsyncIterator[str | Reply]:
        raise ModelsDown
        yield


async def test_without_a_model_people_still_see_the_places(archive: AsyncClient, app: FastAPI):
    app.state.models = DeadModels()

    for body in ({"question": "Когда собаке нужен намордник?"}, {"question": "А кошке нужен намордник?"}):
        name, data = read_events((await archive.post("/api/ask", json=body)).text)[-1]

        assert name == "done"
        assert data["answer"]["known"] is False
        assert "Модель сейчас не отвечает" in data["answer"]["text"]
        assert data["answer"]["sources"][0]["document"] == "pets.md"


async def test_a_document_waits_until_the_model_is_back(client: AsyncClient, app: FastAPI, db: AsyncSession):
    await client.post("/api/documents", files={"file": ("rules.md", b"Be kind.")})

    await Worker(app.state.sessions, app.state.files, DeadModels()).run_one()

    document = (await db.scalars(select(Document))).one()
    assert (document.status, document.tries, document.problem) == ("waiting", 1, None)
    assert document.next_try_at > document.created_at


@pytest.mark.parametrize("status", [429, 500, 503])
async def test_the_door_speaks_our_language(status: int):
    models = connect(lambda request: httpx2.Response(status, json={"error": {"message": "later"}}))

    with pytest.raises(ModelsDown):
        await models.embed(["text"])
    with pytest.raises(ModelsDown):
        await models.chat([{"role": "user", "content": "?"}])
```

```python run
def answer(model_works, words_found):
    if model_works:
        return "ответ с источником"
    return "места в документах" if words_found else "честное «не нашёл»"

for works in (True, False):
    for found in (True, False):
        print(f"модель {'есть' if works else 'лежит'}, слова {'нашлись' if found else 'нет'}: {answer(works, found)}")
```

```text output
модель есть, слова нашлись: ответ с источником
модель есть, слова нет: ответ с источником
модель лежит, слова нашлись: места в документах
модель лежит, слова нет: честное «не нашёл»
```

```work
«Что у вас ломалось?»
Любимый вопрос опытных инженеров. Ответ «ничего» звучит хуже любой аварии. Расскажи одни учения по шагам: выключил модель, увидел «не получилось ответить», решил, что поиск должен жить отдельно, добавил пятнадцать строк и тест. Вот проблема, вот решение, вот проверка. Такая история стоит дороже списка из десяти технологий.
```

## Что запомнить

- Отказала часть, остальное работает: без модели архив показывает места.
- Чужие ошибки переводят в свои на границе, а ловят только их.
- Нагрузку меряют по первому слову и по невезучим, а не по среднему.
