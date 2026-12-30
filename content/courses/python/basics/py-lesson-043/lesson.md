# pyproject.toml

Опишем проект в одном файле, чтобы его можно было установить как пакет.

## Архив Горизонта

Скрипты Веры запускаются только из своей папки. Стоит открыть терминал рядом, и ни один `import` не находится.

## Один файл с описанием

```python run
import tomllib

text = """
[project]
name = "station-tools"
version = "0.1.0"
requires-python = ">=3.11"
dependencies = ["rich>=13"]
"""

project = tomllib.loads(text)["project"]
print(project["name"], project["version"])
print(project["dependencies"])
```

```text output
station-tools 0.1.0
['rich>=13']
```

`pyproject.toml` — файл с описанием проекта. TOML — простой формат настроек: разделы в квадратных скобках и пары `ключ = значение`. Модуль `tomllib` читает его начиная с Python 3.11.

В разделе `[project]` пишут имя, версию, минимальную версию Python и зависимости. Раздел `[build-system]` называет инструмент, который собирает пакет.

```quiz py-q-207
Что указывают в dependencies?
- [x] Пакеты, нужные проекту для работы
- [ ] Все файлы проекта
- [ ] Пароли к сервисам
> Установщик поставит их вместе с проектом.
```

```walk
[project]
name = "station-tools"
version = "0.1.0"
requires-python = ">=3.12"
dependencies = ["rich>=13"]
[project.scripts]
station = "station.cli:main"
[build-system]
requires = ["hatchling"]
build-backend = "hatchling.build"
---
Раздел о самом проекте
> 1
Имя для установки и номер версии
> 2-3
На каких Python он работает
> 4
Что поставить вместе с ним
> 5
Команда для терминала: `station` вызовет функцию `main` из `station/cli.py`
> 6-7
Кто соберёт пакет. Обычно строки берут из документации инструмента
> 8-10
```

```predict py-q-703
Что выведет программа?
---
import tomllib

data = tomllib.loads("""
[project]
name = "station"
[tool.ruff]
line-length = 100
""")
print(list(data))
print(data["tool"]["ruff"]["line-length"] + 1)
= ['project', 'tool']
= 101
> Точка в названии раздела — это вложенность. Число без кавычек стало числом.
```

```pairs
Соедини запись TOML с тем, что получит Python.
debug = true = True
size = 100 = число
name = "station" = строка
tags = ["a", "b"] = список
[server] = вложенный словарь
> Очень похоже на словарь, только без скобок и запятых снаружи.
```

```python run
import tomllib

text = '''
# комментарий, в JSON так нельзя
[[sensors]]
name = "T1"
limit = 40

[[sensors]]
name = "T2"
limit = 55
'''
for sensor in tomllib.loads(text)["sensors"]:
    print(sensor["name"], sensor["limit"])
```

```text output
T1 40
T2 55
```

Двойные квадратные скобки добавляют ещё один элемент в список.

```quiz py-q-704
Чем TOML удобнее JSON для настроек?
- [x] Есть комментарии, и человеку проще его править
- [ ] Он быстрее
- [ ] Его понимает браузер
> JSON — для обмена между программами, TOML — для людей.
```

## Установка для разработки

```text
python -m pip install -e .
```

Точка означает «проект в текущей папке». Ключ `-e` (editable) ставит его так, что правки в коде действуют сразу, без переустановки. После этого `import` пакета работает из любой папки этого окружения.

```predict py-q-208
Что напечатает код?
---
import tomllib
data = tomllib.loads('[project]\nname = "a"')
print(data["project"]["name"])
= a
> Раздел становится вложенным словарём.
```

```compare python
# pyproject.toml
=== javascript typescript
// package.json
> Имя, версия, зависимости и скрипты лежат в JSON.
=== java
// pom.xml
> Maven описывает проект в XML, Gradle — в build.gradle.
=== csharp
<!-- Station.csproj -->
> Файл проекта в XML.
=== c cpp
# CMakeLists.txt
> CMake описывает, как собирать проект.
=== php
// composer.json
> Описание и зависимости в JSON.
=== go
// go.mod
> Имя модуля и версии зависимостей.
=== kotlin
// build.gradle.kts
> Настройки сборки пишут на Kotlin.
=== swift
// Package.swift
> Описание пакета — это код на Swift.
=== rust
# Cargo.toml
> Тоже TOML: раздел [package] и зависимости.
```

```quiz py-q-705
Без `-e` ты исправил функцию, а программа работает по-старому. Почему?
- [ ] Нужно перезагрузить компьютер
- [x] Установлена копия кода, сделанная раньше
- [ ] Python сломан
> С `-e` в окружении лежит только ссылка на твою папку.
```

После установки появляется и команда из `[project.scripts]`.

```text
$ python -m pip install -e .
Successfully installed station-tools-0.1.0
$ station --help
usage: station [-h] {report,check}
$ python -c "from station.report import total; print(total([1, 2]))"
3
```

## Найди ошибку

```python run crash
import tomllib

tomllib.loads("name = station")
```

В TOML строки берут в кавычки: `name = "station"`. Без них значение не читается.

```work
Один файл вместо семи
Раньше рядом лежали `setup.py`, `setup.cfg`, `requirements.txt` и настройки каждого инструмента. Теперь почти всё живёт в `pyproject.toml`. Открыл новый проект, прочитал этот файл, и уже знаешь половину о нём.
```

## Зависимости для работы и для разработки

Программе нужен `rich`, а тебе ещё `pytest` и `ruff`. Пользователю они ни к чему, поэтому их пишут отдельно.

```python run
import tomllib

text = """
[project]
name = "station-tools"
version = "0.1.0"
dependencies = ["rich>=13"]

[dependency-groups]
dev = ["pytest>=8", "ruff"]
"""
data = tomllib.loads(text)
print("всем:", data["project"]["dependencies"])
print("себе:", data["dependency-groups"]["dev"])
```

```text output
всем: ['rich>=13']
себе: ['pytest>=8', 'ruff']
```

```pairs
Соедини пакет с местом, где его записать.
requests, его импортирует программа = dependencies
pytest = группа dev
ruff = тоже группа dev
json = нигде: он в стандартной библиотеке
> Ставят группу так: `python -m pip install --group dev`.
```

## Настройки инструментов

Раздел `[tool.имя]` принадлежит инструменту. Поэтому у проекта один файл настроек вместо пяти.

```python
[tool.ruff]
line-length = 100

[tool.pytest.ini_options]
testpaths = ["tests"]
```

```quiz py-q-706
Инструмент не видит свои настройки. Что проверить первым?
- [ ] Порядок разделов
- [x] Имя раздела: `[tool.ruff]`, а не `[ruff]`
- [ ] Версию Python
> Опечатка в имени раздела не вызовет ошибку: его просто никто не прочитает.
```

```python run crash
import tomllib

tomllib.loads("""
[project]
name = "a"
[project]
version = "1"
""")
```

Один раздел дважды не объявляют. Допиши строки в первый.

## Версия в одном месте

Версию хранят в `pyproject.toml`, а программа спрашивает её у установленного пакета. Тогда не нужно менять два места.

```python
from importlib.metadata import version

print(version("station-tools"))
```

```predict py-q-707
Что выведет программа?
---
def bump(version, part):
    major, minor, patch = (int(x) for x in version.split("."))
    if part == "major":
        return f"{major + 1}.0.0"
    if part == "minor":
        return f"{major}.{minor + 1}.0"
    return f"{major}.{minor}.{patch + 1}"

print(bump("0.1.9", "patch"), bump("0.1.9", "minor"), bump("1.4.2", "major"))
= 0.1.10 0.2.0 2.0.0
> Растёт одно число, все правее обнуляются. После 9 идёт 10: это не дробь.
```

## Проект, который ставится

Проверим файл Веры так, как это сделал бы сборщик.

```python run
import tomllib

def check(text):
    try:
        data = tomllib.loads(text)
    except tomllib.TOMLDecodeError as error:
        return [f"не читается: {error}"]
    project = data.get("project", {})
    problems = [f"нет поля {key}" for key in ("name", "version") if not project.get(key)]
    if "dependencies" in project and not isinstance(project["dependencies"], list):
        problems.append("dependencies: нужен список")
    if "build-system" not in data:
        problems.append("нет раздела build-system")
    return problems or ["готов к установке"]

draft = '''
[project]
name = "station-tools"
dependencies = "rich"
'''
ready = '''
[project]
name = "station-tools"
version = "0.1.0"
dependencies = ["rich>=13"]
[build-system]
requires = ["hatchling"]
build-backend = "hatchling.build"
'''
print(check(draft))
print(check(ready))
```

```text output
['нет поля version', 'dependencies: нужен список', 'нет раздела build-system']
['готов к установке']
```

```quiz py-q-708
Почему после `pip install -e .` импорт заработал из любой папки?
- [ ] Файлы скопировались повсюду
- [x] Пакет попал в список мест, где ищет Python этого окружения
- [ ] Терминал запомнил папку
> Раньше Python находил модули, только если запускать рядом с ними.
```

```order
Собери самый маленький файл проекта.
1. [project]
2. name = "station"
3. version = "0.1.0"
4. [build-system]
5. requires = ["hatchling"]
6. build-backend = "hatchling.build"
> Имя, версия и тот, кто собирает.
```

## Что запомнить

- `[project]` — о проекте, `[build-system]` — кто собирает, `[tool.имя]` — настройки инструментов.
- `[project.scripts]` создаёт команду для терминала.
- Пакеты для разработки держи в группе `dev`.
- `tomllib` читает TOML: разделы становятся вложенными словарями.
- Версию храни в одном месте.
