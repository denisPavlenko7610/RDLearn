# Измерить поиск

Поиск работает «вроде неплохо». С этого места начинаются споры на вкус, если нет числа. У нас есть вопросы с первого дня, осталось спросить: в скольких случаях нужный документ среди найденных и на каком месте. Два числа, десять секунд, никакой модели для ответов.

## Архив Горизонта

Зоя переставила карточки «поудобнее» и попросила всех сказать, стало ли лучше. Лада сказала «да», Рен «нет», Кай спросил, где тут карточки. Тогда Зоя взяла десять вопросов и секундомер.

## Два числа

**Полнота**, recall@5: в какой доле вопросов нужный документ попал в пятёрку. Не попал, и модель ответить не сможет, как ни старайся. **MRR**: среднее от `1 / место`. Оно видит разницу между первым местом и пятым.

```python run
def recall(places, count):
    return sum(place is not None and place <= count for place in places) / len(places)

def mrr(places):
    return sum(1 / place for place in places if place) / len(places)

before = [1, 3, None, 2, 1]
after = [1, 1, 5, 1, 1]
print(f"было:  нашли {recall(before, 5):.0%}, MRR {mrr(before):.2f}")
print(f"стало: нашли {recall(after, 5):.0%}, MRR {mrr(after):.2f}")
```

```text output
было:  нашли 80%, MRR 0.57
стало: нашли 100%, MRR 0.84
```

```quiz av-q-1101
Полнота 60%. Что это говорит об ответах помощника?
- [ ] 60% ответов будут верны
- [x] Больше 60% верных ответов не будет никогда, какую модель ни возьми
- [ ] Ничего
> Полнота поиска это потолок. Поэтому его меряют и чинят **до** промптов.
```

## Набор читается один раз

```python file evals/__init__.py
```

```python file evals/cases.py
import json
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class Case:
    question: str
    document: str | None
    must: list[str]


def read_cases(path: Path = Path("evals/questions.jsonl")) -> list[Case]:
    lines = path.read_text(encoding="utf-8").splitlines()
    return [Case(**json.loads(line)) for line in lines if line.strip()]
```

Документы для проверки загружаем **той же дорогой**, что и люди: та же функция, тот же работник. Иначе проверим не то, чем пользуются.

```python file evals/archive.py
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from io import BytesIO
from pathlib import Path

from archivist.documents import add_document
from archivist.worker import Worker
from fastapi import FastAPI

from archivist.main import create_app

EXAMPLES = {path.name: path.read_bytes() for path in Path("examples").iterdir()}


async def load(app: FastAPI) -> None:
    """Puts the example documents into the archive the same way as people do."""
    for name, content in EXAMPLES.items():
        async with app.state.sessions() as db:
            await add_document(db, app.state.files, name, BytesIO(content))
    worker = Worker(app.state.sessions, app.state.files, app.state.models)
    while await worker.run_one():
        pass


@asynccontextmanager
async def open_archive() -> AsyncIterator[FastAPI]:
    app = create_app()
    async with app.router.lifespan_context(app):
        await load(app)
        yield app
```

```python file evals/search.py
"""Which documents does the search find? Run it with: uv run python -m evals.search"""

import asyncio
from dataclasses import dataclass

from fastapi import FastAPI

from archivist.search import find
from evals.archive import open_archive
from evals.cases import Case, read_cases

VARIANTS = {"слова": ("words",), "смысл": ("meaning",), "вместе": ("words", "meaning")}
COUNT = 5


@dataclass(frozen=True)
class Report:
    places: dict[str, int | None]

    @property
    def recall(self) -> float:
        return sum(place is not None for place in self.places.values()) / len(self.places)

    @property
    def mrr(self) -> float:
        return sum(1 / place for place in self.places.values() if place) / len(self.places)

    @property
    def missed(self) -> list[str]:
        return [question for question, place in self.places.items() if place is None]


async def measure(app: FastAPI, cases: list[Case], ways: tuple[str, ...]) -> Report:
    places: dict[str, int | None] = {}
    async with app.state.sessions() as db:
        for case in cases:
            if case.document is None:
                continue
            found = await find(db, app.state.models, case.question, COUNT, ways)
            documents = [item.document for item in found]
            places[case.question] = documents.index(case.document) + 1 if case.document in documents else None
    return Report(places)


async def main() -> None:
    cases = read_cases()
    async with open_archive() as app:
        for name, ways in VARIANTS.items():
            report = await measure(app, cases, ways)
            print(f"{name:8} нашли {report.recall:4.0%}  MRR {report.mrr:.2f}")
            for question in report.missed:
                print(f"         мимо: {question}")


if __name__ == "__main__":
    asyncio.run(main())
```

```bash
uv run python -m evals.search
```

С подделкой моделей и двумя документами выходит так:

```text
слова    нашли  88%  MRR 0.88
         мимо: Пустят ли меня с игуаной?
смысл    нашли 100%  MRR 1.00
вместе   нашли 100%  MRR 1.00
```

Два документа это слишком лёгкий архив: пятёрка найденных вмещает почти всё. Загрузи свои двадцать, добавь вопросы, и числа станут честными.

```quiz av-q-1102
Почему вопросы без ответа, вроде «есть ли бассейн», здесь пропущены?
- [x] Искать для них нечего: их проверим на готовых ответах
- [ ] Они слишком трудные
- [ ] Их забыли
> Каждый замер отвечает на один вопрос. Смешай два, и число перестанет что-либо значить.
```

## Поставить на стражу

Замер руками забывают запускать. Поставим его в тесты: подделка моделей всегда одинакова, поэтому и число постоянно.

```python file tests/test_search_quality.py
import pytest
from fastapi import FastAPI

from evals.archive import load
from evals.cases import read_cases
from evals.search import VARIANTS, Report, measure

pytestmark = pytest.mark.anyio


async def test_the_search_is_not_worse_than_yesterday(app: FastAPI):
    await load(app)

    both = await measure(app, read_cases(), VARIANTS["вместе"])

    assert both.recall >= 0.85, both.missed
    assert both.mrr >= 0.8


def test_the_numbers_are_counted_right():
    report = Report({"первый": 1, "четвёртый": 4, "мимо": None})

    assert (round(report.recall, 2), round(report.mrr, 2)) == (0.67, 0.42)
    assert report.missed == ["мимо"]
```

```bug av-q-1103
Полнота в тестах 100%, а люди жалуются. Что не так с набором?
---
{"question": "Собака или кошка весом до 8 кг едет в каюте в закрытой переноске?"} <-
{"question": "Можно ли с псом?"}
> Вопрос переписан из документа слово в слово. Люди так не спрашивают. Бери настоящие вопросы, с опечатками и своими словами.
```

## Менять и смотреть

Теперь любой спор короток. Кусок 900 знаков или 500? Пять найденных или восемь? Меняешь, запускаешь, записываешь строку.

```python run
TRIES = [
    {"что": "куски 900, вместе", "нашли": 0.90, "mrr": 0.81, "токенов": 1250},
    {"что": "куски 500, вместе", "нашли": 0.88, "mrr": 0.79, "токенов": 700},
    {"что": "куски 900, 10 штук", "нашли": 0.94, "mrr": 0.81, "токенов": 2500},
]

best = max(row["нашли"] for row in TRIES)
for row in TRIES:
    enough = row["нашли"] >= best - 0.02
    print(f"{row['что']:20} {row['нашли']:.0%} {row['mrr']:.2f} {row['токенов']:5}", "<- хватит" if enough else "")
```

```text output
куски 900, вместе    90% 0.81  1250 
куски 500, вместе    88% 0.79   700 
куски 900, 10 штук   94% 0.81  2500 <- хватит
```

Числа здесь для примера, твои будут другими. Смысл в столбце справа: каждый процент полноты покупают токенами, и иногда он того не стоит.

```predict av-q-1104
Нужный документ на втором месте у всех вопросов. Чему равен MRR?
---
print(round(sum(1 / 2 for _ in range(10)) / 10, 2))
= 0.5
> Полнота при этом 100%. Два числа видят разное, поэтому их два.
```

```pairs av-q-1105
Соедини результат замера и следующий шаг.
Слова находят, смысл нет = проверить модель для векторов и язык
Смысл находит, слова нет = синонимы: всё в порядке, для этого он и есть
Оба мимо = прочитать кусок: возможно, текст плохо извлёкся
Нашли, но на пятом месте = подумать о переранжировании
> Замер говорит не только «плохо», но и куда смотреть.
```

```fill av-q-1106
Добавили двадцать новых вопросов, и число упало с 0,95 до 0,82. Поиск стал…
---
search = "[[таким же, каким был|хуже|сломанным]]"
> Изменился набор, а не поиск. Поэтому рядом с числом записывают и размер набора, а сравнивают на одном и том же.
```

```order av-q-1107
Расставь работу над поиском.
1. собрать настоящие вопросы
2. измерить как есть
3. изменить что-то одно
4. измерить снова и записать строку
5. оставить или вернуть назад
> «Что-то одно» нарушают чаще всего. Поменял три, и не знаешь, какая помогла, а какая мешала.
```

```work
Таблица опытов в README
Самая убедительная часть AI-проекта это таблица из пяти строк: что пробовал, сколько нашли, что оставил. Она показывает, что ты умеешь сомневаться. Заведи её сегодня, пока в ней одна строка: «слова и смысл вместе, 10 вопросов, полнота такая-то». К концу проекта она вырастет сама, и на вопрос «почему так?» ты будешь отвечать, показывая пальцем в строку.
```

## Что запомнить

- Полнота это потолок качества ответов, MRR видит порядок.
- Замер идёт той же дорогой, что и люди, и стоит на страже в тестах.
- Меняй одно за раз и записывай строку.
