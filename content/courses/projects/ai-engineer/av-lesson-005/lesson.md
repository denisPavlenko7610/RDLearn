# Достать текст

Поиску нужен текст. В Markdown он лежит открыто, а PDF это не документ, а **чертёж**: «буква такая-то в точке такой-то». Программа угадывает из него строки, и угадывает не всегда. Наша задача взять что можно, сохранить номера страниц и честно отказаться, когда текста нет.

## Архив Горизонта

Кай принёс Ионе книгу. Она раскрыла её: на каждой странице наклеена фотография другой книги. «Читать можно, — сказал Кай, — только глазами». Иона поставила на полку с надписью «Ждёт того, кто умеет смотреть».

## Общая форма

Что бы ни пришло, на выходе одно: список страниц с номерами. Остальной проект не знает, что бывают разные файлы.

```python file src/archivist/reading.py
import re
from dataclasses import dataclass
from pathlib import Path

from pypdf import PdfReader
from pypdf.errors import PyPdfError


@dataclass(frozen=True)
class Page:
    number: int
    text: str


class UnreadableFile(Exception):
    """Its text is shown to the person who has uploaded the file."""


def read(path: Path, kind: str) -> list[Page]:
    pages = read_pdf(path) if kind == "pdf" else [Page(1, read_text(path))]
    pages = [page for page in pages if page.text]
    if not pages:
        raise UnreadableFile("В файле нет текста. Если это скан, сначала распознай его.")
    return pages


def read_text(path: Path) -> str:
    content = path.read_bytes()
    if b"\0" in content:
        raise UnreadableFile("Это не текстовый файл.")
    try:
        text = content.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = content.decode("cp1251", errors="replace")
    return text.replace("\r\n", "\n").strip()


def read_pdf(path: Path) -> list[Page]:
    try:
        reader = PdfReader(path)
        if reader.is_encrypted and not reader.decrypt(""):
            raise UnreadableFile("Файл закрыт паролем.")
        return [Page(number, join_lines(page.extract_text())) for number, page in enumerate(reader.pages, 1)]
    except PyPdfError as error:
        raise UnreadableFile("Файл повреждён или это не PDF.") from error


def join_lines(text: str) -> str:
    """A line of a PDF ends where the paper ends, so a sentence is put together again."""
    text = re.sub(r"(?<=\w)-\n(?=[a-zа-яё])", "", text)
    text = re.sub(r"(?<![.!?:;\n])\n(?=[a-zа-яё(«])", " ", text)
    return re.sub(r"[ \t]+", " ", text).strip()
```

```pairs av-q-501
Соедини строку и настоящий файл, ради которого она появилась.
utf-8-sig = Блокнот добавил в начало невидимый знак
cp1251 = текст из старой русской программы
b"\0" in content = картинку переименовали в notes.txt
decrypt("") = PDF «с защитой», у которого пустой пароль
> Каждая такая строка в чужом проекте это чья-то испорченная пятница.
```

## Склеить переносы

PDF помнит, где кончилась **бумага**, а не мысль. Посмотри, что делает последняя функция.

```python run
import re

def join_lines(text):
    text = re.sub(r"(?<=\w)-\n(?=[a-zа-яё])", "", text)
    text = re.sub(r"(?<![.!?:;\n])\n(?=[a-zа-яё(«])", " ", text)
    return re.sub(r"[ \t]+", " ", text).strip()

page = """Собака или кошка весом
до 8 кг едет в закрытой пере-
носке.
Место стоит   15 монет."""
print(join_lines(page))
```

```text output
Собака или кошка весом до 8 кг едет в закрытой переноске.
Место стоит 15 монет.
```

Строку склеили, если следующая началась с маленькой буквы, а эта не закончилась точкой. Правило несовершенно, и это нормально: оно исправляет девять случаев из десяти и не портит десятый.

```predict av-q-502
Слово с настоящим дефисом разорвалось на переносе. Что выйдет?
---
import re
print(re.sub(r"(?<=\w)-\n(?=[a-zа-яё])", "", "собака-\nпроводник"))
= собакапроводник
> Вот цена простого правила. Поиск по смыслу такое переживёт, а человек увидит в источнике саму страницу.
```

```quiz av-q-503
В PDF двести страниц, а текста ноль. Что делать первой версии?
- [ ] Записать документ пустым
- [x] Сказать человеку, что это скан и его нужно распознать
- [ ] Упасть с ошибкой
> Пустой документ в архиве хуже отказа: человек думает, что по нему ищут. Распознавание допишешь потом, место для него уже видно.
```

## Проверить

Для теста сделаем самый маленький настоящий PDF прямо в коде. Он же покажет, что внутри: набор пронумерованных кусочков и команда «написать строку в точке».

```python file tests/samples.py
def make_pdf(*pages: str) -> bytes:
    """The smallest real PDF: every page holds the lines of one text in a standard font."""
    objects = ["<< /Type /Catalog /Pages 2 0 R >>", "", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"]
    kids = []
    for page in pages:
        lines = " ".join(f"({line}) Tj T*" for line in page.splitlines())
        stream = f"BT /F1 12 Tf 14 TL 50 700 Td {lines} ET"
        objects.append(f"<< /Length {len(stream)} >>\nstream\n{stream}\nendstream")
        objects.append(
            f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents {len(objects)} 0 R"
            " /Resources << /Font << /F1 3 0 R >> >> >>"
        )
        kids.append(f"{len(objects)} 0 R")
    objects[1] = f"<< /Type /Pages /Kids [{' '.join(kids)}] /Count {len(kids)} >>"

    result, places = b"%PDF-1.4\n", []
    for number, body in enumerate(objects, 1):
        places.append(len(result))
        result += f"{number} 0 obj\n{body}\nendobj\n".encode()
    table = "".join(f"{place:010} 00000 n \n" for place in places)
    size = len(objects) + 1
    end = f"xref\n0 {size}\n0000000000 65535 f \n{table}trailer\n<< /Size {size} /Root 1 0 R >>\n"
    return result + f"{end}startxref\n{len(result)}\n%%EOF".encode()
```

```python file tests/test_reading.py
from pathlib import Path

import pytest

from archivist.reading import Page, UnreadableFile, read
from tests.samples import make_pdf


def write(tmp_path: Path, content: bytes) -> Path:
    path = tmp_path / "file"
    path.write_bytes(content)
    return path


def test_text_is_read_in_the_usual_encodings(tmp_path: Path):
    for encoding in ("utf-8", "utf-8-sig", "cp1251"):
        assert read(write(tmp_path, "Привет\r\nмир".encode(encoding)), "text") == [Page(1, "Привет\nмир")]


def test_a_pdf_keeps_the_numbers_of_its_pages(tmp_path: Path):
    path = write(tmp_path, make_pdf("Dogs need a\nlead.", "", "Cats do not."))

    assert read(path, "pdf") == [Page(1, "Dogs need a lead."), Page(3, "Cats do not.")]


@pytest.mark.parametrize(
    ("content", "kind", "words"),
    [
        (make_pdf(""), "pdf", "нет текста"),
        (b"not a pdf", "pdf", "повреждён"),
        (b"\x89PNG\0\0", "text", "не текстовый"),
        (b"  \n", "markdown", "нет текста"),
    ],
)
def test_a_bad_file_is_named_bad(tmp_path: Path, content: bytes, kind: str, words: str):
    with pytest.raises(UnreadableFile, match=words):
        read(write(tmp_path, content), kind)
```

```python file tests/__init__.py
```

```ini change pyproject.toml
     "pydantic-settings>=2.16",
+    "pypdf>=7.4",
     "python-multipart>=0.0.37",
```

Вторая страница пустая, и её нет в ответе, но третья осталась **третьей**. Номер возьмут в источник, и человек откроет ту самую страницу.

```bug av-q-504
Ссылки на источники в больших PDF показывают не те страницы. Где ошибка?
---
texts = [page.extract_text() for page in reader.pages]
texts = [text for text in texts if text]
pages = [Page(i, text) for i, text in enumerate(texts, 1)] <-
> Пронумеровали после того, как выбросили пустые. Нумеровать нужно до любых чисток.
```

```order av-q-505
Приходит новый вид файлов, DOCX. Расставь, что меняется.
1. функция, которая возвращает список страниц
2. строчка в списке видов
3. тест на хороший и на испорченный файл
> Нарезка, поиск и ответы об этом даже не узнают. Для этого и была общая форма.
```

```fill av-q-506
Человеку показываем…
---
document.problem = str(error) if isinstance(error, [[UnreadableFile|Exception|BaseException]]) else "Не получилось прочитать"
> Наш собственный текст писали для людей. Текст чужой ошибки может содержать пути и пароли.
```

```work
Данные съедают больше времени, чем модели
В настоящих проектах половина жалоб «помощник врёт» заканчивается на чтении файлов: таблица рассыпалась в столбик, колонтитул попал в середину предложения, две колонки склеились построчно. Поэтому умей быстро посмотреть, **что прочиталось**: позже мы покажем текст страницы прямо в интерфейсе. Для сложных таблиц и сканов на работе берут отдельные инструменты, например Docling, или модель, которая видит, а граница остаётся той же: на входе файл, на выходе страницы.
```

## Что запомнить

- Любой файл превращается в страницы с номерами, номера ставят до чисток.
- Негодный файл называют негодным понятными словами.
- Проверяй на странных файлах: хорошие и так прочитаются.
