# Сборка, которая не пускает плохое

Ты поправишь одно слово в промпте, и ответы про кошек станут лучше, а про возврат сломаются. Заметит это клиент через неделю. Пусть вместо него замечает **сборка**: на каждый push она запускает тесты, экзамен для поиска и сравнивает числа со вчерашними.

## Архив Горизонта

Арсен поменял в правилах одно слово и ушёл домой. Ночью помощник начал отвечать стихами. Утром в дверях поставили турникет: каждая правка сначала сдаёт экзамен. Турникет вежливый, но упрямый. Арсен сдал с третьего раза.

## Что запускать и когда

```diagram
Push <actor> | любая правка

Быстрые проверки <step> | ruff и тесты, 1 минута
Экзамен поиска <step> | ненастоящая модель, 10 секунд

Экзамен ответов <step> | настоящая модель, по кнопке и ночью

Слияние <data> | можно
---
Push -> Быстрые проверки
Push -> Экзамен поиска
Быстрые проверки -> Слияние
Экзамен поиска -> Слияние: не хуже прошлого
Экзамен ответов -> Слияние: перед сменой модели
---
1. Push > Быстрые проверки: Бесплатно и на каждый push.
2. Push > Экзамен поиска: Ловит поломки в разрезании и в запросах.
3. Экзамен ответов > Слияние: Стоит денег, поэтому не на каждую запятую.
> Дешёвое всегда, дорогое по делу.
```

```quiz av-q-2501
Экзамен с настоящей моделью упал на одном вопросе, запустили снова, и он прошёл. Почему такой экзамен не ставят на каждый push?
- [x] Модель отвечает немного по-разному, и сборка краснела бы без причины
- [ ] GitHub запрещает модели
- [ ] Он слишком простой
> К сборке, которая краснеет просто так, быстро привыкают, и настоящую беду никто не заметит. Поэтому каждый push проверяют только одинаковым.
```

## Планка

Запишем числа в файл и положим рядом с кодом. Стало хуже, сборка красная. Стало лучше, обнови планку той же правкой: в истории будет видно, когда и от чего поумнели.

```json file evals/baseline.json
{
    "recall": 1.0,
    "mrr": 1.0
}
```

```python file evals/gate.py
"""Is the search worse than it was? Run it with: uv run python -m evals.gate [--save]"""

import asyncio
import json
import sys
from pathlib import Path

from evals.archive import open_archive
from evals.cases import read_cases
from evals.search import VARIANTS, measure

BASELINE = Path("evals/baseline.json")
ALLOWED = 0.02


def compare(before: dict[str, float], after: dict[str, float]) -> list[str]:
    """Small steps back are noise. A bigger one needs a person and a reason."""
    return [
        f"{name}: было {before[name]:.2f}, стало {after[name]:.2f}"
        for name in before
        if after[name] < before[name] - ALLOWED
    ]


async def examine() -> dict[str, float]:
    async with open_archive() as app:
        report = await measure(app, read_cases(), VARIANTS["вместе"])
    return {"recall": round(report.recall, 2), "mrr": round(report.mrr, 2)}


def main() -> None:
    after = asyncio.run(examine())
    print(after)
    if "--save" in sys.argv:
        BASELINE.write_text(json.dumps(after, indent=4) + "\n")
    elif worse := compare(json.loads(BASELINE.read_text()), after):
        sys.exit("Поиск стал хуже.\n" + "\n".join(worse))


if __name__ == "__main__":
    main()
```

```fill av-q-2502
Планка `mrr` равна 1.00, разрешённый шаг назад 0.02. Какое значение сборка ещё пропустит?
---
after = [[0.99|0.97|0.90]]
> Крошечные колебания прощаем, иначе люди начнут подгонять цифры. Но прощаем только один раз: планка остаётся прежней.
```

## Сборка на GitHub

```yaml file .github/workflows/check.yml
name: check

on:
  push:
  schedule:
    - cron: "0 3 * * 1"
  workflow_dispatch:

permissions:
  contents: read

jobs:
  check:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    services:
      db:
        image: pgvector/pgvector:pg18
        env:
          POSTGRES_USER: archivist
          POSTGRES_PASSWORD: archivist
        ports: ["5433:5432"]
        options: --health-cmd "pg_isready -U archivist" --health-interval 5s --health-retries 10
    env:
      ARCHIVIST_MODEL_URL: fake
    steps:
      - uses: actions/checkout@v7
      - uses: astral-sh/setup-uv@07a047e608db84b3d8c06cd9a7c7dcc9c355c18e # v10.3.2
        with:
          enable-cache: true
      - run: uv sync --locked
      - run: uv run ruff check
      - run: uv run ruff format --check
      - run: uv run alembic upgrade head
      - run: uv run alembic check
      - run: uv run pytest -q
      - run: uv run python -m evals.gate

  exam:
    if: github.event_name != 'push' && vars.ARCHIVIST_MODEL_URL != ''
    needs: check
    runs-on: ubuntu-latest
    timeout-minutes: 30
    services:
      db:
        image: pgvector/pgvector:pg18
        env:
          POSTGRES_USER: archivist
          POSTGRES_PASSWORD: archivist
        ports: ["5433:5432"]
        options: --health-cmd "pg_isready -U archivist" --health-interval 5s --health-retries 10
    env:
      ARCHIVIST_MODEL_URL: ${{ vars.ARCHIVIST_MODEL_URL }}
      ARCHIVIST_MODEL_KEY: ${{ secrets.ARCHIVIST_MODEL_KEY }}
    steps:
      - uses: actions/checkout@v7
      - uses: astral-sh/setup-uv@07a047e608db84b3d8c06cd9a7c7dcc9c355c18e # v10.3.2
      - run: uv sync --locked
      - run: uv run alembic upgrade head
      - run: uv run python -m evals.answers | tee -a "$GITHUB_STEP_SUMMARY"
      - run: uv run python -m evals.attacks | tee -a "$GITHUB_STEP_SUMMARY"
```

```pairs av-q-2503
Соедини строку сборки и пользу.
uv sync --locked = версии те же, что у тебя, до последней цифры
alembic check = таблицы в коде и в миграциях не разошлись
timeout-minutes = зависшая сборка не съест все бесплатные минуты
permissions: contents: read = чужой шаг не сможет поменять репозиторий
setup-uv@07a047e… = метку версии автор может переставить на другой код, а хэш нет
> Каждая строка появилась не из списка правил, а после чьей-то неприятной пятницы.
```

```bug av-q-2504
Ключ от модели утёк из открытого репозитория. Какая строка опасна?
---
on:
  pull_request_target: <-
env:
  ARCHIVIST_MODEL_KEY: ${{ secrets.ARCHIVIST_MODEL_KEY }}
> Это событие даёт секреты сборке, которая запускает код из чужого предложения. Обычный `pull_request` из чужой копии секретов не получает.
```

```quiz av-q-2505
Зачем экзамен с настоящей моделью запускать раз в неделю, если код не менялся?
- [ ] Чтобы не простаивал сервер
- [x] Код прежний, а модель у поставщика могла обновиться
- [ ] Чтобы набрать больше токенов
> Это особенность продуктов с моделью: они умеют портиться сами. Кто не меряет по расписанию, узнаёт об этом от людей.
```

```python file tests/test_gate.py
import json

from evals.gate import BASELINE, compare


def test_a_step_back_is_noticed_and_noise_is_not():
    before = {"recall": 0.9, "mrr": 0.8}

    assert compare(before, {"recall": 0.89, "mrr": 0.95}) == []
    assert compare(before, {"recall": 0.9, "mrr": 0.7}) == ["mrr: было 0.80, стало 0.70"]


def test_the_baseline_is_a_promise_and_not_a_wish():
    baseline = json.loads(BASELINE.read_text())

    assert baseline["recall"] >= 0.85 and baseline["mrr"] >= 0.8
```

Проверь турникет на себе: убери в `search.py` слово `DESC` из последней сортировки, чтобы худшие куски стали первыми, и запусти `uv run python -m evals.gate`. Покраснело? Верни как было. Теперь ты знаешь, что турникет работает.

```python run
before = {"recall": 0.9, "mrr": 0.8}
for name, after in {"мелкие куски": {"recall": 0.7, "mrr": 0.75}, "новый промпт": {"recall": 0.9, "mrr": 0.79}}.items():
    worse = [key for key in before if after[key] < before[key] - 0.02]
    print(name, "->", "красная: " + ", ".join(worse) if worse else "зелёная")
```

```text output
мелкие куски -> красная: recall, mrr
новый промпт -> зелёная
```

```order av-q-2506
Сборка стала красной после смены модели векторов. Расставь действия.
1. посмотреть, какие вопросы стали промахами
2. решить, модель хуже или вопросы устарели
3. поправить причину или вернуть прежнюю модель
4. только потом менять планку
> Самый лёгкий способ получить зелёный цвет это опустить планку. Поэтому к такой правке всегда пишут объяснение.
```

```work
Зелёный значок в репозитории
Работодатель смотрит на вкладку Actions дольше, чем кажется. Там видно, что проект живой: сборки идут, экзамен запускается, падения чинятся. Не бойся красных строк в истории. Один раз покажи прямо: «вот здесь я сменил модель, экзамен упал на двух вопросах, вот правка». Это лучше любой фразы «забочусь о качестве».
```

## Что запомнить

- Одинаковое и дешёвое проверяем на каждый push, дорогое и переменчивое по расписанию.
- Планка лежит рядом с кодом и меняется только с объяснением.
- Секреты не попадают в сборки чужого кода.
