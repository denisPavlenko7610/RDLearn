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

## Что запомнить

- Случаи записывают таблицей.
- Проверяют и правильные, и неправильные входы.
- В таблице должны быть разные ожидаемые ответы.
