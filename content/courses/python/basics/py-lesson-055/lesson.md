# Интеграционные тесты

Проверим, что части работают вместе: запись, чтение и запуск с кодом завершения.

## Архив Горизонта

Запись настроек и чтение настроек проходили свои тесты по отдельности. Писали они в `limit`, а читали `Limit`.

## Туда и обратно

```python run
import json
import tempfile
from pathlib import Path

def save(path, data):
    path.write_text(json.dumps(data), encoding="utf-8")

def load(path):
    return json.loads(path.read_text(encoding="utf-8"))

with tempfile.TemporaryDirectory() as folder:
    path = Path(folder) / "config.json"
    save(path, {"limit": 5})
    assert load(path) == {"limit": 5}
    print("круг пройден")
```

```text output
круг пройден
```

Модульный (unit) тест проверяет одну функцию отдельно. Интеграционный — несколько частей вместе, с настоящими файлами. Он медленнее, зато ловит несовпадения на стыках. Обычно модульных тестов много, а интеграционных — несколько на главные пути.

```quiz py-q-231
Что найдёт тест «сохранить и загрузить», но не найдут тесты каждой функции отдельно?
- [x] Несовпадение формата между записью и чтением
- [ ] Опечатку в комментарии
- [ ] Неиспользуемый импорт
> Ошибка живёт на стыке двух частей.
```

```pairs
Соедини вид проверки с тем, что она ловит.
модульный тест = ошибку в формуле
интеграционный = разные имена поля при записи и чтении
запуск всей программы = забытый импорт или неверный код завершения
> Чем шире проверка, тем она медленнее и тем труднее понять, что сломалось.
```

```python run crash
import json
from pathlib import Path

def save(path, limit):
    path.write_text(json.dumps({"limit": limit}), encoding="utf-8")

def load(path):
    return json.loads(path.read_text(encoding="utf-8"))["Limit"]

path = Path("config.json")
save(path, 5)
print(load(path))
```

По отдельности обе функции «правильные»: каждая проверена на своих данных. Ошибка живёт на стыке.

```predict py-q-853
Что выведет программа?
---
import json

day = {"shift": (4, 9), "crew": {1: "Рен"}}
back = json.loads(json.dumps(day))
print(back == day)
print(back)
= False
= {'shift': [4, 9], 'crew': {'1': 'Рен'}}
> Кортеж стал списком, а ключ — строкой. Круг «туда и обратно» такое находит сразу.
```

```quiz py-q-854
Сколько каких тестов писать?
- [ ] Только полные
- [ ] Поровну
- [x] Много быстрых модульных, меньше интеграционных, несколько полных
> Это называют пирамидой: широкое дно из быстрых проверок.
```

## Программа целиком

```python run
def main(args):
    if not args:
        print("нужен файл")
        return 2
    print("обработано:", args[0])
    return 0

assert main([]) == 2
assert main(["a.txt"]) == 0
```

```text output
нужен файл
обработано: a.txt
```

У программы из командной строки проверяют вывод и код завершения: по нему другие программы узнают, получилось ли. Настоящий запуск делают через `subprocess.run`, это локальная проверка.

```pairs py-q-232
Соедини тест и его предмет.
модульный = одна функция
интеграционный = несколько частей вместе
негативный = неверный вход отклонён
CLI = вывод и код завершения
> Разные тесты ловят разные поломки.
```

Настоящий запуск проверяют через `subprocess.run`: он запускает другую программу и собирает вывод и код.

```python
import subprocess
import sys

result = subprocess.run(
    [sys.executable, "-m", "station", "report", "missing.txt"],
    capture_output=True, text=True, timeout=10,
)
assert result.returncode == 2
assert "нет файла" in result.stderr
```

```pairs
Соедини поле с тем, что в нём.
returncode = 0 или номер ошибки
stdout = обычный вывод
stderr = сообщения об ошибках
timeout = сколько ждать, прежде чем остановить
> В браузере другой программы нет, поэтому это запускай на своём компьютере.
```

```quiz py-q-855
Программа напечатала «ошибка», но вернула 0. Что подумает тот, кто её запустил?
- [x] Что всё хорошо
- [ ] Что произошла ошибка
- [ ] Перезапустит её
> Другие программы смотрят на число, а не на текст.
```

## Найди ошибку

```python run crash
import json

saved = json.dumps({"Limit": 5})
print(json.loads(saved)["limit"])
```

Ключи различают регистр: записан `Limit`, читается `limit`. Договорись об одном имени и проверяй круг «запись — чтение».

```work
Немного, но настоящих
Быстрых тестов сотни, интеграционных десяток: запись и чтение, вход, оплата. Базу поднимают настоящую, в контейнере. Они идут минуты, зато ловят ровно то, что пропускают все остальные: две верные половины, которые не сошлись.
```

## Файл и вывод вместе

В pytest хватит двух готовых подготовок: `tmp_path` даёт папку, `capsys` — напечатанное.

```fastapi run
import json

def main(args):
    if not args:
        print("нужен файл")
        return 2
    try:
        with open(args[0], encoding="utf-8") as file:
            rows = json.load(file)
    except FileNotFoundError:
        print("нет файла", args[0])
        return 1
    print("строк:", len(rows))
    return 0

def test_counts_rows(tmp_path, capsys):
    path = tmp_path / "rows.json"
    path.write_text("[1, 2, 3]", encoding="utf-8")
    assert main([str(path)]) == 0
    assert capsys.readouterr().out == "строк: 3\n"

def test_missing_file(capsys):
    assert main(["нет.json"]) == 1
    assert "нет файла" in capsys.readouterr().out

def test_no_arguments():
    assert main([]) == 2
```

```text output
...                                                                      [100%]
3 passed
```

```walk
path = tmp_path / "rows.json"
path.write_text("[1, 2, 3]", encoding="utf-8")
code = main([str(path)])
assert code == 0
assert capsys.readouterr().out == "строк: 3\n"
---
Подготовить: своя папка, свой файл
> 1-2
Сделать: запустить программу так, как запустит человек
> 3
Проверить: код и вывод
> 4-5
```

Эти три части — «подготовь, сделай, проверь» — есть в любом хорошем тесте.

## Настоящая база в памяти

База тоже часть программы. SQLite умеет жить в памяти: каждому тесту — своя, пустая.

```fastapi run
import sqlite3
import pytest

def add(db, name, count):
    db.execute("INSERT INTO items VALUES (?, ?)", (name, count))

def total(db):
    return db.execute("SELECT coalesce(sum(count), 0) FROM items").fetchone()[0]

@pytest.fixture
def db():
    connection = sqlite3.connect(":memory:")
    connection.execute("CREATE TABLE items (name TEXT PRIMARY KEY, count INTEGER)")
    yield connection
    connection.close()

def test_empty_store(db):
    assert total(db) == 0

def test_sum(db):
    add(db, "болт", 40)
    add(db, "реле", 2)
    assert total(db) == 42

def test_same_name_twice(db):
    add(db, "болт", 1)
    with pytest.raises(sqlite3.IntegrityError):
        add(db, "болт", 1)
```

```text output
...                                                                      [100%]
3 passed
```

```quiz py-q-856
Что поймала бы только настоящая база, а не подмена?
- [ ] Медленный компьютер
- [x] Опечатку в запросе и повтор ключа
- [ ] Неверную формулу
> Подмена согласилась бы на любой текст запроса.
```

```quiz py-q-857
Чего лучше **не** трогать даже в интеграционном тесте?
- [x] Настоящую почту, оплату и чужие серверы
- [ ] Временные файлы
- [ ] Базу в памяти
> Письма уйдут живым людям. Для этого есть учебные серверы и подмены.
```

## Когда тест падает иногда

```pairs
Соедини причину с лекарством.
ждёт полсекунды и проверяет = ждать само событие, а не время
зависит от порядка файлов = отсортировать
работает с общей папкой = tmp_path для каждого
проверяет дату «сегодня» = передать дату снаружи
> Тест, который падает «иногда», хуже, чем никакого: ему перестают верить.
```

```bug
Тест проходит на одном компьютере и падает на другом. Какая строка?
---
def test_files(tmp_path):
    (tmp_path / "b.txt").touch()
    (tmp_path / "a.txt").touch()
    names = [p.name for p in tmp_path.iterdir()]  <-
    assert names == ["a.txt", "b.txt"]
> Порядок `iterdir` не обещан. Нужен `sorted(...)`.
```

## Настройки, которые сходятся

Запись и чтение теперь пользуются одним описанием, и круг проверяет их вместе.

```python run
import json
from dataclasses import asdict, dataclass
from pathlib import Path
from tempfile import TemporaryDirectory

@dataclass
class Config:
    limit: int = 10
    mode: str = "day"

def save(path, config):
    path.write_text(json.dumps(asdict(config)), encoding="utf-8")

def load(path):
    if not path.exists():
        return Config()
    return Config(**json.loads(path.read_text(encoding="utf-8")))

def main(args, folder):
    path = folder / "config.json"
    config = load(path)
    match args:
        case ["show"]:
            print(config.limit, config.mode)
        case ["limit", value] if value.isdigit():
            config.limit = int(value)
            save(path, config)
        case _:
            print("нужно: show или limit ЧИСЛО")
            return 2
    return 0

with TemporaryDirectory() as name:
    folder = Path(name)
    assert load(folder / "config.json") == Config()
    for config in [Config(), Config(5, "night"), Config(0, "")]:
        save(folder / "c.json", config)
        assert load(folder / "c.json") == config

    codes = [main(args, folder) for args in (["show"], ["limit", "3"], ["show"], ["limit", "три"])]
    print("коды", codes)
```

```text output
10 day
3 day
нужно: show или limit ЧИСЛО
коды [0, 0, 0, 2]
```

```quiz py-q-858
Почему `limit` и `Limit` больше не разойдутся?
- [ ] Python исправит
- [ ] Их проверяет JSON
- [x] Имя написано один раз, в классе `Config`
> Лучший способ не ошибиться на стыке — чтобы стыка не было.
```

## Что запомнить

- Проверяй круг: записал, прочитал, сравнил.
- Тест состоит из трёх частей: подготовь, сделай, проверь.
- `tmp_path`, `capsys` и SQLite в памяти дают настоящие части без следов.
- Настоящую почту, оплату и чужие серверы не трогай.
- Падает «иногда» — ищи время, порядок или общие данные.
