# Программы с аргументами

Сделаем команду, которую настраивают при запуске.

## Архив Горизонта

Чтобы сменить период отчёта, Дельте приходилось открывать код и править число. Однажды вместе с числом поправилась скобка.

## argparse

```python run
import argparse

parser = argparse.ArgumentParser(prog="report")
parser.add_argument("source")
parser.add_argument("--days", type=int, default=7)

args = parser.parse_args(["log.txt", "--days", "3"])
print(args.source, args.days)
```

```text output
log.txt 3
```

`argparse` разбирает аргументы командной строки. `source` — обязательный, `--days` — необязательный со значением по умолчанию, `type=int` превращает текст в число. Здесь список передан вручную, а при запуске `python report.py log.txt --days 3` аргументы берутся сами.

```quiz py-q-245
Что произойдёт при --days три, если задан type=int?
- [x] Программа напечатает подсказку и завершится с кодом 2
- [ ] days станет нулём
- [ ] days останется строкой «три»
> argparse отклоняет значения неверного типа сам.
```

```walk
parser = argparse.ArgumentParser(prog="report", description="Отчёт станции")
parser.add_argument("source", help="файл журнала")
parser.add_argument("--days", type=int, default=7, help="за сколько дней")
parser.add_argument("--quiet", action="store_true", help="без подробностей")
args = parser.parse_args()
---
Имя программы и одна строка о ней
> 1
Без чёрточек — обязательный, узнаётся по месту
> 2
С чёрточками — по имени, можно не писать
> 3
Флажок: написали — `True`, нет — `False`
> 4
Без списка берёт то, что набрали в терминале
> 5
```

Справку `argparse` пишет сам.

```python run
import argparse

parser = argparse.ArgumentParser(prog="report", description="Отчёт станции")
parser.add_argument("source", help="файл журнала")
parser.add_argument("--days", type=int, default=7, help="за сколько дней (сейчас %(default)s)")
parser.add_argument("--quiet", action="store_true", help="без подробностей")
print(parser.format_help())
```

```text output
usage: report [-h] [--days DAYS] [--quiet] source

Отчёт станции

positional arguments:
  source       файл журнала

options:
  -h, --help   show this help message and exit
  --days DAYS  за сколько дней (сейчас 7)
  --quiet      без подробностей

```

```predict py-q-859
Что выведет программа?
---
import argparse

parser = argparse.ArgumentParser()
parser.add_argument("source")
parser.add_argument("--days", type=int, default=7)
parser.add_argument("--quiet", action="store_true")

for line in ["log.txt", "--days 3 log.txt", "log.txt --quiet"]:
    args = parser.parse_args(line.split())
    print(args.source, args.days, args.quiet)
= log.txt 7 False
= log.txt 3 False
= log.txt 7 True
> Именованные можно писать в любом месте.
```

```pairs
Соедини запись с тем, что она разрешит.
nargs="+" = один или несколько файлов
choices=["day", "night"] = только эти слова
required=True = обязательный, хоть и с чёрточками
"-d", "--days" = короткое имя вместе с длинным
> Чем больше правил знает `argparse`, тем меньше проверок писать самому.
```

```fill py-q-860
Нужен флажок «только показать, ничего не менять». Что вставить?
---
import argparse
parser = argparse.ArgumentParser()
parser.add_argument("--dry-run", action=[["store_true"|"store"|"count"]])
print(parser.parse_args(["--dry-run"]).dry_run)
> Чёрточка внутри имени превращается в подчёркивание: `args.dry_run`.
```

## Коды выхода

```python run
import argparse

def main(argv):
    parser = argparse.ArgumentParser(prog="report")
    parser.add_argument("--days", type=int, required=True)
    try:
        args = parser.parse_args(argv)
    except SystemExit as error:
        return error.code
    return 0 if args.days > 0 else 1

print(main(["--days", "3"]), main(["--days", "-1"]), main([]))
```

```text output
0 1 2
```

Ноль означает успех. argparse сам выходит с кодом 2, когда аргументы неверны, и пишет причину в stderr. Свои ошибки, например отрицательный период, программа проверяет сама.

```fill py-q-246
Параметр с двумя дефисами должен стать обязательным.
---
parser.add_argument("--days", type=int, [[required|default|help]]=True)
> required=True заставляет указать параметр.
```

```text
$ report --days три log.txt
usage: report [-h] [--days DAYS] source
report: error: argument --days: invalid int value: 'три'
$ echo $?
2
```

```quiz py-q-861
Куда писать сообщение об ошибке?
- [x] В `stderr`: `print("нет файла", file=sys.stderr)`
- [ ] В `stdout` вместе с отчётом
- [ ] В журнал и молчать
> Вывод программы часто направляют в файл. Ошибка не должна попасть в отчёт.
```

```pairs
Соедини код завершения с его смыслом.
0 = всё получилось
1 = работа не удалась
2 = неверно вызвали
130 = остановили через Ctrl+C
> Первые три — общая привычка. Главное, чтобы ноль был только при успехе.
```

Своё правило можно встроить прямо в разбор: функция в `type` проверит и объяснит.

```python run
import argparse

def positive(text):
    value = int(text)
    if value < 1:
        raise argparse.ArgumentTypeError(f"нужно число от 1, а пришло {value}")
    return value

parser = argparse.ArgumentParser(prog="report")
parser.add_argument("--days", type=positive, default=7)
print(parser.parse_args(["--days", "3"]).days)

try:
    parser.parse_args(["--days", "0"])
except SystemExit as error:
    print("код", error.code)
```

```text output
3
код 2
```

## Найди ошибку

```python run crash
import argparse

parser = argparse.ArgumentParser()
parser.add_argument("--days")
args = parser.parse_args(["--days", "3"])
print(args.days + 1)
```

Без `type=int` значение остаётся строкой, и сложение с числом падает.

```work
Скрипт запускает робот
Ночью команду запускает расписание, а не человек. Ему важен код выхода: ноль значит хорошо, остальное значит позови людей. Поэтому ошибку не печатают и забывают, а выходят с единицей. И `--help` пишут для себя через полгода.
```

## Несколько команд в одной

Как `git add` и `git commit`: у каждой команды свои параметры. Их делают через `add_subparsers`.

```python run
import argparse

def build():
    parser = argparse.ArgumentParser(prog="station")
    commands = parser.add_subparsers(dest="command", required=True)

    report = commands.add_parser("report", help="сводка")
    report.add_argument("source")
    report.add_argument("--days", type=int, default=7)

    clean = commands.add_parser("clean", help="убрать старое")
    clean.add_argument("--dry-run", action="store_true")
    return parser

parser = build()
for line in ["report log.txt --days 3", "clean --dry-run"]:
    args = parser.parse_args(line.split())
    match args.command:
        case "report":
            print("сводка по", args.source, "за", args.days)
        case "clean":
            print("только показать" if args.dry_run else "удаляю")
```

```text output
сводка по log.txt за 3
только показать
```

```quiz py-q-862
Когда пора делить на команды?
- [ ] Когда параметров больше одного
- [x] Когда у программы появились разные дела с разными параметрами
- [ ] Сразу
> `station report` и `station clean` понятнее, чем `station --mode=clean`.
```

## Откуда ещё берут настройки

Пароль в команде увидят все, кто смотрит список программ. Его передают через переменную окружения. А обычные настройки складывают по старшинству.

```python run
import argparse
import os

os.environ["STATION_DAYS"] = "14"
config = {"days": 30}

parser = argparse.ArgumentParser()
parser.add_argument("--days", type=int)

def days(argv):
    typed = parser.parse_args(argv).days
    if typed is not None:
        return typed
    return int(os.environ.get("STATION_DAYS") or config["days"])

print(days(["--days", "3"]), days([]))
del os.environ["STATION_DAYS"]
print(days([]))
```

```text output
3 14
30
```

```order
Расставь настройки от самой сильной к самой слабой.
1. То, что набрали в команде
2. Переменная окружения
3. Файл настроек
4. Значение по умолчанию в программе
> Чем ближе к человеку, тем важнее.
```

```bug
Флажок `--days 0` не работает: берётся 7. Где ошибка?
---
args = parser.parse_args(["--days", "0"])
days = args.days or 7  <-
print(days)
> Ноль считается «нет». Нужно `default=7` в `add_argument` или проверка `is None`.
```

## Спросить или не спрашивать

```quiz py-q-863
Программу запускают ночью по расписанию. Можно ли в ней спрашивать «Вы уверены?»?
- [x] Нет: ответить некому, и она зависнет. Нужен флажок `--yes`
- [ ] Да
- [ ] Да, если вопрос короткий
> Команда должна уметь работать без человека.
```

```quiz py-q-864
Команда удаляет файлы. Что должно быть по умолчанию?
- [x] Показать, что будет удалено, а удалять только с `--yes`
- [ ] Удалять сразу
- [ ] Ничего не делать молча
> Самое безопасное поведение — по умолчанию.
```

## Отчёт Дельты

Период теперь меняют в команде, а не в коде, и лишней скобке взяться неоткуда.

```python run
import argparse
import sys
from pathlib import Path

def positive(text):
    value = int(text)
    if value < 1:
        raise argparse.ArgumentTypeError("нужно число от 1")
    return value

def main(argv):
    parser = argparse.ArgumentParser(prog="report", description="Сводка журнала")
    parser.add_argument("source", type=Path)
    parser.add_argument("-d", "--days", type=positive, default=7)
    parser.add_argument("--only", choices=["тревоги", "всё"], default="всё")
    try:
        args = parser.parse_args(argv)
    except SystemExit as error:
        return error.code

    if not args.source.exists():
        print("нет файла", args.source, file=sys.stderr)
        return 1

    rows = [line.split(maxsplit=1) for line in args.source.read_text(encoding="utf-8").splitlines()]
    rows = [(int(day), text) for day, text in rows if int(day) < args.days]
    if args.only == "тревоги":
        rows = [row for row in rows if "тревога" in row[1]]
    for day, text in rows:
        print(f"{day} дн. назад: {text}")
    return 0

Path("log.txt").write_text("0 обход\n2 тревога: G4\n9 тревога: T1\n", encoding="utf-8")
for line in ["log.txt", "log.txt --days 30 --only тревоги", "нет.txt", "log.txt -d 0"]:
    print("$ report", line)
    print("код", main(line.split()))
```

```text output
$ report log.txt
0 дн. назад: обход
2 дн. назад: тревога: G4
код 0
$ report log.txt --days 30 --only тревоги
2 дн. назад: тревога: G4
9 дн. назад: тревога: T1
код 0
$ report нет.txt
код 1
$ report log.txt -d 0
код 2
```

```quiz py-q-865
Какие коды вышли и почему?
- [ ] 0, 1, 2, 3
- [x] 0, 0, 1 и 2: два успеха, нет файла, неверный параметр
- [ ] Все нули
> Скрипт, который это запускает, поймёт разницу без чтения текста.
```

## Что запомнить

- Без чёрточек — обязательный, с чёрточками — по имени, `action="store_true"` — флажок.
- `type`, `choices`, `nargs` проверяют ввод за тебя. Справку `argparse` пишет сам.
- Разные дела — разные команды через `add_subparsers`.
- Ошибки — в `stderr`, ноль — только успех.
- Пароли передавай через окружение, а не в команде.
- Опасное по умолчанию только показывай.
