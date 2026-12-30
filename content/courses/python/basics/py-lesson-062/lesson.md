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

## Что запомнить

- `argparse` разбирает и проверяет аргументы.
- `type` и `default` задают вид значения.
- Код выхода сообщает, получилось ли.
