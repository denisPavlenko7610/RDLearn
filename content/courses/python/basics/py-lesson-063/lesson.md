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

`Path` из `pathlib` — удобный объект пути. `suffix` даёт расширение, `lower()` нужен, чтобы `.PNG` не потерялся. `rglob("*.png")` обходит и вложенные папки. Порядок выдачи не гарантирован, поэтому результат сортируют.

```quiz py-q-247
Почему результат поиска файлов стоит отсортировать?
- [x] Порядок выдачи зависит от системы
- [ ] Иначе файлы не откроются
- [ ] Так они занимают меньше места
> Одинаковый порядок делает работу повторяемой.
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

## Что запомнить

- Расширения сравнивают в нижнем регистре.
- Сначала план, потом изменения.
- Проверяют повторы новых имён.
