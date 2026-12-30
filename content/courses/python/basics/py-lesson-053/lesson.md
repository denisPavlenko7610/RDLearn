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

```walk
@pytest.fixture
def inventory():
    return ["карта"]
def test_add(inventory):
    inventory.append("ключ")
    assert len(inventory) == 2
def test_first(inventory):
    assert inventory == ["карта"]
---
Подготовка с именем `inventory`
> 1-3
Тест просит её по имени параметра. pytest вызвал функцию и передал список
> 4
Этот список изменили
> 5-6
Для второго теста подготовка выполнена заново: ключа нет
> 7-8
```

Проверим на настоящем pytest: оба теста проходят, хотя первый менял список.

```fastapi run
import pytest

@pytest.fixture
def inventory():
    return ["карта"]

def test_add(inventory):
    inventory.append("ключ")
    assert len(inventory) == 2

def test_first(inventory):
    assert inventory == ["карта"]
```

```text output
..                                                                       [100%]
2 passed
```

Чтобы увидеть механику, соберём её сами: посмотрим имена параметров и подставим готовое.

```python run
import inspect

def inventory():
    return ["карта"]

def robot():
    return {"charge": 100}

fixtures = {"inventory": inventory, "robot": robot}

def test_add(inventory):
    inventory.append("ключ")
    assert len(inventory) == 2

def test_both(inventory, robot):
    assert inventory == ["карта"] and robot["charge"] == 100

for test in [test_add, test_both]:
    names = inspect.signature(test).parameters
    test(**{name: fixtures[name]() for name in names})
    print("✓", test.__name__, list(names))
```

```text output
✓ test_add ['inventory']
✓ test_both ['inventory', 'robot']
```

```quiz py-q-788
Почему во втором тесте ключа нет?
- [ ] Тесты запущены в другом порядке
- [ ] Ключ удалили
- [x] `inventory()` вызвали снова, и это новый список
> Один вызов подготовки — один тест.
```

```python run crash
shared = ["карта"]

def test_add():
    shared.append("ключ")
    assert len(shared) == 2

def test_first():
    assert shared == ["карта"], shared

test_add()
test_first()
```

Вот так тесты и мешают друг другу. По одному оба проходят.

```quiz py-q-789
Тест падает только вместе с другими. О чём это говорит?
- [x] Они делят данные: список, файл или настройку
- [ ] Компьютер медленный
- [ ] Тестов слишком много
> Порядок запуска не должен ничего менять.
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

```fill py-q-790
Тест с файлом получает папку от pytest. Как называется готовая подготовка?
---
def test_save([[tmp_path|folder|path]]):
    path = tmp_path / "save.txt"
    path.write_text("7", encoding="utf-8")
    assert path.read_text(encoding="utf-8") == "7"
> Имя параметра должно совпадать с именем подготовки.
```

```pairs
Соедини готовую подготовку pytest с тем, что она даёт.
tmp_path = пустую папку для этого теста
capsys = то, что напечатала программа
monkeypatch = временную подмену, которая вернётся сама
caplog = записи журнала
> Ради них часто и берут pytest.
```
```fastapi run
def save(path, level):
    path.write_text(str(level), encoding="utf-8")

def greet(name):
    print("Привет,", name)

def test_save(tmp_path):
    path = tmp_path / "save.txt"
    save(path, 7)
    assert path.read_text(encoding="utf-8") == "7"

def test_greet(capsys):
    greet("Рен")
    assert capsys.readouterr().out == "Привет, Рен\n"
```

```text output
..                                                                       [100%]
2 passed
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

## Подготовить и убрать

Иногда после теста нужно прибраться: закрыть, удалить, вернуть. Тогда подготовка пишется через `yield`: до него — готовим, после — убираем.

```python run
from contextlib import contextmanager

@contextmanager
def gate():
    state = {"open": True}
    print("открыли")
    try:
        yield state
    finally:
        state["open"] = False
        print("закрыли")

def test_pass(gate):
    assert gate["open"]

with gate() as value:
    test_pass(value)
print("дальше")
```

```text output
открыли
закрыли
дальше
```

В pytest такая функция выглядит так же, только сверху `@pytest.fixture` и без `try`.

```python
@pytest.fixture
def gate():
    state = open_gate()
    yield state
    state.close()
```

```quiz py-q-791
Что случится с уборкой, если тест упадёт?
- [ ] Выполнится дважды
- [x] Она всё равно выполнится
- [ ] Пропустится
> Иначе один упавший тест ломал бы все следующие.
```

## Не готовить каждый раз

Подготовка бывает дорогой: запустить базу, загрузить большую таблицу. Тогда её делают одну на файл или на весь запуск.

```pairs
Соедини область с тем, сколько раз сработает подготовка.
scope="function" = для каждого теста, так по умолчанию
scope="module" = один раз на файл
scope="session" = один раз на весь запуск
> Общим делают только то, что тесты **не меняют**.
```

```quiz py-q-792
Для чего опасно ставить `scope="session"`?
- [ ] Для больших чисел
- [ ] Для строк
- [x] Для списка, в который тесты добавляют записи
> Вернётся та самая болезнь: результат зависит от порядка.
```

## Подготовки из подготовок

Одна подготовка может просить другую. Получается цепочка, и каждая часть описана один раз.

```python
@pytest.fixture
def folder(tmp_path):
    return tmp_path / "shift"

@pytest.fixture
def store(folder):
    folder.mkdir()
    return Store(folder)

def test_empty(store):
    assert store.count() == 0
```

```order
В каком порядке всё выполнится для `test_empty`?
1. tmp_path создаёт папку
2. folder строит путь внутри неё
3. store создаёт хранилище
4. test_empty проверяет
> Тест просит только `store`, остальное подтянулось само.
```

```quiz py-q-793
Тесту нужен робот с зарядом 5, а подготовка даёт 100. Как быть?
- [ ] Поменять заряд для всех
- [ ] Скопировать подготовку
- [x] Сделать подготовкой **функцию**, которая создаёт робота с нужным зарядом
> Такую называют фабрикой: `make_robot(charge=5)`.
```

```python run
def make_robot(name="A7", charge=100, bay=1):
    """Робот для теста: важное назови, остальное обычное."""
    return {"name": name, "charge": charge, "bay": bay}

def can_lift(robot):
    return robot["charge"] >= 10

assert can_lift(make_robot())
assert can_lift(make_robot(charge=10))
assert not can_lift(make_robot(charge=9))
print("в тесте видно только то, что важно")
```

```text output
в тесте видно только то, что важно
```

```quiz py-q-794
Чем вызов `make_robot(charge=9)` лучше полного словаря на пять полей?
- [ ] Он быстрее
- [ ] Ничем
- [x] Сразу видно, от чего зависит проверка
> И если у робота появится новое поле, поправить придётся одно место.
```

## Инвентарь без чужих ключей

Соберём маленький запускатель с подготовками и уборкой и прогоним тесты инвентаря в любом порядке.

```python run
import inspect
import random

class Inventory:
    def __init__(self, limit):
        self.limit = limit
        self.items = []

    def add(self, item):
        if len(self.items) >= self.limit:
            return False
        self.items.append(item)
        return True

FIXTURES = {}

def fixture(func):
    FIXTURES[func.__name__] = func
    return func

@fixture
def inventory():
    return Inventory(limit=2)

def test_starts_empty(inventory):
    assert inventory.items == []

def test_adds_key(inventory):
    assert inventory.add("ключ")
    assert inventory.items == ["ключ"]

def test_respects_limit(inventory):
    results = [inventory.add(x) for x in ["ключ", "карта", "лампа"]]
    assert results == [True, True, False]

tests = [test_starts_empty, test_adds_key, test_respects_limit]
random.seed(3)
for attempt in range(3):
    random.shuffle(tests)
    for test in tests:
        names = inspect.signature(test).parameters
        test(**{name: FIXTURES[name]() for name in names})
print("три прогона в разном порядке: всё прошло")
```

```text output
три прогона в разном порядке: всё прошло
```

```quiz py-q-795
Зачем тесты перемешивали?
- [ ] Чтобы было веселее
- [ ] Так быстрее
- [x] Чтобы доказать, что они не зависят друг от друга
> Для pytest есть дополнение, которое делает это при каждом запуске.
```

## Что запомнить

- Подготовку тест просит по имени параметра, и для каждого теста она новая.
- `yield` в подготовке: до него готовим, после убираем.
- Общей на файл или запуск делай только ту, которую не меняют.
- `tmp_path`, `capsys`, `monkeypatch` уже есть в pytest.
- Фабрика `make_robot(charge=9)` показывает в тесте только важное.
