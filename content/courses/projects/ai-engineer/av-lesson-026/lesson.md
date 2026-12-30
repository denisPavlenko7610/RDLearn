# Что было внутри

«Он вчера ответил какую-то ерунду». Кому, на что, с какими источниками? Если этого не записать, искать нечего. Добавим к каждому ответу его **след**: шаги, время, токены. Попросим у человека одно нажатие: помогло или нет. И соберём панель, с которой Иона начинает утро.

## Архив Горизонта

Иона завела тетрадь: слева вопрос, посередине сколько искали, справа улыбка или хмурое лицо. Через неделю она нашла в ней то, чего не видел никто: люди спрашивали про хомяков, а в правилах про них ни слова. Помощник не ошибался. Ошибались правила.

## Что записываем

```diagram
Ответ <record> | один вопрос человека

Шаги <data> | что делал и сколько это заняло
Расход <data> | токены и секунды
Отзыв <data> | помогло или нет

Панель <interface> | что чинить сегодня
Экзамен <data> | промахи становятся вопросами
---
Ответ -> Шаги
Ответ -> Расход
Ответ -> Отзыв
Отзыв -> Панель
Отзыв -> Экзамен
Шаги -> Панель
---
1. Ответ > Шаги: Видно, где он задумался.
2. Отзыв > Панель: Плохие ответы сверху.
3. Отзыв > Экзамен: Каждая жалоба работает на тебя вечно.
> Круг замкнулся: люди показывают промахи, экзамен не даёт им вернуться.
```

```quiz av-q-2601
Что важнее всего смотреть на панели в первый месяц?
- [ ] Среднее время ответа
- [x] Вопросы, на которые ответа не нашлось
- [ ] Число пользователей
> Это готовый список дел: чего не хватает в документах и где слабый поиск. Ни одна цифра не расскажет столько же.
```

```python change src/archivist/tables.py
     sources: Mapped[list[dict]] = mapped_column(JSONB)
     version: Mapped[str]
+    steps: Mapped[list[dict]] = mapped_column(JSONB, default=list, server_default="[]")
+    seconds: Mapped[float] = mapped_column(default=0, server_default="0")
+    tokens: Mapped[int] = mapped_column(default=0, server_default="0")
+    helped: Mapped[bool | None]
     created_at: Mapped[datetime] = mapped_column(server_default=func.now())
```

```python file migrations/versions/0009_traces.py
"""traces"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSONB

revision = "0009"
down_revision = "0008"


def upgrade() -> None:
    op.add_column("turns", sa.Column("steps", JSONB(), server_default="[]", nullable=False))
    op.add_column("turns", sa.Column("seconds", sa.Double(), server_default="0", nullable=False))
    op.add_column("turns", sa.Column("tokens", sa.Integer(), server_default="0", nullable=False))
    op.add_column("turns", sa.Column("helped", sa.Boolean()))


def downgrade() -> None:
    for column in ("steps", "seconds", "tokens", "helped"):
        op.drop_column("turns", column)
```

## Секундомер

Шаги мы уже показываем человеку. Осталось засечь, сколько каждый длился.

```python file src/archivist/trace.py
from time import perf_counter


class Trace:
    """Remembers when every step began. A step lasts until the next one."""

    def __init__(self):
        self.started = perf_counter()
        self.marks: list[tuple[str, float]] = []

    def step(self, text: str) -> None:
        self.marks.append((text, self.seconds))

    @property
    def seconds(self) -> float:
        return round(perf_counter() - self.started, 3)

    @property
    def steps(self) -> list[dict]:
        ends = [begin for _, begin in self.marks[1:]] + [self.seconds]
        return [
            {"text": text, "seconds": round(end - begin, 3)}
            for (text, begin), end in zip(self.marks, ends, strict=True)
        ]
```

```quiz av-q-2602
Почему `perf_counter`, а не `datetime.now()`?
- [x] Настенные часы могут подвести и перепрыгнуть назад, а этот счётчик идёт только вперёд
- [ ] Он красивее печатается
- [ ] `datetime` не умеет секунды
> Сервер сверил время по сети, и ответ занял минус две секунды. Для длительностей нужен отдельный счётчик.
```

```python change src/archivist/talks.py
-def remember(talk: Talk, question: str, searched: str, answer: Answer) -> Turn:
+def remember(talk: Talk, question: str, searched: str, answer: Answer, trace: Trace, tokens: int) -> Turn:
     return Turn(
         talk_id=talk.id,
```

```python change src/archivist/talks.py
         version=prompts.ANSWER_VERSION,
+        steps=trace.steps,
+        seconds=trace.seconds,
+        tokens=tokens,
     )
```

```python change src/archivist/talks.py
 from archivist.tables import Person, Talk, Turn
+from archivist.trace import Trace
 
```

```python change src/archivist/ask_routes.py
     settings, places = request.app.state.settings, request.app.state.places
+    trace = Trace()
     try:
```

```python change src/archivist/ask_routes.py
         async with places, asyncio.timeout(settings.answer_seconds):
+            trace.step("Понимаю вопрос")
             clear = await make_clear(models, turns, body.question)
```

```python change src/archivist/ask_routes.py
                 if isinstance(event, Step):
+                    trace.step(event.text)
                     yield ServerSentEvent(event="step", data=Text(text=event.text))
```

```python change src/archivist/ask_routes.py
-                    db.add(remember(talk, body.question, clear, event))
+                    turn = remember(talk, body.question, clear, event, trace, models.tokens)
+                    db.add(turn)
                     await db.commit()
-                    yield ServerSentEvent(event="done", data=AnswerView(talk_id=talk.id, answer=event))
+                    done = AnswerView(talk_id=talk.id, turn_id=turn.id, answer=event)
+                    yield ServerSentEvent(event="done", data=done)
     except Exception:
```

```python change src/archivist/ask_routes.py
 class AnswerView(BaseModel):
     talk_id: UUID
+    turn_id: int
     answer: Answer
```

```python change src/archivist/ask_routes.py
 from archivist.tables import Talk, Turn
 from archivist.talks import UnknownTalk, make_clear, open_talk, remember
+from archivist.trace import Trace
 
```

## Отзыв и панель

```python file src/archivist/panel_routes.py
from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import case, func, or_, select, update

from archivist.db import Db
from archivist.people import PersonDep, get_keeper
from archivist.tables import Talk, Turn

router = APIRouter(prefix="/api", tags=["panel"])


class Opinion(BaseModel):
    helped: bool


class Numbers(BaseModel):
    questions: int
    unknown: int
    helped: int
    not_helped: int
    usual_seconds: float
    slow_seconds: float
    tokens: int


class Trouble(BaseModel):
    question: str
    answer: str
    helped: bool | None
    seconds: float
    steps: list[dict]
    created_at: datetime


class Panel(BaseModel):
    numbers: Numbers
    troubles: list[Trouble]


@router.put("/turns/{turn_id}/helped", status_code=204)
async def say_if_it_helped(turn_id: int, opinion: Opinion, db: Db, person: PersonDep) -> None:
    mine = select(Talk.id).where(Talk.person_id == person.id)
    change = update(Turn).where(Turn.id == turn_id, Turn.talk_id.in_(mine)).values(helped=opinion.helped)
    if (await db.execute(change)).rowcount == 0:
        raise HTTPException(404, "Такого ответа нет")
    await db.commit()


@router.get("/panel", dependencies=[Depends(get_keeper)])
async def show_panel(db: Db, days: Annotated[int, Query(ge=1, le=90)] = 7) -> Panel:
    """The numbers of the last days and the answers that need a person."""
    recent = Turn.created_at > func.now() - func.make_interval(0, 0, 0, days)

    def times(share: float):
        return func.coalesce(func.percentile_cont(share).within_group(Turn.seconds), 0)

    numbers = await db.execute(
        select(
            func.count().label("questions"),
            func.count(case((~Turn.known, 1))).label("unknown"),
            func.count(case((Turn.helped, 1))).label("helped"),
            func.count(case((~Turn.helped, 1))).label("not_helped"),
            times(0.5).label("usual_seconds"),
            times(0.95).label("slow_seconds"),
            func.coalesce(func.sum(Turn.tokens), 0).label("tokens"),
        ).where(recent)
    )
    troubles = await db.scalars(
        select(Turn).where(recent, or_(~Turn.known, Turn.helped.is_(False))).order_by(Turn.id.desc()).limit(50)
    )
    return Panel(
        numbers=numbers.mappings().one(),
        troubles=[Trouble.model_validate(turn, from_attributes=True) for turn in troubles],
    )
```

```python change src/archivist/main.py
 from archivist.mcp_door import KeyRequired, open_mcp_door
+from archivist.panel_routes import router as panel
 from archivist.people import get_person
```

```python change src/archivist/main.py
-    for router in (documents, search, ask):
+    for router in (documents, search, ask, panel):
         app.include_router(router, dependencies=[Depends(get_person)])
```

```predict av-q-2603
Девять ответов заняли по 2 секунды, а один занял 60. Что покажут среднее и медиана?
---
from statistics import mean, median
seconds = [2] * 9 + [60]
print(mean(seconds), median(seconds))
= 7.8 2.0
> Восьми секунд не ждал **никто**. Поэтому на панели медиана, это обычный человек, и 95-я доля, это невезучий.
```

Иона читает на панели чужие вопросы. Об этом людей предупреждают **на самой странице**, а не в правилах на сорок листов.

```html change src/archivist/web/index.html
                    aria-label="Вопрос" placeholder="Спроси о документах">
             <button>Спросить</button>
+            <small>Вопросы видит хранитель архива, чтобы дополнять документы. Не пиши сюда личного.</small>
         </form>
```

```css change src/archivist/web/style.css
-#form { display: flex; gap: .5rem; padding: 1rem max(1rem, 50% - 22rem); border-top: 1px solid var(--line); }
+#form {
+    display: flex; flex-wrap: wrap; gap: .5rem; padding: 1rem max(1rem, 50% - 22rem);
+    border-top: 1px solid var(--line);
+}
+#form small { width: 100%; color: var(--quiet); }
 #question { flex: 1; min-width: 0; padding: .6rem .8rem; font: inherit; border: 1px solid var(--line); border-radius: .5rem; }
```

```javascript change src/archivist/web/app.js
                 finished = true;
                 talkId = data.talk_id;
                 showAnswer(answer, data.answer);
+                askIfItHelped(turn, data.turn_id);
             }
```

```javascript change src/archivist/web/app.js
         place.onclick = () => showPage(source);
     }
 }
 
+function askIfItHelped(turn, id) {
+    const row = add(turn, 'p', 'step', 'Помогло? ');
+    for (const [label, helped] of [['Да', true], ['Нет', false]]) {
+        add(row, 'button', 'place', label).onclick = async () => {
+            await call(`/api/turns/${id}/helped`, {helped}, 'PUT');
+            row.textContent = 'Спасибо, запомнил.';
+        };
+    }
+}
+
```

Панель это ещё одна страница без библиотек. Полоски рисует сам браузер.

```html file src/archivist/web/panel.html
<!doctype html>
<html lang="ru">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Архивариус: панель</title>
    <link rel="stylesheet" href="style.css">
    <script type="module" src="panel.js"></script>
</head>
<body class="panel">
    <main>
        <h1>Последние 7 дней</h1>
        <dl id="numbers"></dl>
        <h2>Требуют человека</h2>
        <div id="troubles"></div>
        <p><a href="./">К вопросам</a></p>
    </main>
</body>
</html>
```

```javascript file src/archivist/web/panel.js
const find = id => document.getElementById(id);

function add(parent, tag, text) {
    const element = document.createElement(tag);
    element.textContent = text;
    parent.append(element);
    return element;
}

const response = await fetch('/api/panel');
if (!response.ok) {
    add(find('troubles'), 'p', 'Панель видит только хранитель. Войди на главной странице.');
} else {
    const {numbers, troubles} = await response.json();
    const rated = numbers.helped + numbers.not_helped;
    const rows = [
        ['Вопросов', numbers.questions],
        ['Без ответа', `${numbers.unknown} из ${numbers.questions}`],
        ['Помогло', rated ? `${numbers.helped} из ${rated}` : 'отзывов ещё нет'],
        ['Обычно ждут', `${numbers.usual_seconds.toFixed(1)} с`],
        ['Невезучие ждут', `${numbers.slow_seconds.toFixed(1)} с`],
        ['Токенов', numbers.tokens.toLocaleString('ru')],
    ];
    for (const [name, value] of rows) {
        const cell = add(find('numbers'), 'div', '');
        add(cell, 'dt', name);
        add(cell, 'dd', value);
    }
    for (const {question, answer, helped, seconds, steps} of troubles) {
        const details = add(find('troubles'), 'details', '');
        add(details, 'summary', `${helped === false ? 'Не помогло' : 'Не нашёл'}: ${question}`);
        add(details, 'p', answer);
        for (const step of steps) {
            const row = add(details, 'label', `${step.text}, ${step.seconds.toFixed(2)} с `);
            Object.assign(add(row, 'meter', ''), {max: seconds || 1, value: step.seconds});
        }
    }
    if (!troubles.length) add(find('troubles'), 'p', 'Пока всё хорошо.');
}
```

```css change src/archivist/web/style.css
 .reader aside label, .reader #documents button { display: none; }
+.panel { display: block; height: auto; }
+.panel main { display: block; max-width: 52rem; margin: auto; padding: 1.5rem 1rem; }
+#numbers { display: grid; grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr)); gap: 1rem; }
+#numbers div { padding: .8rem; border: 1px solid var(--line); border-radius: .6rem; }
+#numbers dt { color: var(--quiet); }
+#numbers dd { margin: 0; font-size: 1.4rem; }
+details { padding: .6rem 0; border-bottom: 1px solid var(--line); }
+details label { display: flex; justify-content: space-between; gap: 1rem; }
```

## Промах становится вопросом

Плохие ответы с панели превращаются в строчки для экзамена. Правильный ответ впишет человек: машина его не знает, иначе не ошиблась бы.

```python file evals/collect.py
"""Turns bad answers into lines for the exam: uv run python -m evals.collect >> evals/questions.jsonl"""

import asyncio
import json

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from archivist.db import connect
from archivist.settings import Settings
from archivist.tables import Turn
from evals.cases import read_cases


async def collect(db: AsyncSession) -> list[str]:
    known = {case.question for case in read_cases()}
    bad = await db.scalars(select(Turn.searched).where(Turn.helped.is_(False)).distinct().order_by(Turn.searched))
    lines = [
        {"question": question, "document": "ВПИШИ", "must": ["ВПИШИ"]} for question in bad if question not in known
    ]
    return [json.dumps(line, ensure_ascii=False) for line in lines]


async def main() -> None:
    engine = connect(Settings().database_url)
    async with AsyncSession(engine) as db:
        print("\n".join(await collect(db)))
    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
```

```bug av-q-2604
Набор вопросов вырос до пятисот, а доверия к нему стало меньше. Что пошло не так?
---
for question in bad_questions:
    answer = await ask_a_big_model(question) <-
    cases.append({"question": question, "must": [answer]})
> Правильные ответы сочинила другая модель, и её ошибки стали нормой. Большая модель может предложить черновик, но печать «верно» ставит человек, который открыл документ.
```

```python file tests/test_panel.py
import pytest
from httpx2 import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from archivist.tables import Turn
from evals.collect import collect
from tests.conftest import Enter
from tests.samples import read_events

pytestmark = pytest.mark.anyio


async def ask(client: AsyncClient, question: str) -> int:
    return read_events((await client.post("/api/ask", json={"question": question})).text)[-1][1]["turn_id"]


async def test_the_way_of_an_answer_is_written_down(archive: AsyncClient, db: AsyncSession):
    await ask(archive, "Сколько стоит провезти собаку?")

    turn = (await db.scalars(select(Turn))).one()

    assert [step["text"] for step in turn.steps][:2] == ["Понимаю вопрос", "Ищу в документах"]
    assert sum(step["seconds"] for step in turn.steps) == pytest.approx(turn.seconds, abs=0.05)
    assert turn.tokens > 0


async def test_the_panel_shows_what_to_repair(archive: AsyncClient, enter: Enter, db: AsyncSession):
    reader = await enter("Лада")
    good = await ask(reader, "Какая справка нужна для животного?")
    bad = await ask(reader, "Когда собаке нужен поводок?")
    await ask(reader, "Есть ли бассейн?")
    await reader.put(f"/api/turns/{good}/helped", json={"helped": True})
    await reader.put(f"/api/turns/{bad}/helped", json={"helped": False})

    panel = (await archive.get("/api/panel")).json()

    numbers = panel["numbers"]
    assert [numbers[name] for name in ("questions", "unknown", "helped", "not_helped")] == [3, 1, 1, 1]
    assert [trouble["question"] for trouble in panel["troubles"]] == ["Есть ли бассейн?", "Когда собаке нужен поводок?"]
    [line] = await collect(db)
    assert "Когда собаке нужен поводок?" in line


async def test_the_panel_is_for_the_keeper_and_opinions_are_personal(archive: AsyncClient, enter: Enter):
    turn = await ask(archive, "Есть ли бассейн?")
    stranger = await enter("Рен")

    assert (await stranger.get("/api/panel")).status_code == 403
    assert (await stranger.put(f"/api/turns/{turn}/helped", json={"helped": False})).status_code == 404


async def test_an_empty_panel_is_fine(client: AsyncClient):
    panel = (await client.get("/api/panel")).json()

    assert (panel["numbers"]["questions"], panel["numbers"]["slow_seconds"], panel["troubles"]) == (0, 0, [])
```

```python run
from time import perf_counter, sleep

marks, started = [], perf_counter()
for name, seconds in [("Понимаю вопрос", 0.02), ("Ищу в документах", 0.05), ("Читаю: pets.md", 0.12)]:
    marks.append((name, perf_counter() - started))
    sleep(seconds)
total = perf_counter() - started
ends = [begin for _, begin in marks[1:]] + [total]
longest = max(zip(marks, ends), key=lambda pair: pair[1] - pair[0][1])
print("дольше всего:", longest[0][0])
print("всё вместе не быстрее 0.19 с:", total >= 0.19)
```

```text output
дольше всего: Читаю: pets.md
всё вместе не быстрее 0.19 с: True
```

```order av-q-2605
На панели семь вопросов «не нашёл» про хомяков. Расставь, что проверить.
1. есть ли такой ответ в документах вообще
2. прочитался ли этот документ целиком
3. находит ли его поиск
4. не слишком ли осторожен ответ
> Чаще всего всё кончается на первом пункте: правила просто нет. Лучшая правка помощника иногда делается в текстовом редакторе.
```

```work
Трассы в компании
В большой системе такие следы собирают готовые программы: OpenTelemetry пишет шаги, а сервисы вроде Langfuse показывают их вместе с промптами. Скажи прямо: «Для одного сервера мне хватило таблицы, потому что следы и отзывы живут рядом с ответами. Когда сервисов станет три, отправлю те же шаги в OpenTelemetry». Так видно, что ты выбирал, а не просто не знал.
```

## Что запомнить

- След ответа: шаги, секунды, токены, версия промпта и отзыв.
- Медиана говорит об обычном человеке, 95-я доля о невезучем, среднее ни о ком.
- Каждый промах из жизни становится вопросом экзамена.
