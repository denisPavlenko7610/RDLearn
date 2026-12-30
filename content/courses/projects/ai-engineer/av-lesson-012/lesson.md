# Собрать источники

Поиск вернул пять кусков. Отдать их модели как есть? Второй и третий из одного места и повторяют друг друга, четвёртый начинается с «кроме того», а начало осталось у соседа. Соберём из кусков **источники**: с соседями, без повторов, с номерами и в пределах бюджета.

## Архив Горизонта

Иона никогда не приносит вырванную строчку. Она приносит страницу, где до строчки сказано, о ком речь, а после, что из этого следует. И никогда не приносит одну страницу дважды, даже если она подходит по двум причинам.

## Соседи

```python file src/archivist/sources.py
from dataclasses import dataclass
from uuid import UUID

from sqlalchemy import select, tuple_
from sqlalchemy.ext.asyncio import AsyncSession

from archivist.search import Found
from archivist.tables import Chunk

LIMIT = 6000


@dataclass(frozen=True)
class Source:
    """A numbered passage. The answer refers to it as [1], and the page opens the document at this place."""

    number: int
    document_id: UUID
    document: str
    page: int
    heading: str
    text: str


async def gather(db: AsyncSession, found: list[Found], limit: int = LIMIT) -> list[Source]:
    """Adds the neighbours of every found chunk and drops what is already there."""
    around = {(item.document_id, item.position + shift) for item in found for shift in (-1, 0, 1)}
    rows = await db.scalars(select(Chunk).where(tuple_(Chunk.document_id, Chunk.position).in_(around)))
    free = {(chunk.document_id, chunk.position): chunk for chunk in rows}

    sources: list[Source] = []
    for item in found:
        if (item.document_id, item.position) not in free:
            continue
        group = []
        for shift in (-1, 0, 1):
            near = free.get((item.document_id, item.position + shift))
            if near and (near.page, near.heading) == (item.page, item.heading):
                group.append(free.pop((near.document_id, near.position)))
        text = "\n\n".join(chunk.text for chunk in group)
        if sources and sum(len(source.text) for source in sources) + len(text) > limit:
            break
        sources.append(Source(len(sources) + 1, item.document_id, item.document, item.page, item.heading, text))
    return sources
```

```quiz av-q-1201
Почему сосед добавляется, только если у него та же страница и тот же заголовок?
- [ ] Так короче код
- [x] Источник ссылается на одно место: одна страница, один раздел
- [ ] Соседи с других страниц неверны
> Склей страницы 3 и 4, и ссылка «страница 3» станет наполовину ложью.
```

```python run
FOUND = [("правила", 4), ("правила", 5), ("приказ", 1)]
free = {("правила", n) for n in range(8)} | {("приказ", n) for n in range(3)}

sources = []
for name, position in FOUND:
    if (name, position) not in free:
        print("уже взяли:", name, position)
        continue
    group = [(name, position + shift) for shift in (-1, 0, 1) if (name, position + shift) in free]
    free -= set(group)
    sources.append((name, [p for _, p in group]))
print(sources)
```

```text output
уже взяли: правила 5
[('правила', [3, 4, 5]), ('приказ', [0, 1, 2])]
```

Пятый кусок пришёл как сосед четвёртого и второй раз не нужен. Место освободилось для приказа.

```predict av-q-1202
Нашли соседние куски 4 и 6 одного раздела, источники собираются по порядку. Какие номера достанутся второму?
---
free = set(range(10))
first = [n for n in (3, 4, 5) if n in free]
free -= set(first)
print([n for n in (5, 6, 7) if n in free])
= [6, 7]
> Пятый уже отдан первому источнику. Ни одна фраза не приедет дважды.
```

## Сколько принести

Больше не всегда лучше: лишний текст стоит денег, замедляет ответ и отвлекает модель. Шесть тысяч знаков это примерно полторы тысячи токенов, четыре-пять источников. Самое важное стоит **первым**: если не поместится всё, отбросим конец.

```bug av-q-1203
Ответы стали хуже после того, как в запрос добавили двадцать источников вместо пяти. Почему так бывает?
---
found = await find(db, models, question, count=20)
sources = await gather(db, found, limit=60_000) <-
> Нужный абзац утонул среди похожих. Модель внимательнее к началу и концу, а середину длинного текста читает хуже.
```

```pairs av-q-1204
Соедини жалобу на ответ и что поправить в источниках.
Ответ оборван на полуслове правила = добавить соседей
Одно и то же сказано трижды = убрать повторы
Приплёл условие из другого раздела = меньше источников или лучше порядок
Дорого и медленно = уменьшить бюджет и измерить потерю
> Все четыре лечатся до промпта.
```

## Проверка

```python file tests/test_sources.py
from uuid import uuid4

import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from archivist.fakes import FakeModels
from archivist.search import Found
from archivist.sources import gather
from archivist.tables import Chunk, Document

pytestmark = pytest.mark.anyio


@pytest.fixture
async def rules(db: AsyncSession) -> list[Found]:
    """Six chunks: four of the first page and two of the second one."""
    document = Document(id=uuid4(), name="rules.md", kind="markdown", size=1, sha256="1", status="ready")
    db.add(document)
    await db.flush()
    places = [(1, "Вход"), (1, "Вход"), (1, "Вход"), (1, "Вход"), (2, "Вход"), (2, "Выход")]
    chunks = [
        Chunk(
            document_id=document.id,
            position=position,
            page=page,
            heading=heading,
            text=f"Кусок {position}.",
            embedding=FakeModels.vector(heading),
        )
        for position, (page, heading) in enumerate(places)
    ]
    db.add_all(chunks)
    await db.commit()
    return [
        Found(chunk.id, document.id, "rules.md", chunk.position, chunk.page, chunk.heading, chunk.text, 0.5)
        for chunk in chunks
    ]


async def test_neighbours_come_along_and_nothing_comes_twice(db: AsyncSession, rules: list[Found]):
    sources = await gather(db, [rules[1], rules[2], rules[3]])

    assert [(source.number, source.text) for source in sources] == [
        (1, "Кусок 0.\n\nКусок 1.\n\nКусок 2."),
        (2, "Кусок 3."),
    ]


async def test_a_source_never_leaves_its_page_and_heading(db: AsyncSession, rules: list[Found]):
    [source] = await gather(db, [rules[4]])

    assert (source.page, source.heading, source.text) == (2, "Вход", "Кусок 4.")


async def test_the_best_ones_fit_first(db: AsyncSession, rules: list[Found]):
    assert [source.page for source in await gather(db, [rules[4], rules[0]], limit=10)] == [2]
    assert await gather(db, []) == []
```

```fill av-q-1205
Источник больше бюджета, и он первый. Наш код его…
---
answer = "[[всё равно возьмёт|выбросит|обрежет посередине]]"
> Условие начинается с `if sources and …`: самый лучший источник приносим всегда. Иначе ответ будет «не знаю» при найденном документе.
```

```quiz av-q-1206
Замер поиска показал то же число, что и до соседей. Соседи бесполезны?
- [ ] Да, убираем
- [x] Замер считает документы, а соседи улучшают полноту текста. Их проверит замер ответов
- [ ] Замер сломан
> Каждое изменение меряют тем числом, на которое оно влияет. До ответов осталось два урока.
```

## Переранжирование: когда понадобится

Ещё одна ступень: взять тридцать найденных и попросить маленькую модель оценить каждую пару «вопрос и кусок». Она точнее, потому что видит обоих сразу. Называется **reranker**, есть открытые, например `bge-reranker-v2-m3`. Мы её не ставим: лишняя модель и задержка, а на нашем наборе поиск уже находит нужное первым.

```order av-q-1207
Расставь улучшения поиска от дешёвых к дорогим.
1. починить чтение и нарезку документов
2. слова и смысл вместе
3. соседи и бюджет
4. переранжирование
5. своя модель для векторов
> Каждую следующую ступень должна потребовать строка в таблице опытов.
```

```work
Покажи, что ты НЕ добавил
Раздел «Что я не стал делать» редко встречается в чужих проектах и сразу выделяет твой. «Переранжирование: на 40 вопросах подняло MRR с 0,86 до 0,88, добавило 300 мс и ещё одну модель. Не оставил». Такая строка говорит о зрелости больше, чем сама технология. Чтобы её написать, технологию всё равно придётся попробовать, просто честно.
```

## Что запомнить

- Источник это кусок с соседями, на одной странице и под одним заголовком.
- Без повторов, с номером, лучшее первым, в пределах бюджета.
- Новую ступень добавляет замер, а не мода.
