# Проект: агент игровых ресурсов

Проверим список ресурсов игры и предложим исправления, ничего не переписывая.

## Архив Горизонта

Текстура двери значилась в списке дважды с разными путями. Загружалась то одна, то другая.

## Manifest и его проверка

Manifest — список ресурсов игры: идентификатор, тип, путь.

```python run
manifest = [
    {"id": "door", "type": "texture", "path": "art/door.png"},
    {"id": "door", "type": "texture", "path": "art/door2.png"},
    {"id": "beep", "type": "sound", "path": "snd/beep.txt"},
]
EXT = {"texture": ".png", "sound": ".wav"}

seen, problems = set(), []
for item in manifest:
    if item["id"] in seen:
        problems.append(f"повтор id {item['id']}")
    seen.add(item["id"])
    if not item["path"].endswith(EXT[item["type"]]):
        problems.append(f"тип файла {item['path']}")
print(problems)
```

```text output
['повтор id door', 'тип файла snd/beep.txt']
```

Проверяют уникальность идентификаторов, соответствие типа расширению и наличие файла. Всё это делает обычный код, без модели.

## Предложения вместо записи

```python run
def suggest(problem):
    if problem.startswith("повтор id "):
        return "переименовать второй ресурс " + problem.removeprefix("повтор id ")
    return "заменить файл: " + problem.removeprefix("тип файла ")

for p in ["повтор id door", "тип файла snd/beep.txt"]:
    print(suggest(p))
```

```text output
переименовать второй ресурс door
заменить файл: snd/beep.txt
```

Агент возвращает предложения списком. Manifest меняется только после подтверждения человека, а после изменения проверка запускается снова.

```quiz ai-q-276
Почему агент не переписывает manifest сам?
- [x] Ошибочное переименование может сломать ссылки в игре
- [ ] Python не умеет писать файлы
- [ ] Человеку нечем заняться
> Изменения в ресурсах проверяет человек.
```

```order ai-q-277
Расставь работу агента ресурсов.
1. прочитать manifest
2. найти нарушения кодом
3. предложить исправления
4. после согласия изменить и проверить снова
> Повторная проверка ловит новые ошибки.
```

## Найди ошибку

```python run
paths = ["art/A.PNG"]
print([p for p in paths if not p.endswith(".png")])
```

```text output
['art/A.PNG']
```

Расширение в верхнем регистре посчитано ошибкой. Сравнивай `p.lower().endswith(".png")`.

## Что запомнить

- Проверки ресурсов — обычный код.
- Агент предлагает, а не переписывает.
- После изменений проверяют снова.
