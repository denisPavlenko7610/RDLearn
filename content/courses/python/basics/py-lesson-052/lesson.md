# Параметризация

Один тест — много наборов данных, без копирования.

## Архив Горизонта

Таблицу тарифов проверяли двенадцатью почти одинаковыми функциями. В седьмой ожидали чужое число, и она проходила.

## Таблица случаев

```python run
def fare(distance):
    if distance <= 0:
        return 0
    return 30 if distance <= 5 else 30 + (distance - 5) * 4

cases = [(0, 0), (1, 30), (5, 30), (6, 34)]
failed = [(d, fare(d), want) for d, want in cases if fare(d) != want]
print(failed or f"все {len(cases)} прошли")
```

```text output
все 4 прошли
```

Данные отделены от проверки: новый случай — одна строка. В pytest это делает декоратор:

```text
import pytest

@pytest.mark.parametrize("distance, expected", [(0, 0), (5, 30), (6, 34)])
def test_fare(distance, expected):
    assert fare(distance) == expected
```

Каждый набор запускается как отдельный тест, и по имени видно, какой упал.

```quiz py-q-225
Что даёт parametrize по сравнению с циклом внутри теста?
- [x] Каждый набор проверяется и падает отдельно
- [ ] Тесты выполняются без assert
- [ ] Ожидаемые значения не нужны
> Цикл остановился бы на первом расхождении.
```

```text
$ python -m pytest -v
test_fare.py::test_fare[0-0] PASSED
test_fare.py::test_fare[5-30] PASSED
test_fare.py::test_fare[6-34] FAILED
E       assert 35 == 34
```

В скобках стоят данные случая. Сразу видно, что сломалось шестое расстояние, а пятое в порядке.

```quiz py-q-779
Чем это лучше трёх `assert` подряд в одном тесте?
- [ ] Ничем
- [x] Упавший случай не мешает проверить остальные
- [ ] Работает быстрее
> С тремя `assert` ты узнал бы только о первом.
```

```walk
@pytest.mark.parametrize("distance, expected", [
    (0, 0),
    (5, 30),
    (6, 34),
])
def test_fare(distance, expected):
    assert fare(distance) == expected
---
Имена параметров одной строкой через запятую
> 1
Каждая скобка — отдельный запуск
> 2-4
Параметры теста называются так же
> 6
Тело написано один раз
> 7
```

Запусти настоящий pytest: из одной функции получилось три теста.

```fastapi run
import pytest

def fare(distance):
    if distance <= 0:
        return 0
    return 30 if distance <= 5 else 30 + (distance - 5) * 4

@pytest.mark.parametrize("distance, expected", [(0, 0), (5, 30), (6, 34)])
def test_fare(distance, expected):
    assert fare(distance) == expected
```

```text output
...                                                                      [100%]
3 passed
```

Запускатель с таблицей легко сделать и самому. В последнем случае ожидание нарочно неверное.

```python run
def check(function, cases):
    for args, expected in cases:
        got = function(*args)
        if got == expected:
            print("✓", *args, "→", got)
        else:
            print("✗", *args, "→", got, "а ждали", expected)

def fare(distance):
    if distance <= 0:
        return 0
    return 30 if distance <= 5 else 30 + (distance - 5) * 4

check(fare, [((0,), 0), ((5,), 30), ((6,), 35)])
```

```text output
✓ 0 → 0
✓ 5 → 30
✗ 6 → 34 а ждали 35
```

```predict py-q-780
Что выведет программа?
---
cases = [("да", True), ("нет", False), ("ДА", True)]

def agree(text):
    return text == "да"

print([text for text, want in cases if agree(text) != want])
= ['ДА']
> Третий случай нашёл забытые большие буквы.
```

## Ошибочные входы

```python run
def parse_count(text):
    if not text.isdigit():
        raise ValueError(text)
    return int(text)

for bad in ["", "-1", "два"]:
    try:
        parse_count(bad)
    except ValueError:
        print("отклонено", repr(bad))
    else:
        print("пропущено", repr(bad))
```

```text output
отклонено ''
отклонено '-1'
отклонено 'два'
```

Проверяют не только правильные входы, но и то, что неправильные отклоняются. В pytest для этого есть `with pytest.raises(ValueError):` — тест падает, если ошибки не было.

```fill py-q-226
Тест должен пройти, только если возникнет ValueError.
---
with pytest.[[raises|warns|skip]](ValueError):
    parse_count("два")
> raises ждёт названное исключение.
```

```pairs
Соедини плохой вход с тем, что он проверяет.
"" = пустую строку
"  12 " = пробелы по краям
"-1" = число вне правил
"12a" = почти число
None = совсем не тот тип
> Такой набор стоит держать под рукой для любой функции, которая читает текст.
```

```predict py-q-781
Что выведет программа?
---
for text in ["12", "²", "٣", "1.5"]:
    print(repr(text), text.isdigit())
= '12' True
= '²' True
= '٣' True
= '1.5' False
> Маленькая двойка и арабская тройка для `isdigit` тоже цифры. А `int("²")` упадёт. Тут надёжнее попробовать `int` и поймать ошибку.
```

В pytest обе идеи складываются: таблица плохих входов и `raises`.

```fastapi run
import pytest

def parse_count(text):
    if not text.isdigit():
        raise ValueError(f"не число: {text!r}")
    return int(text)

@pytest.mark.parametrize("bad", ["", "-1", "два", " 5"])
def test_rejects(bad):
    with pytest.raises(ValueError, match="не число"):
        parse_count(bad)
```

```text output
....                                                                     [100%]
4 passed
```

```order
Собери проверку, что плохой вход отвергнут.
1. try:
2.     parse_count("два")
3. except ValueError:
4.     print("отклонено")
5. else:
6.     raise AssertionError("пропущено")
> `else` превращает «ошибки не было» в упавший тест.
```

## Найди ошибку

```python run
def is_even(n):
    return n % 2 == 0

cases = [(2, True), (4, True), (6, True)]
print(all(is_even(n) == want for n, want in cases))
```

```text output
True
```

Все случаи одного вида: функция `return True` тоже прошла бы. Добавь нечётное число с ожиданием `False`.

```work
Назови случаи
Без имён отчёт говорит `test_price[3-7-True]`, и надо гадать. Параметр `ids` или `pytest.param(..., id="скидка на краю")` исправляют это. Когда в таблице больше пятнадцати строк, половину обычно можно убрать.
```

## Какие случаи взять

Все числа не проверишь. Раздели входы на группы, внутри которых функция ведёт себя одинаково, и возьми по одному. Плюс каждая граница.

```python run
def fare(distance):
    if distance <= 0:
        return 0
    return 30 if distance <= 5 else 30 + (distance - 5) * 4

groups = {
    "нет поездки": [-1, 0],
    "короткая": [1, 3, 5],
    "длинная": [6, 20],
}
for name, values in groups.items():
    print(name, [(v, fare(v)) for v in values])
```

```text output
нет поездки [(-1, 0), (0, 0)]
короткая [(1, 30), (3, 30), (5, 30)]
длинная [(6, 34), (20, 90)]
```

```quiz py-q-782
Почему в таблице есть и 5, и 6?
- [ ] Для красоты
- [ ] Это любимые числа Веры
- [x] Между ними меняется правило
> Ошибка `<= 6` вместо `<= 5` видна только на шестёрке.
```

```quiz py-q-783
Нужно ли добавлять 7, 8, 9 и 10?
- [ ] Да, чем больше, тем лучше
- [ ] Да, иначе не считается
- [x] Нет: они в той же группе, что и 6 с 20
> Лишние случаи не ловят новых ошибок, а читать таблицу мешают.
```

```bug
Таблица выглядит солидно, но одну ошибку не поймает никогда. Какой строки не хватает рядом с этой?
---
cases = [
    (10, True),
    (12, True),  <-
    (3, False),
]
> Правило «от десяти». Проверены 10, 12 и 3, а девятки нет. Функция `n > 3` прошла бы эту таблицу целиком.
```

## Ожидание считают руками

```bug
Этот тест не упадёт никогда. Почему?
---
def fare(distance):
    return 30 + (distance - 5) * 4
for distance in [6, 20]:
    expected = 30 + (distance - 5) * 4  <-
    assert fare(distance) == expected
> Ожидание посчитано той же формулой. Ошибка в ней повторится и здесь. Пиши готовое число: 34 и 90.
```

```quiz py-q-784
Откуда брать ожидаемые числа?
- [ ] Придумать
- [x] Из правил, старых чеков или посчитать на бумаге
- [ ] Запустить функцию и скопировать ответ
> Скопированный ответ закрепит и ошибку. Исключение — рефакторинг: там нужно именно нынешнее поведение.
```

## Правило для любых данных

Вместо готовых ответов можно проверить **свойство**: оно верно всегда. Данные при этом берут случайные.

```python run
import random

def fare(distance):
    if distance <= 0:
        return 0
    return 30 if distance <= 5 else 30 + (distance - 5) * 4

random.seed(7)
for _ in range(1000):
    a, b = sorted(random.randint(0, 60) for _ in range(2))
    assert fare(a) <= fare(b), (a, b)
print("дальше никогда не дешевле")
```

```text output
дальше никогда не дешевле
```

```quiz py-q-785
Зачем `random.seed(7)`?
- [ ] Это счастливое число
- [x] Чтобы упавший случай повторился при следующем запуске
- [ ] Чтобы числа были больше
> Тест, который падает «иногда», быстро перестают слушать.
```

```pairs
Соедини функцию со свойством, которое верно всегда.
сортировка = длина не меняется, соседи по порядку
сохранить и прочитать = вернулось то же самое
скидка = цена не растёт и не меньше нуля
перевернуть строку дважды = исходная строка
> Библиотека `hypothesis` сама придумывает данные и сокращает упавший пример до самого маленького.
```

## Тарифы одной таблицей

Двенадцать одинаковых функций Веры становятся таблицей. Чужое число в седьмой строке теперь видно глазами.

```python run
def fare(distance, night=False):
    """Цена поездки: 30 до пяти километров, дальше по 4, ночью на пятую часть дороже."""
    if distance <= 0:
        return 0
    price = 30 if distance <= 5 else 30 + (distance - 5) * 4
    return round(price * 1.2) if night else price

CASES = [
    # км, ночь, цена, почему
    (0, False, 0, "не поехали"),
    (1, False, 30, "короткая"),
    (5, False, 30, "граница"),
    (6, False, 34, "сразу после границы"),
    (20, False, 90, "длинная"),
    (5, True, 36, "ночь, короткая"),
    (6, True, 41, "ночь, округление"),
    (0, True, 0, "ночью не поехали"),
]

failed = 0
for distance, night, expected, why in CASES:
    got = fare(distance, night)
    if got != expected:
        failed += 1
        print(f"✗ {why}: {got} вместо {expected}")
print(f"случаев {len(CASES)}, упало {failed}")
```

```text output
случаев 8, упало 0
```

```quiz py-q-786
Зачем в таблице последний столбец?
- [ ] Чтобы строки были длиннее
- [ ] Его требует pytest
- [x] Объяснить, почему этот случай здесь
> Через год по нему поймут, какую строку можно убрать, а какую нельзя.
```

```fill py-q-787
Добавь случай: ночь, 10 километров. Днём это 50. Что вставить?
---
price = round((30 + (10 - 5) * 4) * 1.2)
expected = [[60|50|62]]
print(price == expected)
> 50 и ещё пятая часть, 10.
```

## Что запомнить

- Таблица случаев отделяет данные от проверки. В pytest это `parametrize`.
- Бери по одному значению из каждой группы и каждую границу.
- Ожидание считай отдельно, а не той же формулой.
- Плохие входы тоже проверяй таблицей.
- Свойство проверяют на случайных данных с постоянным `seed`.
