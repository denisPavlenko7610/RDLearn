# Checkpoint

Сохраним прогресс, чтобы после сбоя продолжить, а не начинать сначала.

## Архив Горизонта

Агент обработал сорок ящиков из пятидесяти и отключился. Утром он начал с первого.

## Сохраняй после каждого шага

```python run
import json

def work(items, saved):
    state = json.loads(saved) if saved else {"next": 0, "total": 0}
    for index in range(state["next"], len(items)):
        if items[index] is None:
            break
        state["total"] += items[index]
        state["next"] = index + 1
    return json.dumps(state)

first = work([5, 3, None, 2], "")
print(first)
print(work([5, 3, 4, 2], first))
```

```text output
{"next": 2, "total": 8}
{"next": 4, "total": 14}
```

Checkpoint — сохранённое состояние, с которого можно продолжить. В нём всё нужное для следующего шага: что уже сделано и что получено. Записывают после каждого завершённого шага.

`None` в примере изображает сбой на третьем предмете. Второй запуск начинается с него, а первые два не пересчитываются.

```quiz ai-q-228
Когда обновлять checkpoint?
- [x] После того, как шаг действительно завершён
- [ ] Перед шагом, чтобы не забыть
- [ ] Только в конце всей задачи
> Отметка до выполнения потеряет шаг при сбое.
```

## Надёжная запись

```python run
import os
import tempfile

with tempfile.TemporaryDirectory() as folder:
    path = os.path.join(folder, "state.json")
    with open(path + ".tmp", "w") as file:
        file.write('{"next": 3}')
    os.replace(path + ".tmp", path)
    with open(path) as file:
        print(file.read())
```

```text output
{"next": 3}
```

Если писать прямо в файл и упасть на середине, останется обрывок. Поэтому пишут во временный файл рядом и заменяют старый одним действием `os.replace`.

```order ai-q-229
Расставь восстановление после сбоя.
1. прочитать последний checkpoint
2. проверить, что он цел
3. продолжить со следующего шага
4. записывать новые отметки
> Без проверки можно продолжить с испорченного состояния.
```

## Найди ошибку

```python run
state = {"next": 0}
items = ["a", "b"]
state["next"] = len(items)
print(state["next"], "обработано: 0")
```

```text output
2 обработано: 0
```

Отметка говорит «всё сделано», а работа не начиналась. Сдвигай `next` только после обработки предмета.

## Что запомнить

- Checkpoint хранит всё нужное для продолжения.
- Отметку ставят после шага.
- Файл заменяют целиком, а не переписывают по частям.
