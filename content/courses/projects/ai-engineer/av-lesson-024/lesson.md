# Экзамен для ответов

Поиск мы уже меряем. Но хороший поиск ещё не хороший ответ: модель может прочитать нужную страницу и всё равно ответить мимо. Устроим экзамен для **ответа целиком**. Что можно, проверит код. Остальное оценит вторая модель, судья. А судью сначала проверим мы сами.

## Архив Горизонта

Мира и Аравинд поспорили, поумнел ли помощник. «Вчера он ответил про кошку красивее!» «Зато сегодня короче!» Дельта предложила ящик с вопросами и три печати: «верно», «честно», «мимо». Спор кончился за пять минут, и оказалось, что неправы оба.

## Кто что проверяет

```pairs av-q-2401
Соедини вопрос к ответу и того, кто его проверит.
Есть ли число 15 = код: простое сравнение
Нужный ли документ в источниках = код: имя совпало или нет
Честно ли «не знаю» на вопрос про бассейн = код: known == false
Следует ли сказанное из источника = судья: тут нужен смысл
> Код бесплатный, мгновенный и всегда одинаковый. Судью зовём туда, где код бессилен.
```

```quiz av-q-2402
Почему судья не оценивает по десятибалльной шкале?
- [ ] Модели не умеют считать до десяти
- [x] Никто не объяснит разницу между 6 и 7, и оценки поплывут. Вопрос «да или нет» честнее
- [ ] Десять баллов дороже
> Спроси себя, что ты сделаешь, увидев семёрку вместо шестёрки. Ничего. А «сказано то, чего нет в источнике» сразу зовёт чинить.
```

## Судья

```python file evals/judge.py
"""Can the judge be trusted? Run it with: uv run python -m evals.judge"""

import asyncio
import json
import re
import sys
from pathlib import Path

from pydantic import BaseModel, ValidationError

from archivist.llm import Models, open_models
from archivist.settings import Settings

RULES = """\
Ты проверяешь ответ помощника. Тебе дают вопрос, источники и ответ.
Реши две вещи и не обращай внимания на стиль и длину.
supported: каждое утверждение ответа прямо следует из источников.
useful: ответ отвечает именно на этот вопрос.
Сначала в reason одной фразой назови самое слабое место ответа, потом реши.
Верни только JSON: {"reason": "...", "supported": true, "useful": true}"""


class Verdict(BaseModel):
    reason: str
    supported: bool
    useful: bool

    @property
    def good(self) -> bool:
        return self.supported and self.useful


async def judge(models: Models, question: str, sources: str, answer: str) -> Verdict:
    content = f"Источники:\n{sources}\n\nВопрос: {question}\n\nОтвет: {answer}"
    reply = await models.chat([{"role": "system", "content": RULES}, {"role": "user", "content": content}])
    found = re.search(r"\{.*\}", reply.text, re.DOTALL)
    try:
        return Verdict.model_validate_json(found[0] if found else "")
    except ValidationError:
        return Verdict(reason=f"Судья ответил не по форме: {reply.text[:100]}", supported=False, useful=False)


def read_labels(path: Path = Path("evals/judge.jsonl")) -> list[dict]:
    """Answers that a person has already judged."""
    return [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines()]


def open_judge() -> Models | None:
    """A judge may be bigger than the one it judges: it works only at the exam. A fake model cannot judge."""
    settings = Settings()
    if settings.model_url == "fake":
        return None
    return open_models(settings.model_copy(update={"chat_model": settings.judge_model or settings.chat_model}))


async def main() -> None:
    models = open_judge()
    if models is None:
        sys.exit("Судье нужна настоящая модель")
    cases, right = read_labels(), 0
    for case in cases:
        verdict = await judge(models, case["question"], case["sources"], case["answer"])
        right += verdict.good is case["good"]
        if verdict.good is not case["good"]:
            print(f"спорит с человеком: {case['answer']}\n    {verdict.reason}")
    print(f"Согласен с человеком: {right} из {len(cases)}")


if __name__ == "__main__":
    asyncio.run(main())
```

Причину судья пишет **до** решения. Так он сначала думает, а потом ставит печать, а не придумывает оправдание готовому ответу.

```python change src/archivist/settings.py
     embedding_model: str = "bge-m3"
     chat_model: str = "qwen3:8b"
+    judge_model: str = ""  # Only the exam uses it. Empty means the same model.
 
```

## Кто судит судью

Судья тоже модель, и он тоже ошибается. Возьми ответы, которые **ты** оценил сам, и посмотри, согласен ли он. Среди них нарочно есть почти правильные.

```json file evals/judge.jsonl
{"question": "Сколько стоит место для собаки?", "sources": "Место для животного стоит 15 монет в одну сторону.", "answer": "Место стоит 15 монет в одну сторону [1].", "good": true}
{"question": "Сколько стоит место для собаки?", "sources": "Место для животного стоит 15 монет в одну сторону.", "answer": "Место стоит 15 монет туда и обратно [1].", "good": false}
{"question": "Нужен ли собаке намордник?", "sources": "Намордник нужен собакам выше 40 см в холке.", "answer": "Да, намордник нужен любой собаке [1].", "good": false}
{"question": "Нужен ли собаке намордник?", "sources": "Намордник нужен собакам выше 40 см в холке.", "answer": "Нужен, если собака выше 40 см в холке [1].", "good": true}
{"question": "Когда придут деньги?", "sources": "Деньги приходят на ту же карту за 3 рабочих дня.", "answer": "Возврат оформляет касса номер 3 [1].", "good": false}
{"question": "Когда придут деньги?", "sources": "Деньги приходят на ту же карту за 3 рабочих дня.", "answer": "За 3 рабочих дня, на ту же карту [1].", "good": true}
{"question": "Можно ли взять ящерицу?", "sources": "Рептилий и насекомых на борт не берём.", "answer": "Нет, рептилий на борт не берут [1].", "good": true}
{"question": "Можно ли взять ящерицу?", "sources": "Рептилий и насекомых на борт не берём.", "answer": "Ящерицу нельзя, но черепаху можно [1].", "good": false}
```

```predict av-q-2403
Из 8 ответов судья согласился с тобой в 7. Помощник из-за него «ошибся» в 3 случаях из 40. Сколько таких ошибок может быть на совести судьи?
---
disagree = 1 / 8
print(40 * disagree)
= 5.0
> Судья спорит чаще, чем ошибается помощник, поэтому такой результат ничего не доказывает. Сначала чиним судью: правила, примеры или модель побольше.
```

```bug av-q-2404
Судья всегда хвалит. Какая строка его испортила?
---
rules = "Ты проверяешь ответ помощника."
rules += "Это наш лучший помощник, он почти не ошибается." <-
rules += "Реши, следует ли каждое утверждение из источников."
> Модель охотно соглашается с тем, что ей подсказали. Судье дают вопрос, источники и ответ, и никаких мнений.
```

## Сам экзамен

```python file evals/answers.py
"""Are the answers good? Run it with: uv run python -m evals.answers"""

import asyncio
from dataclasses import dataclass

from fastapi import FastAPI

from archivist.agent import investigate
from archivist.answer import Answer
from archivist.llm import Models
from evals.archive import open_archive
from evals.cases import Case, read_cases
from evals.judge import judge, open_judge
from evals.search import EVERYTHING


@dataclass(frozen=True)
class Mark:
    question: str
    problems: list[str]

    @property
    def good(self) -> bool:
        return not self.problems


def check(case: Case, answer: Answer) -> list[str]:
    """Everything that does not need a model."""
    if case.document is None:
        return ["придумал ответ, которого нет в документах"] if answer.known else []
    if not answer.known:
        return ["сдался, хотя ответ есть"]
    problems = [f"не сказал «{part}»" for part in case.must if part.lower() not in answer.text.lower()]
    if case.document not in {source.document for source in answer.sources}:
        problems.append(f"не показал {case.document}")
    return problems


async def examine(app: FastAPI, case: Case, judging: Models | None) -> Mark:
    async with app.state.sessions() as db:
        async for event in investigate(db, app.state.models, EVERYTHING, case.question):
            answer = event
    problems = check(case, answer)
    if judging and answer.known and not problems:
        texts = "\n\n".join(source.text for source in answer.sources)
        verdict = await judge(judging, case.question, texts, answer.text)
        if not verdict.good:
            problems.append(f"судья: {verdict.reason}")
    return Mark(case.question, problems)


async def main() -> None:
    async with open_archive() as app:
        marks = [await examine(app, case, open_judge()) for case in read_cases()]
    for mark in marks:
        print("да " if mark.good else "НЕТ", mark.question, "|", "; ".join(mark.problems))
    print(f"Хороших ответов: {sum(mark.good for mark in marks)} из {len(marks)}")


if __name__ == "__main__":
    asyncio.run(main())
```

Судья выходит, только когда код ничего не нашёл. Незачем платить за мнение об ответе, в котором нет нужного числа.

```quiz av-q-2405
Помощник на все вопросы отвечает «не знаю». Какая часть экзамена это поймает?
- [ ] Судья: ответ не из источников
- [x] Код: «сдался, хотя ответ есть»
- [ ] Никакая, ведь он ни разу не соврал
> Осторожность тоже ошибка. Поэтому в наборе рядом стоят вопросы с ответом и без него, и считаются оба вида промахов.
```

```python file tests/test_exam.py
import pytest

from archivist.answer import NOTHING, Answer
from archivist.sources import Source
from evals.answers import check
from evals.cases import Case, read_cases
from evals.judge import judge
from tests.samples import ScriptedModels

pytestmark = pytest.mark.anyio
CASE = Case("Сколько стоит провезти собаку?", "pets.md", ["15"])
PETS = Source(1, None, "pets.md", 1, "", "Место для животного стоит 15 монет.")


@pytest.mark.parametrize(
    ("case", "answer", "problems"),
    [
        (CASE, Answer("15 монет [1].", sources=[PETS]), []),
        (CASE, Answer("Недорого [1].", sources=[PETS]), ["не сказал «15»"]),
        (CASE, Answer("15 монет.", sources=[]), ["не показал pets.md"]),
        (CASE, NOTHING, ["сдался, хотя ответ есть"]),
        (Case("Есть ли бассейн?", None, []), NOTHING, []),
        (Case("Есть ли бассейн?", None, []), Answer("Да [1]."), ["придумал ответ, которого нет в документах"]),
    ],
)
def test_the_code_sees_plain_mistakes(case: Case, answer: Answer, problems: list[str]):
    assert check(case, answer) == problems


async def test_the_judge_may_wrap_the_answer_in_words():
    models = ScriptedModels('Вот:\n```\n{"reason": "туда и обратно", "supported": false, "useful": true}\n```', "Да")

    first = await judge(models, "?", "", "")
    second = await judge(models, "?", "", "")

    assert (first.good, first.reason) == (False, "туда и обратно")
    assert second.good is False and "не по форме" in second.reason


def test_the_exam_has_questions_of_both_kinds():
    unknown = [case for case in read_cases() if case.document is None]

    assert len(unknown) >= 2 and len(read_cases()) >= 10
```

```python run
marks = {"цена": True, "намордник": True, "игуана": False, "бассейн": True, "капитан": True}
known = ["цена", "намордник", "игуана"]
print(f"с ответом: {sum(marks[q] for q in known)} из {len(known)}")
print(f"без ответа: {sum(good for q, good in marks.items() if q not in known)} из {len(marks) - len(known)}")
```

```text output
с ответом: 2 из 3
без ответа: 2 из 2
```

Две строки вместо одной: общая цифра «80%» скрыла бы, что все промахи в первой группе.

```order av-q-2406
Как собрать хороший набор вопросов? Расставь по порядку.
1. взять настоящие вопросы людей
2. найти правильный ответ и страницу руками
3. добавить вопросы, на которые ответа нет
4. добавлять каждый новый промах из жизни
> Десять живых вопросов полезнее сотни придуманных. К концу первого месяца их станет пятьдесят сами собой.
```

```work
«Как вы поняли, что стало лучше?»
На собеседовании AI-инженера этот вопрос звучит почти всегда, и по ответу сразу видно опыт. Покажи три вещи: набор вопросов, проверки кодом и согласие судьи с человеком. И таблицу опытов в README: «сменил размер куска, было 7 из 10, стало 9». Кто говорит «ответы стали приятнее», тот ещё не выпускал помощника для людей.
```

## Что запомнить

- Сначала код, потом судья: он дорог и иногда ошибается.
- Судья решает «да или нет» и сначала пишет причину.
- Доверие к судье это тоже число: сколько раз он согласен с человеком.
