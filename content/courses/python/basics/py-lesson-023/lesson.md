# Пути и текстовые файлы

Программа закончилась — и всё, что она помнила, исчезло. Чтобы запись дожила до завтра, её кладут в файл. Начнём с пути: он говорит, где файл лежит.

## Архив Горизонта

Рен получает два отчёта с одинаковым именем. Один лежит во временной папке проверки, другой — в архиве.

## Путь по частям

`Path` из модуля `pathlib` хранит путь и умеет его разбирать. Косая черта `/` присоединяет следующую часть.

```python run
from pathlib import Path

report = Path("archive") / "2032" / "report.txt"
print(report.as_posix())
print(report.name, report.stem, report.suffix)
print(report.parent.as_posix())
print(report.exists())
```

```text output
archive/2032/report.txt
report.txt report .txt
archive/2032
False
```

`Path` не создаёт файл, это только адрес. Поэтому `exists` честно ответил `False`.

```pairs
Соедини часть пути с ответом для `archive/2032/report.txt`.
name = report.txt
stem = report
suffix = .txt
parent = archive/2032
> `with_suffix(".bak")` дал бы рядом `report.bak`.
```

```quiz py-q-542
Почему `Path("a") / "b"`, а не `"a" + "/" + "b"`?
- [ ] Строки складывать нельзя
- [x] `Path` сам поставит правильную черту для Windows, macOS и Linux
- [ ] Так короче
> И не забудет её, и не поставит дважды.
```

```predict py-q-543
Что выведет программа?
---
from pathlib import Path

p = Path("logs/day.txt")
print(p.with_suffix(".bak").as_posix(), p.with_name("night.txt").as_posix())
print(p.is_absolute(), Path.home().is_absolute())
= logs/day.bak logs/night.txt
= False True
> Путь без черты в начале — **относительный**: его отсчитывают от папки, из которой запустили программу.
```

## Записать и прочитать

```python run
from pathlib import Path
from tempfile import TemporaryDirectory

with TemporaryDirectory() as folder:
    path = Path(folder) / "note.txt"
    path.write_text("связь", encoding="utf-8")
    print(path.read_text(encoding="utf-8"))
```

```text output
связь
```

`TemporaryDirectory` даёт временную папку, удобно для проб. Блок `with` закончился — папка удалена вместе с файлами.

```quiz py-q-165
Где окажется файл из TemporaryDirectory в браузерной среде?
- [x] Во временной файловой системе Python
- [ ] В системных загрузках
- [ ] В репозитории проекта
> Упражнение работает с виртуальной файловой системой Pyodide.
```

```fill py-q-166
Выбери пропущенную часть.
---
path = Path(folder) / "note.txt"
print(path.[[read_text|mkdir]](encoding="utf-8"))
> Если требуется число кодовых точек, прочитай файл как текст, затем посчитай длину строки.
```

```compare python
text = path.read_text(encoding="utf-8")
=== javascript typescript
const text = await readFile(path, "utf8");
> В Node.js readFile возвращает текст при указании кодировки.
=== java
String text = Files.readString(path, StandardCharsets.UTF_8);
> Files.readString принимает Path и кодировку.
=== csharp
string text = File.ReadAllText(path, System.Text.Encoding.UTF8);
> Метод читает весь файл с выбранной кодировкой.
=== c cpp
FILE *file = fopen(path, "rb");
/* байты читает fread, файл закрывает fclose */
> fopen открывает файл, а чтение и закрытие выполняются отдельно.
=== php
$text = file_get_contents($path);
> file_get_contents возвращает содержимое. Для другой кодировки нужна конвертация.
=== go
data, err := os.ReadFile(path)
> ReadFile возвращает байты и ошибку отдельно.
=== kotlin
val text = path.toFile().readText(Charsets.UTF_8)
> readText читает текст с указанной кодировкой.
=== swift
let text = try String(contentsOf: url, encoding: .utf8)
> String загружает текст из URL файла и может сообщить об ошибке.
=== rust
let text = std::fs::read_to_string(path)?;
> read_to_string читает UTF-8 и сообщает об ошибке через Result.
```

`write_text` **заменяет** всё, что было в файле. Предупреждения не будет.

```predict py-q-544
Что выведет программа?
---
from pathlib import Path

path = Path("notes.txt")
path.write_text("первое", encoding="utf-8")
path.write_text("второе", encoding="utf-8")
print(path.read_text(encoding="utf-8"))
path.unlink()
print(path.exists())
= второе
= False
> Первая запись пропала. `unlink` удаляет файл.
```

```python run crash
from pathlib import Path

print(Path("нет_такого.txt").read_text(encoding="utf-8"))
```

```quiz py-q-545
Зачем каждый раз писать `encoding="utf-8"`?
- [ ] Иначе ошибка
- [ ] Чтобы файл был меньше
- [x] Чтобы файл одинаково читался на любом компьютере
> На старых Windows без этого взялась бы другая кодировка, и вместо имён была бы каша.
```

## Строка за строкой

`read_text` читает файл целиком. Для большого файла лучше `open`: он отдаёт строки по одной.

```python run
from pathlib import Path

path = Path("journal.txt")
path.write_text("обход\nнасос\nдверь\n", encoding="utf-8")

with path.open(encoding="utf-8") as file:
    for number, line in enumerate(file, start=1):
        print(number, repr(line))
```

```text output
1 'обход\n'
2 'насос\n'
3 'дверь\n'
```

У каждой строки в конце остался `\n`. Обычно его сразу убирают: `line.rstrip("\n")`.

```predict py-q-546
Что выведет программа?
---
from pathlib import Path

path = Path("a.txt")
path.write_text("да\nнет\n", encoding="utf-8")
print(path.read_text(encoding="utf-8").splitlines())
print(path.read_text(encoding="utf-8").split("\n"))
= ['да', 'нет']
= ['да', 'нет', '']
> `splitlines` понимает, что последний перенос — это конец строки, а не ещё одна пустая.
```

Второй аргумент `open` — **режим**: что собираемся делать.

```pairs
Соедини режим с действием.
"r" = читать, так по умолчанию
"w" = писать с чистого листа
"a" = дописывать в конец
"x" = создать, но только если файла ещё нет
"rb" = читать байты
> `"w"` стирает файл в момент открытия, ещё до первой записи.
```

```python run
from pathlib import Path

path = Path("log.txt")
for text in ["вход", "выход"]:
    with path.open("a", encoding="utf-8") as file:
        file.write(text + "\n")

print(path.read_text(encoding="utf-8"))
```

```text output
вход
выход

```

```bug
После перезапуска в журнале остаётся одна запись. Где ошибка?
---
from pathlib import Path
with Path("log.txt").open("w", encoding="utf-8") as file:  <-
    file.write("новая запись\n")
> Режим `"w"` стирает прежнее. Для журнала нужен `"a"`.
```

```python run
from pathlib import Path

path = Path("letter.txt")
path.write_text("Я", encoding="utf-8")
print(len(path.read_bytes()))
print(len(path.read_text(encoding="utf-8")))
```

```text output
2
1
```

Байтов два, буква одна. Если нужна длина текста, читай файл как текст.

## Зачем with

Открытый файл нужно закрыть: пока он открыт, запись может лежать в памяти, а на Windows другая программа не сможет его удалить. `with` закроет сам, даже если внутри случилась ошибка.

```quiz py-q-547
Что будет, если внутри `with` программа упадёт?
- [x] Файл всё равно закроется
- [ ] Останется открытым
- [ ] Удалится
> За это `with` и любят. Как он устроен, узнаешь в уроке о контекстных менеджерах.
```

## Папки

```python run
from pathlib import Path

archive = Path("archive")
(archive / "june").mkdir(parents=True, exist_ok=True)
(archive / "june" / "day1.txt").write_text("тихо", encoding="utf-8")
(archive / "june" / "day2.txt").write_text("ветер", encoding="utf-8")
(archive / "readme.md").write_text("об архиве", encoding="utf-8")

for path in sorted(archive.rglob("*.txt")):
    print(path.as_posix(), path.stat().st_size)
```

```text output
archive/june/day1.txt 8
archive/june/day2.txt 10
```

`mkdir` создаёт папку: `parents=True` — вместе с внешними, `exist_ok=True` — не ругаться, если уже есть. `rglob` ищет по шаблону во всех вложенных папках, а `glob` — только в самой папке.

```quiz py-q-548
Зачем здесь `sorted`?
- [x] Порядок файлов система не обещает
- [ ] Чтобы искать быстрее
- [ ] Иначе `rglob` не сработает
> На твоём компьютере порядок может быть одним, на сервере — другим.
```

```fill py-q-549
Нужны только файлы прямо в папке, без вложенных. Что вставить?
---
from pathlib import Path
for path in Path("archive").[[glob|rglob|find]]("*.md"):
    print(path.name)
> Буква `r` в `rglob` значит «рекурсивно», то есть вглубь.
```

## Два отчёта с одним именем

Рен хочет сохранять отчёт, но не затирать прежний. Если имя занято, добавим номер.

```python run
from pathlib import Path

def free_path(path):
    """Свободное имя рядом с path: report.txt, report-2.txt, report-3.txt."""
    if not path.exists():
        return path
    number = 2
    while True:
        candidate = path.with_stem(f"{path.stem}-{number}")
        if not candidate.exists():
            return candidate
        number += 1

def save_report(folder, text):
    folder.mkdir(parents=True, exist_ok=True)
    path = free_path(folder / "report.txt")
    path.write_text(text, encoding="utf-8")
    return path

archive = Path("archive")
print(save_report(archive, "утро: тихо").as_posix())
print(save_report(archive, "вечер: ветер").as_posix())
for path in sorted(archive.iterdir()):
    print(path.name, "→", path.read_text(encoding="utf-8"))
```

```text output
archive/report.txt
archive/report-2.txt
report-2.txt → вечер: ветер
report.txt → утро: тихо
```

```quiz py-q-550
Что стоит сделать, прежде чем удалять или заменять чужие файлы программой?
- [ ] Ничего
- [ ] Запустить дважды
- [x] Сначала напечатать список того, что она собирается тронуть
> «Сначала покажи, потом делай» спасло не один архив.
```

```work
Файл, записанный наполовину
Свет погас посреди записи, и настройки пропали. Поэтому пишут рядом, во временный файл, а потом одним движением `replace` ставят на место. Старый файл жив до последней секунды.
```

## Что запомнить

- `Path("a") / "b.txt"` собирает путь, а файл не создаёт.
- `read_text` и `write_text` — для маленьких файлов, `with path.open()` — для больших и для дозаписи.
- `"w"` стирает прежнее, `"a"` дописывает, `"x"` создаёт только новый.
- Всегда указывай `encoding="utf-8"`.
- `with` закроет файл даже при ошибке.
- `glob` смотрит в папке, `rglob` — вглубь. Порядок наведёт `sorted`.
