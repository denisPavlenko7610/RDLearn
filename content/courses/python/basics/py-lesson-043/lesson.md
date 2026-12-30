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

## Что запомнить

- `pyproject.toml` описывает имя, версию и зависимости.
- `pip install -e .` ставит проект для разработки.
- Строки в TOML пишут в кавычках.
