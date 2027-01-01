# Автоматизация файлов

Найдём нужные файлы и сначала покажем, что собираемся с ними сделать.

## Архив Горизонта

Скрипт переименования фотографий отработал за секунду и положил три разных снимка под одно имя.

## Найти по расширению

```python run
import tempfile
from pathlib import Path

with tempfile.TemporaryDirectory() as folder:
    root = Path(folder)
    for name in ["b.png", "a.PNG", "note.txt"]:
        (root / name).write_text("x")
    print(sorted(p.name for p in root.iterdir() if p.suffix.lower() == ".png"))
```

```text output
['a.PNG', 'b.png']
```

`Path` из `pathlib` — удобный объект пути. `suffix` даёт расширение, `lower()` нужен, чтобы `.PNG` не потерялся. `rglob("*.png")` обходит и вложенные папки, но на Linux не найдёт `.PNG`: шаблон там различает регистр. Порядок выдачи не гарантирован, поэтому результат сортируют.

```quiz py-q-247
Почему результат поиска файлов стоит отсортировать?
- [x] Порядок выдачи зависит от системы
- [ ] Иначе файлы не откроются
- [ ] Так они занимают меньше места
> Одинаковый порядок делает работу повторяемой.
```

```pairs
Соедини вызов с тем, что он найдёт.
root.glob("*.png") = снимки в самой папке
root.rglob("*.png") = снимки и во всех вложенных
root.glob("*/log.txt") = log.txt на один уровень глубже
root.iterdir() = всё подряд, и папки тоже
> Шаблон `**` значит «любая глубина»: `root.glob("**/*.png")` — то же, что `rglob`.
```

```python run
from pathlib import Path

root = Path("photos")
(root / "june").mkdir(parents=True)
for name, size in [("a.png", 10), ("june/b.PNG", 300), ("june/note.txt", 5)]:
    (root / name).write_bytes(b"x" * size)

pictures = [p for p in root.rglob("*") if p.is_file() and p.suffix.lower() == ".png"]
for path in sorted(pictures, key=lambda p: p.stat().st_size, reverse=True):
    print(path.as_posix(), path.stat().st_size)
```

```text output
photos/june/b.PNG 300
photos/a.png 10
```

```quiz py-q-866
Почему сначала `is_file()`?
- [ ] Чтобы искать быстрее
- [ ] Без него `rglob` не работает
- [x] Папку тоже могут назвать `old.png`
> Чужая папка полна сюрпризов. Проверяй то, на что рассчитываешь.
```

```predict py-q-867
Что выведет программа?
---
from pathlib import Path

for name in ["photo.tar.gz", ".gitignore", "README"]:
    p = Path(name)
    print(repr(p.stem), repr(p.suffix))
= 'photo.tar' '.gz'
= '.gitignore' ''
= 'README' ''
> Расширение — только последнее. У имени с точкой в начале его нет.
```

Копировать, переносить и удалять умеют `shutil` и сам `Path`.

```pairs
Соедини вызов с действием.
shutil.copy2(a, b) = копия вместе с датой файла
shutil.move(a, b) = перенести, даже на другой диск
path.rename(b) = переименовать рядом
path.unlink() = удалить файл
shutil.rmtree(folder) = удалить папку со всем содержимым
> Последние два не кладут в корзину. Вернуть будет нечего.
```

## Сначала план

```python run
def plan(names, prefix):
    result = {}
    for number, name in enumerate(sorted(names), start=1):
        ext = name.rsplit(".", 1)[-1].lower()
        result[name] = f"{prefix}_{number:03}.{ext}"
    return result

for old, new in plan(["b.PNG", "a.jpg"], "shift").items():
    print(old, "->", new)
```

```text output
a.jpg -> shift_001.jpg
b.PNG -> shift_002.png
```

Dry-run — запуск, который только показывает план и ничего не меняет. Человек проверяет его и лишь потом разрешает выполнение. Перед настоящим переименованием проверяют, что новые имена не повторяются и не занимают существующие файлы.

```order py-q-248
Расставь безопасное переименование.
1. собрать список файлов
2. построить план
3. проверить конфликты имён
4. выполнить после подтверждения
> Изменения идут последними.
```

```quiz py-q-868
Чем dry-run лучше, чем «я внимательно прочитал код»?
- [ ] Он быстрее
- [ ] Ничем
- [x] Видно, что случится именно с этими файлами
> Код может быть верным, а папка — неожиданной.
```

```predict py-q-869
Что выведет программа?
---
names = ["10.jpg", "9.jpg", "1.jpg"]
print(sorted(names))
print(sorted(names, key=lambda n: int(n.split(".")[0])))
= ['1.jpg', '10.jpg', '9.jpg']
= ['1.jpg', '9.jpg', '10.jpg']
> По алфавиту «10» идёт раньше «9». Если в именах числа, сортируй числами.
```

```order
Расставь шаги программы, которая меняет файлы.
1. Найти подходящие файлы
2. Составить план: что во что превратится
3. Проверить план на совпадения имён
4. Показать план человеку
5. Выполнить и записать, что сделано
> Первые четыре шага ничего не меняют.
```

```python run crash
from collections import Counter

def check(plan):
    twice = [name for name, n in Counter(plan.values()).items() if n > 1]
    if twice:
        raise ValueError(f"одно имя для нескольких файлов: {twice}")

check({"a.png": "a.bak", "a.jpg": "a.bak"})
```

Программа остановилась **до** того, как что-то потерялось.

## Найди ошибку

```python run
names = ["a.png", "a.jpg"]
new = [name.split(".")[0] + ".bak" for name in names]
print(new)
```

```text output
['a.bak', 'a.bak']
```

Два файла получат одно имя, и один пропадёт. Проверь, что `len(set(new)) == len(new)`.

```work
Сначала покажи, что сделаешь
Режим `--dry-run` печатает план и ничего не трогает. Скрипт, который удаляет или переименовывает, без него не запускают. И проверяют путь: пустая переменная однажды превратила «удали папку» в «удали всё».
```

## Имя занято

Новое имя может совпасть не только с соседом по плану, но и с файлом, который уже лежит в папке.

```python run
from pathlib import Path

folder = Path("photos")
folder.mkdir()
for name in ["a.jpg", "b.jpg", "shift_001.jpg"]:
    (folder / name).write_text(name)

plan = {"a.jpg": "shift_001.jpg", "b.jpg": "shift_002.jpg"}

def problems(folder, plan):
    found = []
    for old, new in plan.items():
        if not (folder / old).exists():
            found.append(f"{old}: пропал")
        if (folder / new).exists() and new not in plan:
            found.append(f"{new}: уже есть")
    return found

print(problems(folder, plan))
```

```text output
['shift_001.jpg: уже есть']
```

```quiz py-q-870
Что сделал бы `rename` на занятое имя в Linux и macOS?
- [x] Молча заменил бы старый файл
- [ ] Выдал бы ошибку
- [ ] Добавил бы номер
> На Windows была бы ошибка. Не полагайся ни на то, ни на другое: проверяй сам.
```

## Чтобы можно было вернуть

Запиши, что сделал. Тогда всё легко откатить.

```python run
import json
from pathlib import Path

folder = Path("photos")
folder.mkdir()
for name in ["b.PNG", "a.jpg"]:
    (folder / name).write_text(name)

def apply(folder, plan):
    done = {}
    for old, new in plan.items():
        (folder / old).rename(folder / new)
        done[new] = old
    (folder / "undo.json").write_text(json.dumps(done), encoding="utf-8")

def undo(folder):
    done = json.loads((folder / "undo.json").read_text(encoding="utf-8"))
    for new, old in done.items():
        (folder / new).rename(folder / old)
    (folder / "undo.json").unlink()

def names(folder):
    return sorted(p.name for p in folder.iterdir())

apply(folder, {"a.jpg": "shift_001.jpg", "b.PNG": "shift_002.png"})
print(names(folder))
undo(folder)
print(names(folder))
```

```text output
['shift_001.jpg', 'shift_002.png', 'undo.json']
['a.jpg', 'b.PNG']
```

```quiz py-q-871
Чем ещё можно подстраховаться, если файлы важные?
- [x] Сделать копию папки перед запуском
- [ ] Ничем
- [ ] Запускать ночью
> А удаляемое сначала переносить в папку «корзина» и чистить её через месяц.
```

## Одинаковые снимки

Два файла с разными именами могут быть одним и тем же снимком. Сравним **содержимое** через отпечаток.

```python run
import hashlib
from pathlib import Path

folder = Path("photos")
folder.mkdir()
for name, data in [("a.jpg", b"sea"), ("copy.jpg", b"sea"), ("b.jpg", b"port")]:
    (folder / name).write_bytes(data)

groups = {}
for path in sorted(folder.iterdir()):
    mark = hashlib.sha256(path.read_bytes()).hexdigest()
    groups.setdefault(mark, []).append(path.name)

for same in groups.values():
    if len(same) > 1:
        print("одно и то же:", same)
```

```text output
одно и то же: ['a.jpg', 'copy.jpg']
```

```quiz py-q-872
Почему сначала стоит сравнить размеры?
- [ ] Размер точнее отпечатка
- [ ] Так красивее
- [x] Файлы разного размера точно разные, и читать их целиком не нужно
> Отпечаток большого видео считается долго, а размер известен сразу.
```

## Чужие слова в пути

```python run crash
from pathlib import Path

def safe_path(folder, name):
    path = (folder / name).resolve()
    if not path.is_relative_to(folder.resolve()):
        raise ValueError(f"{name}: выходит из папки")
    return path

root = Path("uploads")
print(safe_path(root, "photo.jpg").name)
safe_path(root, "../../secret.txt")
```

```quiz py-q-873
Откуда берётся имя вроде `../../secret.txt`?
- [x] Его присылает тот, кто хочет дотянуться до чужих файлов
- [ ] Из опечатки
- [ ] Так называются системные файлы
> Имя файла, которое пришло снаружи, — такой же ввод, как и всё остальное.
```

## Снимки, которые не пропадут

Соберём переименование целиком: найти, спланировать, проверить, показать и только потом сделать.

```python run
from collections import Counter
from pathlib import Path

folder = Path("photos")
folder.mkdir()
for name in ["gate.PNG", "gate.jpg", "crane.jpg", "note.txt"]:
    (folder / name).write_text(name)

PICTURES = {".png", ".jpg"}

def make_plan(folder, prefix):
    files = sorted((p for p in folder.iterdir() if p.suffix.lower() in PICTURES), key=lambda p: p.name)
    return {p: p.with_name(f"{prefix}_{n:03}{p.suffix.lower()}") for n, p in enumerate(files, start=1)}

def check(plan):
    twice = [p.name for p, n in Counter(plan.values()).items() if n > 1]
    taken = [p.name for p in plan.values() if p.exists() and p not in plan]
    if twice or taken:
        raise ValueError(f"повторы {twice}, заняты {taken}")

def rename_all(folder, prefix, yes=False):
    plan = make_plan(folder, prefix)
    check(plan)
    for old, new in plan.items():
        print(old.name, "→", new.name)
        if yes:
            old.rename(new)
    print("готово" if yes else "это план, для запуска добавь --yes")

rename_all(folder, "shift")
rename_all(folder, "shift", yes=True)
print(sorted(p.name for p in folder.iterdir()))
```

```text output
crane.jpg → shift_001.jpg
gate.PNG → shift_002.png
gate.jpg → shift_003.jpg
это план, для запуска добавь --yes
crane.jpg → shift_001.jpg
gate.PNG → shift_002.png
gate.jpg → shift_003.jpg
готово
['note.txt', 'shift_001.jpg', 'shift_002.png', 'shift_003.jpg']
```

```quiz py-q-874
Почему три снимка больше не окажутся под одним именем?
- [ ] Их стало меньше
- [x] У каждого свой номер, а совпадения проверяются заранее
- [ ] Python не даст
> И человек видит план до того, как что-то изменится.
```

## Что запомнить

- `glob` — в папке, `rglob` — вглубь. Проверяй `is_file()` и приводи расширение к одному регистру.
- Найти, спланировать, проверить, показать, выполнить.
- Проверяй совпадения внутри плана и с тем, что уже есть.
- Записывай сделанное, чтобы можно было вернуть. `unlink` и `rmtree` мимо корзины.
- Имя, пришедшее снаружи, не должно выводить из папки.
