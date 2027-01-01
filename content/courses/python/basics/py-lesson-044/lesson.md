# Структура проекта

Разложим код и тесты по местам и запустим программу как модуль.

## Архив Горизонта

В одной папке лежат `main.py`, `main2.py`, `main_new.py` и `test.py`, который ничего не проверяет. Какой из них настоящий, не помнит никто.

## Привычная раскладка

```text
station/
    pyproject.toml
    src/
        station/
            __init__.py
            __main__.py
            report.py
    tests/
        test_report.py
```

Код пакета лежит в `src/station`, проверки — в `tests`. `__init__.py` отмечает папку как пакет. `__main__.py` запускается командой:

```text
python -m station
```

`-m` значит «запусти модуль по имени», а не файл по пути. Код лежит внутри `src`, поэтому сначала пакет ставят в окружение: `python -m pip install -e .` Иначе Python ответит `No module named station`.

```quiz py-q-209
Какой файл выполнится при python -m station?
- [x] station/__main__.py
- [ ] station/__init__.py вместо него
- [ ] любой файл с функцией main
> __init__.py тоже выполнится при импорте пакета, но точка входа — __main__.py.
```

```walk
station/
    pyproject.toml
    README.md
    src/station/
        __init__.py
        __main__.py
        report.py
        storage.py
    tests/
        test_report.py
---
Корень проекта: описание и инструкция для людей
> 1-3
Сам пакет. Его имя и пишут в `import station`
> 4
Папка — это пакет
> 5
С этого файла начинает `python -m station`
> 6
Расчёты отдельно, файлы отдельно
> 7-8
Проверки снаружи пакета: пользователю они не нужны
> 9-10
```

```pairs
Соедини файл с вопросом, на который он отвечает.
README.md = как запустить проект?
pyproject.toml = что нужно для установки?
src/station/ = где сам код?
tests/ = откуда знаем, что он работает?
.gitignore = что не класть в Git?
> Новый человек открывает проект и находит всё без подсказок.
```

```quiz py-q-709
Зачем папка `src`, если можно положить `station` прямо в корень?
- [x] Чтобы тесты проверяли установленный пакет, а не случайные файлы рядом
- [ ] Так требует Python
- [ ] Чтобы путь был длиннее
> Для маленького проекта хватит и корня. С `src` забытый файл в пакете обнаружится сразу.
```

## Что в какой файл

Делят по смыслу: по одной теме на файл. Удобная граница — отделить расчёты от внешнего мира.

```diagram
__main__.py <step> | разобрать команду

report.py <class> | расчёты, без файлов
storage.py <class> | чтение и запись

---
__main__.py -> report.py: посчитать
__main__.py -> storage.py: загрузить
> Расчёты не знают, откуда пришли данные. Их легко проверить.
```

```pairs
Соедини функцию с её файлом.
average(values) = report.py
load_shift(path) = storage.py
main(args) = __main__.py
test_average() = tests/test_report.py
> Если не можешь решить, куда положить функцию, возможно, она делает два дела.
```

```quiz py-q-710
Какое имя файла ничего не говорит?
- [ ] `report.py`
- [ ] `storage.py`
- [x] `utils.py`
> В `utils` и `helpers` складывают всё подряд. Назови по теме: `dates.py`, `text.py`.
```

```bug
Функция расчёта плохо проверяется. Какую строку вынести?
---
def average_for(path):
    text = path.read_text(encoding="utf-8")  <-
    values = [int(x) for x in text.split()]
    return sum(values) / len(values)
> Чтение файла — дело `storage.py`. Расчёт пусть получает готовый список.
```

## Аргументы командной строки

```python run
def main(args):
    if len(args) != 1:
        print("нужно: station ИМЯ")
        return 2
    print(f"привет, {args[0]}")
    return 0

print(main(["Рен"]))
print(main([]))
```

```text output
привет, Рен
0
нужно: station ИМЯ
2
```

Аргументы, которые пишут после команды, Python кладёт в `sys.argv`. Первый элемент — имя программы, поэтому обычно передают `sys.argv[1:]`. Функция возвращает код завершения: 0 — успех, другое число — ошибка. Его передают в `sys.exit`.

Такой `main(args)` легко проверить без терминала: достаточно передать список. Для многих параметров берут модуль `argparse`.

```predict py-q-711
Что выведет программа?
---
import sys

print(type(sys.argv).__name__, len(sys.argv) >= 1)

def main(args):
    return " ".join(args).upper()

print(main(["смена", "14"]))
= list True
= СМЕНА 14
> `sys.argv` — обычный список строк. Даже число 14 придёт текстом.
```

```text
$ python -m station report --day 14
$ echo $?
0
$ python -m station
нужно: station КОМАНДА
$ echo $?
2
```

`$?` показывает код завершения последней команды. По нему другие программы узнают, получилось ли.

```quiz py-q-712
Почему ошибку сообщают кодом, а не только текстом?
- [ ] Текст не видно
- [ ] Код короче
- [x] Скрипт, который нас запустил, не читает текст, а код поймёт
> Ноль — успех. Любое другое число остановит цепочку команд.
```

```fill py-q-713
Главный файл должен передать код завершения системе. Что вставить?
---
import sys
def main(args):
    return 0
if __name__ == "__main__":
    [[sys.exit|print|return]](main(sys.argv[1:]))
> `return` вне функции писать нельзя, а `print` лишь покажет число.
```

## Тест рядом, но отдельно

```python run
def total(values):
    return sum(values)

def test_total():
    assert total([1, 2]) == 3
    assert total([]) == 0

test_total()
print("тесты прошли")
```

```text output
тесты прошли
```

Тест — код, который проверяет другой код. Файлы называют `test_*.py`, функции — `test_*`: так их находит `pytest`, популярный инструмент запуска тестов.

```pairs py-q-210
Соедини место и содержимое.
src/station = код пакета
tests = проверки
__main__.py = точка запуска
pyproject.toml = описание проекта
> У каждой части своё место.
```

## Найди ошибку

```python run
def main(args):
    print(args[0])

main(["station.py", "Рен"])
```

```text output
station.py
```

Передан весь `sys.argv` вместе с именем программы. Передавай только аргументы: `sys.argv[1:]`.

```work
Чужой проект за пять минут
Знакомая раскладка экономит всем время: код в `src`, проверки в `tests`, как запустить в `README`. Не изобретай свою. А файлы `utils.py` и `helpers.py` со временем становятся ящиком для всего, лучше называть по делу.
```

## Путь к своим данным

Программу запустили из другой папки — и файл настроек не нашёлся. Относительный путь считается от места **запуска**, а не от файла с кодом.

```python run
from pathlib import Path

here = Path("/home/vera/station/src/station/report.py")
print(here.parent.as_posix())
print((here.parent / "defaults.toml").as_posix())
print(here.parents[2].as_posix())
```

```text output
/home/vera/station/src/station
/home/vera/station/src/station/defaults.toml
/home/vera/station
```

В настоящем модуле вместо первой строки пишут `Path(__file__)`: это путь к самому файлу с кодом.

```quiz py-q-714
Где хранить данные, которые меняет пользователь?
- [ ] В `tests`
- [x] В его папке, путь к которой передают программе
- [ ] Внутри пакета рядом с кодом
> Папка пакета при обновлении заменяется целиком. С пакетом кладут только неизменные файлы.
```

```quiz py-q-715
Где хранить пароль от пульта?
- [ ] В `pyproject.toml`
- [ ] В коде
- [x] В переменной окружения или отдельном файле, которого нет в Git
> Всё, что попало в Git, видят все, у кого есть проект, и остаётся там навсегда.
```

```python run
import os

os.environ["STATION_MODE"] = "night"

mode = os.environ.get("STATION_MODE", "day")
panel = os.environ.get("STATION_PANEL", "не задан")
print(mode, panel)
```

```text output
night не задан
```

## Когда проект слишком разложен

Три файла по десять строк хуже одного на тридцать. Делить начинают, когда в файле стало трудно найти нужное.

```order
Расставь шаги роста проекта.
1. Один файл на пятьдесят строк
2. Функции и блок запуска в том же файле
3. Расчёты вынесены во второй файл
4. Папка-пакет, тесты и pyproject.toml
> Не строй четвёртый шаг на первом дне.
```

## Порядок в папке Веры

Соберём проект из `main.py`, `main2.py` и `main_new.py` по-человечески и запустим его.

```python run
import runpy
import sys
from pathlib import Path

package = Path("src/station")
package.mkdir(parents=True)
(package / "__init__.py").write_text('"""Инструменты станции."""\n', encoding="utf-8")
(package / "report.py").write_text('''
def average(values):
    return sum(values) / len(values) if values else 0

def text(name, values):
    return f"{name}: {average(values):.1f}"
''', encoding="utf-8")
(package / "__main__.py").write_text('''
import sys
from station.report import text

def main(args):
    if not args:
        print("нужно: station ИМЯ ЧИСЛА...")
        return 2
    print(text(args[0], [int(x) for x in args[1:]]))
    return 0

code = main(sys.argv[1:])
print("код", code)
''', encoding="utf-8")

sys.path.insert(0, "src")
sys.argv = ["station", "смена", "21", "24"]
runpy.run_module("station", run_name="__main__")

for path in sorted(Path("src").rglob("*.py")):
    print(path.as_posix())
```

```text output
смена: 22.5
код 0
src/station/__init__.py
src/station/__main__.py
src/station/report.py
```

`runpy.run_module` делает то же, что команда `python -m station`.

```quiz py-q-716
По какому признаку теперь видно, какой файл настоящий?
- [ ] По дате
- [ ] По размеру
- [x] Запуск всегда начинается с `__main__.py`, остальные файлы названы по делу
> А старые версии хранит Git, и `main_new.py` больше не нужен.
```

## Что запомнить

- Код в `src/имя`, тесты в `tests`, описание в `pyproject.toml`, инструкция в `README.md`.
- Расчёты держи отдельно от файлов и экрана.
- `python -m пакет` начинает с `__main__.py`. Код завершения передаёт `sys.exit`.
- Путь к данным строй от `Path(__file__)` или проси у пользователя. Пароли — в переменных окружения.
- Дели файл, когда в нём стало трудно искать.
