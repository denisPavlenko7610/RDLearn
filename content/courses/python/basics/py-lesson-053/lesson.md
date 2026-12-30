# Fixtures

Дадим каждому тесту свежие данные, чтобы тесты не мешали друг другу.

## Архив Горизонта

Тесты проходили по одному и падали все вместе: первый клал в инвентарь ключ, а второй ждал пустой.

## Свежий объект на каждый тест

```python run
def make_inventory():
    return []

def test_add():
    items = make_inventory()
    items.append("ключ")
    assert items == ["ключ"]

def test_empty():
    assert make_inventory() == []

test_add()
test_empty()
print("оба прошли")
```

```text output
оба прошли
```

Fixture — подготовка, которую тест получает готовой. В pytest это функция с декоратором, а тест просит её по имени параметра:

```text
import pytest

@pytest.fixture
def inventory():
    return []

def test_add(inventory):
    inventory.append("ключ")
    assert inventory == ["ключ"]
```

Для каждого теста fixture выполняется заново.

```quiz py-q-227
Почему общий список на уровне модуля — плохая fixture?
- [x] Изменения одного теста видны другим
- [ ] Списки нельзя проверять через assert
- [ ] pytest не умеет читать переменные модуля
> Тесты должны проходить в любом порядке.
```

## Временная папка

```python run
import tempfile
from pathlib import Path

with tempfile.TemporaryDirectory() as folder:
    path = Path(folder) / "save.txt"
    path.write_text("уровень 3", encoding="utf-8")
    print(path.read_text(encoding="utf-8"))
print(path.exists())
```

```text output
уровень 3
False
```

Тесты с файлами не должны трогать настоящие данные. Временная папка создаётся для теста и удаляется после. В pytest готовая fixture `tmp_path` даёт такую папку как `Path`.

```pairs py-q-228
Соедини потребность и инструмент.
свежий список = своя fixture
временные файлы = tmp_path
уборка после теста = yield внутри fixture
несколько наборов = parametrize
> Подготовка и уборка живут отдельно от проверки.
```

## Найди ошибку

```python run
shared = []

def add(item):
    shared.append(item)
    return len(shared)

print(add("a"), add("b"))
```

```text output
1 2
```

Результат зависит от того, что вызывали раньше. Передавай список аргументом или создавай новый для каждого теста.

```work
conftest.py
Общие заготовки кладут в этот файл, и pytest сам их находит. Удобно, пока их десять. Когда заготовка тянет заготовку, а та третью, понять тест уже нельзя. Простую подготовку пишут прямо внутри.
```

## Что запомнить

- Каждый тест получает свежие данные.
- `tmp_path` защищает настоящие файлы.
- Порядок тестов не должен влиять на результат.
