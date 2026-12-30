# venv и pip

Дадим каждому проекту свой набор пакетов и научимся повторять установку на другом компьютере.

## Архив Горизонта

Вера обновила пакет ради одного скрипта, и перестали работать два других. Они жили на одной общей установке.

## Окружение на проект

Виртуальное окружение — отдельная папка с интерпретатором и своими пакетами. **Пакет** — это библиотека, которую ставят дополнительно. Команды выполняют в терминале, в папке проекта:

```text
python -m venv .venv

# Windows
.venv\Scripts\activate
# Linux и macOS
source .venv/bin/activate

python -m pip install requests
python -m pip freeze > requirements.txt
```

`venv` создаёт окружение, `activate` включает его в этом терминале. `pip` устанавливает пакеты. Запись `python -m pip` гарантирует, что пакет попадёт в тот же интерпретатор, который ты запускаешь. Папку `.venv` не кладут в Git.

```quiz py-q-205
Зачем проекту своё окружение?
- [x] Чтобы версии пакетов разных проектов не мешали друг другу
- [ ] Чтобы код работал быстрее
- [ ] Чтобы не писать import
> Общая установка делает проекты зависимыми друг от друга.
```

## Список зависимостей

```python run
text = """requests==2.32.3
rich==13.9.4
# только для разработки
"""

for line in text.splitlines():
    line = line.strip()
    if line and not line.startswith("#"):
        name, version = line.split("==")
        print(name, version)
```

```text output
requests 2.32.3
rich 13.9.4
```

Зависимость — пакет, без которого проект не работает. В `requirements.txt` по одной на строку. `==` фиксирует точную версию. Повторить установку можно командой `python -m pip install -r requirements.txt`.

`pip freeze` записывает всё установленное, включая зависимости зависимостей.

```fill py-q-206
Установи пакеты из списка.
---
python -m pip install [[-r|-e|-U]] requirements.txt
> -r читает список из файла.
```

```compare python
# python -m pip install requests
=== javascript typescript
// npm install axios
> Пакеты ставятся в папку node_modules проекта, список — package.json.
=== java
// зависимости описывают в pom.xml или build.gradle
> Инструменты сборки Maven и Gradle скачивают пакеты сами.
=== csharp
// dotnet add package Serilog
> Зависимости записываются в файл проекта .csproj.
=== c cpp
// vcpkg install fmt
> Единого менеджера нет: используют vcpkg, Conan или системный.
=== php
// composer require monolog/monolog
> Composer ставит пакеты в папку vendor проекта.
=== go
// go get example.com/pkg
> Модуль и версии записаны в go.mod.
=== kotlin
// implementation("group:artifact:1.0") в build.gradle.kts
> Используют Gradle, как в Java.
=== swift
// пакет добавляют в Package.swift
> Swift Package Manager берёт пакеты по адресу репозитория.
=== rust
// cargo add serde
> Cargo записывает зависимости в Cargo.toml.
```

## Найди ошибку

```python run crash
line = "rich>=13"
name, version = line.split("==")
```

В строке нет `==`, и распаковать одну часть в две переменные нельзя. Разбор должен учитывать другие операторы, а учебный вариант — проверять `"==" in line`.

```work
Быстрая замена
Во многих проектах вместо пары `venv` и `pip` теперь стоит `uv`: он сам создаёт окружение, ставит пакеты за секунды и пишет точные версии в `uv.lock`. Идея та же самая. Папку `.venv` в Git не кладут.
```

## Что запомнить

- Свой `.venv` на каждый проект.
- `python -m pip` ставит в тот интерпретатор, которым запускаешь.
- `requirements.txt` позволяет повторить установку.
