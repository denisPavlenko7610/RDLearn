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

```walk
python -m venv .venv
source .venv/bin/activate
python -m pip install rich
python -m pip list
deactivate
---
Создать в папке проекта отдельное окружение
> 1
Включить его: в начале строки терминала появится `(.venv)`
> 2
Поставить пакет, он ляжет внутрь `.venv`
> 3
Посмотреть, что установлено
> 4
Выключить и вернуться к общему Python
> 5
```

```pairs
Соедини вопрос с командой.
что установлено? = python -m pip list
какая версия и кому нужен пакет? = python -m pip show rich
все ли пакеты подходят друг другу? = python -m pip check
как обновить пакет? = python -m pip install --upgrade rich
как убрать? = python -m pip uninstall rich
> Везде `python -m pip`, а не просто `pip`: тогда ясно, какой именно Python получит пакет.
```

```quiz py-q-695
Пакет установлен, а программа говорит `ModuleNotFoundError`. Что проверить первым?
- [x] Тот ли Python запущен: включено ли окружение
- [ ] Скорость интернета
- [ ] Имя переменной
> Самая частая причина: пакет поставили в одно окружение, а запускают другое. В редакторе тоже выбирают интерпретатор из `.venv`.
```

```python run
import sys

def in_environment():
    return sys.prefix != sys.base_prefix

print(type(in_environment()).__name__)
print(sys.version_info.major)
```

```text output
bool
3
```

У программы можно спросить, в окружении ли она. А `sys.executable` покажет путь к тому Python, который её запустил.

```quiz py-q-696
Нужно ли класть `.venv` в Git?
- [ ] Да, иначе у коллег не запустится
- [ ] Только для Windows
- [x] Нет: папка большая и работает только на этом компьютере
> В Git кладут **список** пакетов. Окружение каждый создаёт у себя.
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

## Прямые и чужие

Ты поставил один пакет, а в списке их пять. Остальные нужны ему самому.

```python run
needs = {
    "requests": ["urllib3", "certifi", "idna"],
    "rich": ["pygments", "markdown-it-py"],
    "markdown-it-py": ["mdurl"],
}

def everything(package):
    """Пакет и всё, что придёт вместе с ним."""
    found = [package]
    for child in needs.get(package, []):
        found += everything(child)
    return found

print(everything("rich"))
print(len(everything("requests")))
```

```text output
['rich', 'pygments', 'markdown-it-py', 'mdurl']
4
```

```quiz py-q-697
Какие пакеты ты записываешь как свои зависимости?
- [ ] Только самые большие
- [x] Те, которые импортирует твой код
- [ ] Все из `pip freeze`
> Чужие зависимости придут сами. Полный список с версиями хранят отдельно, чтобы установка повторялась точно.
```

```predict py-q-698
Что выведет программа?
---
installed = {"rich", "pygments", "requests"}
used = {"rich", "json"}
standard = {"json", "math"}

print(sorted(used - installed - standard))
print(sorted(installed - used))
= []
= ['pygments', 'requests']
> Код пользуется `rich` и `json`, всё на месте. А `requests` поставлен, но не нужен. `pygments` нужен самому `rich`.
```

## Два проекта, две версии

```diagram
Проект «Отчёты» <data> | .venv | rich 12
Проект «Пульт» <data> | .venv | rich 14

Общий Python <class> | без пакетов

---
Проект «Отчёты» ..> Общий Python: создан из него
Проект «Пульт» ..> Общий Python: создан из него
> Каждый проект обновляется сам по себе.
```

```quiz py-q-699
Что случилось бы без окружений?
- [x] Второй проект обновил бы `rich`, и первый мог сломаться
- [ ] Ничего
- [ ] Python поставил бы обе версии
> В одном окружении живёт только одна версия пакета.
```

## Быстрее: uv

Сегодня вместо `venv` и `pip` часто берут **uv**. Он делает то же, но быстрее, и сам записывает точные версии.

```pairs
Соедини привычную команду с командой uv.
python -m venv .venv = uv venv
python -m pip install rich = uv add rich
python -m pip install -r requirements.txt = uv sync
python main.py = uv run main.py
> `uv add` ещё и запишет пакет в `pyproject.toml`, а версии — в `uv.lock`. Стандартные `venv` и `pip` есть везде, поэтому начинать лучше с них.
```

```quiz py-q-700
Зачем знать `venv` и `pip`, если есть `uv`?
- [ ] `uv` платный
- [ ] `uv` не умеет окружения
- [x] Они есть в любом Python, и на них написано большинство инструкций
> Принцип один: у каждого проекта своя папка с пакетами и записанный список.
```

## Чужой пакет — чужой код

Установка пакета может выполнить его код на твоём компьютере. Опечатка в имени иногда приводит к пакету-ловушке.

```quiz py-q-701
Коллега прислал команду с незнакомым пакетом. Что сделать?
- [ ] Сразу поставить
- [ ] Поставить на рабочий сервер
- [x] Найти его на pypi.org: кто автор, давно ли есть, сколько людей ставят
> И сверить имя по буквам: `requests`, а не `request` или `reqeusts`.
```

## Скрипты Веры

Проверим по списку, готово ли окружение для каждого скрипта.

```python run
def read_requirements(text):
    result = {}
    for line in text.splitlines():
        line = line.split("#")[0].strip()
        if not line:
            continue
        name, _, version = line.partition("==")
        result[name.strip()] = version.strip() or None
    return result

def compare(required, installed):
    problems = []
    for name, version in required.items():
        have = installed.get(name)
        if have is None:
            problems.append(f"{name}: не установлен")
        elif version and have != version:
            problems.append(f"{name}: нужна {version}, стоит {have}")
    return problems or ["всё готово"]

required = read_requirements("""
requests==2.32.3   # связь с пультом
rich==13.9.4
pillow
""")
print(required)
print(compare(required, {"requests": "2.32.3", "rich": "14.1.0"}))
```

```text output
{'requests': '2.32.3', 'rich': '13.9.4', 'pillow': None}
['rich: нужна 13.9.4, стоит 14.1.0', 'pillow: не установлен']
```

```quiz py-q-702
Почему скрипты Веры мешали друг другу?
- [x] Пакеты были общими, и обновление для одного меняло их у всех
- [ ] Скриптов было много
- [ ] Пакет был плохим
> Три папки `.venv` — и проблема исчезла.
```

```order
Коллега скачал проект. Расставь его первые шаги.
1. Создать окружение
2. Включить его
3. Установить пакеты из requirements.txt
4. Запустить программу
> Эти четыре строки и пишут в README.
```

## Что запомнить

- Новый проект — новая `.venv`. В Git идёт список пакетов, а не папка.
- `python -m pip` ставит туда, где запускаешь. `ModuleNotFoundError` чаще всего — не то окружение.
- Записывай пакеты, которые импортируешь сам. Точные версии всех — отдельным файлом.
- `uv` делает то же быстрее.
- Имя незнакомого пакета проверяй по буквам.
