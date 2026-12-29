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

## Что запомнить

- Код в `src`, проверки в `tests`.
- `python -m пакет` запускает `__main__.py`.
- `main(args)` возвращает код завершения и легко проверяется.
