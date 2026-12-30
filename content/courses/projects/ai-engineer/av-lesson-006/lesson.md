# Нарезать по смыслу

Модели не дают весь архив, ей дают **куски**, которые подходят к вопросу. Каким будет кусок, таким будет и ответ. Слишком маленький теряет смысл, слишком большой приносит шум. Режем там, где резал бы человек: по заголовкам, абзацам и только в крайнем случае по предложениям.

## Архив Горизонта

Зоя сделала карточки к архиву. На одной написано: «Стоит 15 монет». Что стоит? Куда? Карточка молчит. Теперь на каждой карточке сверху дорожка: «Животные, Собаки и кошки». Карточки заговорили.

## Кусок знает, откуда он

```python file src/archivist/chunks.py
import re
from collections.abc import Iterator
from dataclasses import dataclass, replace

from archivist.reading import Page

HEADING = re.compile(r"(#{1,6})\s+(.+)")
LIMIT = 900


@dataclass(frozen=True)
class Piece:
    """A part of a document that makes sense by itself: it knows its page and the headings above it."""

    page: int
    heading: str
    text: str


def cut(pages: list[Page], limit: int = LIMIT) -> list[Piece]:
    pieces: list[Piece] = []
    path: list[tuple[int, str]] = []
    for page in pages:
        for block in re.split(r"\n\s*\n", page.text):
            if heading := HEADING.fullmatch(block.strip()):
                level = len(heading[1])
                path = [step for step in path if step[0] < level] + [(level, heading[2].strip())]
                continue
            where = " / ".join(title for _, title in path)
            for part in split_long(block.strip(), limit):
                last = pieces[-1] if pieces else None
                same_place = last and (last.page, last.heading) == (page.number, where)
                if same_place and len(last.text) + len(part) + 2 <= limit:
                    pieces[-1] = replace(last, text=f"{last.text}\n\n{part}")
                else:
                    pieces.append(Piece(page.number, where, part))
    return pieces


def split_long(block: str, limit: int) -> Iterator[str]:
    """A paragraph longer than the limit is cut between sentences, and a giant sentence between words."""
    while len(block) > limit:
        ends = [match.end() for match in re.finditer(r"[.!?…]\s+|\n", block[:limit])]
        end = ends[-1] if ends else block.rfind(" ", 0, limit) + 1 or limit
        yield block[:end].strip()
        block = block[end:].strip()
    if block:
        yield block
```

```quiz av-q-601
Заголовок «Собаки и кошки» не попал в текст куска. Не потеряли ли мы его?
- [ ] Потеряли, это ошибка
- [x] Он лежит рядом, в поле `heading`, и поедет вместе с куском и в поиск, и в модель
- [ ] Заголовки не нужны
> «Стоит 15 монет» без него бессмысленно. Дорожка заголовков стоит десяток токенов и спасает половину ответов.
```

Посмотрим на наш документ. Вот та же идея без деталей.

```python run
import re

TEXT = """# Животные на борту

Действует с 1 марта.

## Собаки и кошки

Собака до 8 кг едет в каюте.

Место стоит 15 монет.

## Документы

Нужна справка."""

path, pieces = [], []
for block in re.split(r"\n\s*\n", TEXT):
    if heading := re.fullmatch(r"(#+)\s+(.+)", block):
        level = len(heading[1])
        path = [step for step in path if step[0] < level] + [(level, heading[2])]
        continue
    where = " / ".join(title for _, title in path)
    if pieces and pieces[-1][0] == where:
        pieces[-1][1] += " | " + block
    else:
        pieces.append([where, block])

for where, text in pieces:
    print(f"[{where}] {text}")
```

```text output
[Животные на борту] Действует с 1 марта.
[Животные на борту / Собаки и кошки] Собака до 8 кг едет в каюте. | Место стоит 15 монет.
[Животные на борту / Документы] Нужна справка.
```

```walk
path = [(1, "Животные"), (2, "Собаки"), (3, "Щенки")]
level, title = 2, "Документы"
path = [step for step in path if step[0] < level]
path = path + [(level, title)]
print(path)
---
Мы читаем раздел «Щенки» внутри «Собаки».
> 1
Встретился новый заголовок второго уровня.
> 2
Уходят все, кто не выше его: и «Собаки», и «Щенки».
> 3
На их место встал «Документы».
> 4
Дорожка снова верная: «Животные / Документы».
> 5
```

## Насколько большой

Девятьсот знаков это примерно двести пятьдесят токенов, один-два абзаца. Число не из учебника: в одиннадцатом уроке мы **измерим** поиск и сможем его менять, глядя на результат.

```predict av-q-602
Абзацы по 400, 400 и 300 знаков, предел 900. Сколько кусков выйдет?
---
pieces, size = 1, 0
for length in [400, 400, 300]:
    if size and size + length > 900:
        pieces, size = pieces + 1, 0
    size += length
print(pieces)
= 2
> Третий абзац не поместился и начал новый кусок. Пополам не режем: абзац это готовая мысль.
```

```pairs av-q-603
Соедини способ нарезки и его слабое место.
Ровно по 500 знаков = рвёт слова и мысли
Одно предложение = «Стоит 15 монет», а что стоит, неизвестно
Весь документ = в вектор влезает всё сразу и ничего точно
По заголовкам и абзацам = документ без заголовков придётся резать хуже
> Поэтому у нас лестница: заголовок, абзац, предложение, слово. Каждая ступень только когда не вышла верхняя.
```

```bug av-q-604
Из документа пропали куски. Где?
---
for part in split_long(block, limit):
    if len(pieces[-1].text) + len(part) > limit:
        continue <-
    pieces[-1] = replace(pieces[-1], text=pieces[-1].text + part)
> `continue` перешагнул через сам абзац: в старый кусок он не поместился, а новый никто не начал. Такое ловит тест «ничего не потерялось».
```

## Тесты на то, что важно

```python file tests/test_chunks.py
from pathlib import Path

from archivist.chunks import cut
from archivist.reading import Page, read


def test_a_piece_carries_the_headings_above_it():
    pieces = cut(read(Path("examples/pets.md"), "markdown"))

    assert [piece.heading for piece in pieces] == [
        "Животные на борту",
        "Животные на борту / Собаки и кошки",
        "Животные на борту / Птицы и другие животные",
        "Животные на борту / Документы",
    ]
    assert "15 монет" in pieces[1].text


def test_nothing_is_lost_and_nothing_is_too_long():
    text = "Первое предложение. " * 100 + "\n\n" + "слово" * 100 + "\n\nКонец."

    pieces = cut([Page(1, text)], limit=300)

    assert max(len(piece.text) for piece in pieces) <= 300
    assert "".join("".join(piece.text for piece in pieces).split()) == "".join(text.split())


def test_a_piece_never_joins_two_pages():
    pieces = cut([Page(1, "# Правила\n\nРаз."), Page(4, "Два.")])

    assert [(piece.page, piece.heading, piece.text) for piece in pieces] == [
        (1, "Правила", "Раз."),
        (4, "Правила", "Два."),
    ]
```

Второй тест проверяет не пример, а **свойство**: сколько ни режь, ни одна буква не пропала и ни один кусок не вырос. Такие тесты ловят то, о чём ты не подумал.

```fill av-q-605
Кусок из страницы 4 должен помнить заголовок со страницы 1. Поэтому дорожку заголовков обнуляют…
---
reset_when = "[[новый документ|новая страница|новый абзац]]"
> Раздел продолжается через страницы. А вот текст двух страниц в один кусок не смешиваем: у куска один номер страницы.
```

```order av-q-606
Поиск находит не то. Расставь, что проверить про куски.
1. прочитать глазами кусок, где есть ответ
2. понятен ли он без соседей
3. не разорван ли ответ между двумя кусками
4. менять предел и мерить на наборе вопросов
> Первый шаг занимает минуту и находит причину чаще, чем кажется.
```

```work
Не усложняй без замера
Есть умные способы: резать там, где меняется смысл, просить модель написать к каждому куску пояснение, хранить маленькие куски и отдавать большие. Каждый стоит денег или времени при загрузке. Начинают с простого, как у нас, и добавляют умное, только если набор вопросов показал выгоду. Фраза «попробовал три способа, вот таблица, оставил простой» звучит на собеседовании лучше, чем самый модный из них.
```

## Что запомнить

- Режем по заголовкам и абзацам, предложения и слова в крайнем случае.
- Кусок несёт дорожку заголовков и номер страницы.
- Проверяй свойства: ничего не потеряно, ничего не выросло.
