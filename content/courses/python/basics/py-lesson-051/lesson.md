# Первые тесты

Научим код проверять сам себя, чтобы поломка находилась за секунду.

## Архив Горизонта

Вера поправила расчёт урона для турелей и не заметила, что броня перестала учитываться. Заметили на учениях.

## Тест — это функция с assert

```python run
def damage(power, armor):
    return max(0, power - armor)

def test_damage():
    assert damage(10, 3) == 7

test_damage()
print("тест прошёл")
```

```text output
тест прошёл
```

Тест вызывает код с известными данными и сравнивает ответ с ожидаемым. `assert` молчит, когда условие верно, и падает с `AssertionError`, когда нет.

Инструмент `pytest` сам находит файлы `test_*.py` и функции `test_*`, запускает их и показывает, где ожидание не совпало:

```text
python -m pip install pytest
python -m pytest
```

```quiz py-q-223
Как pytest узнаёт, что функция — тест?
- [x] По имени, начинающемуся с test_
- [ ] По слову assert внутри
- [ ] Функцию нужно зарегистрировать вручную
> Имена файлов и функций — часть договорённости.
```

```walk
def damage(power, armor):
    return max(0, power - armor)
def test_damage():
    result = damage(10, 3)
    assert result == 7
---
Код, который проверяем
> 1-2
Имя теста говорит, что он проверяет
> 3
Действие: вызвать настоящую функцию
> 4
Сверка: сравнить с ответом, который посчитали **сами**, а не программой
> 5
```

```python run crash
def damage(power, armor):
    return power + armor

def test_damage():
    assert damage(10, 3) == 7

test_damage()
```

Кто-то перепутал знак, и тест тут же упал. Без него ошибку нашли бы на учениях.

```text
$ python -m pytest
================= FAILURES =================
______________ test_damage ________________
    def test_damage():
>       assert damage(10, 3) == 7
E       assert 13 == 7
E        +  where 13 = damage(10, 3)
test_turret.py:5: AssertionError
========= 1 failed, 4 passed in 0.03s ======
```

```quiz py-q-769
Что показал pytest, чего нет у обычного `assert`?
- [x] Какое значение получилось на самом деле
- [ ] Номер строки
- [ ] Имя файла
> 13 вместо 7 — сразу видно, что числа сложили.
```

```pairs
Соедини имя теста с тем, понятно ли оно.
test_armor_cannot_make_damage_negative = ясно, какое правило сломано
test_zero_power_gives_zero = ясно, какой случай
test_1 = придётся открыть и читать
test_damage_works = непонятно, что именно
> Хорошее имя читают в списке упавших тестов, не открывая код.
```

```fill py-q-770
Проверяем, что броня поглощает весь удар. Что вставить?
---
def damage(power, armor):
    return max(0, power - armor)
def test_strong_armor():
    assert damage(2, 9) == [[0|-7|7]]
test_strong_armor()
print("ok")
> Урон не бывает отрицательным: это правило, а не просто вычитание.
```

## Границы

```python run
def damage(power, armor):
    return max(0, power - armor)

cases = [(10, 3, 7), (3, 3, 0), (2, 9, 0), (0, 0, 0)]
for power, armor, expected in cases:
    assert damage(power, armor) == expected, (power, armor)
print("проверено случаев:", len(cases))
```

```text output
проверено случаев: 4
```

Ошибки прячутся на границах: ноль, равенство, пустой список, самое большое значение. Обычный случай проверяют один раз, границы — каждую.

```predict py-q-224
Что напечатает код?
---
try:
    assert 2 + 2 == 5, "не сошлось"
except AssertionError as error:
    print(error)
= не сошлось
> Второе значение после запятой становится сообщением.
```

```compare python
def test_damage():
    assert damage(10, 3) == 7
=== javascript typescript
test("damage", () => expect(damage(10, 3)).toBe(7));
> В Jest и Vitest проверки пишут через expect.
=== java
@Test void damages() { assertEquals(7, damage(10, 3)); }
> JUnit находит тесты по аннотации @Test.
=== csharp
[Fact] public void Damages() => Assert.Equal(7, Damage(10, 3));
> xUnit помечает тесты атрибутом.
=== c cpp
TEST(Damage, Basic) { EXPECT_EQ(damage(10, 3), 7); }
> Это GoogleTest; в C часто пишут свои проверки.
=== php
$this->assertSame(7, damage(10, 3));
> PHPUnit: тесты — методы класса.
=== go
func TestDamage(t *testing.T) {
    if damage(10, 3) != 7 { t.Fail() }
}
> Тесты входят в стандартную поставку, assert нет.
=== kotlin
@Test fun damages() = assertEquals(7, damage(10, 3))
> Используют kotlin.test или JUnit.
=== swift
func testDamage() { XCTAssertEqual(damage(10, 3), 7) }
> XCTest ищет методы с префиксом test.
=== rust
#[test]
fn damages() { assert_eq!(damage(10, 3), 7); }
> Тесты помечают атрибутом #[test].
```

```pairs
Соедини функцию с границей, на которой она чаще ломается.
среднее списка = пустой список
скидка от 100 монет = ровно 100
первые три элемента = список из двух
возраст от 18 = 17 и 18
> Бери значение прямо на границе и по одному с каждой стороны.
```

```quiz py-q-771
У функции всего два режима: больше порога и нет. Сколько случаев нужно?
- [ ] Один
- [ ] Сто
- [x] Три: ниже порога, ровно порог, выше
> Сто случайных чисел могут ни разу не попасть в сам порог.
```

```predict py-q-772
Что выведет программа?
---
def grade(score):
    return "сдал" if score > 60 else "не сдал"

print([grade(s) for s in (59, 60, 61)])
= ['не сдал', 'не сдал', 'сдал']
> Правило звучало «от 60». Значение на границе показало, что в коде `>` вместо `>=`.
```

## Найди ошибку

```python run
def test_damage():
    damage = 7
    assert damage

test_damage()
print("ok")
```

```text output
ok
```

Тест ничего не проверяет: функция расчёта не вызывается, а `assert 7` всегда верен. Сравнивай результат настоящего вызова с ожидаемым числом.

```work
Ошибка приводит тест
Нашли поломку, сначала пишут тест, который из-за неё красный. Потом чинят. Так ошибка не вернётся. Большинство хороших тестов в проектах появились именно так, а не из мечты о ста процентах.
```

## Свой запускатель за десять строк

pytest делает многое, но суть проста: найти функции `test_`, запустить и записать, кто упал. Соберём такой сами.

```python run
def run(tests):
    failed = 0
    for test in tests:
        try:
            test()
            print("✓", test.__name__)
        except AssertionError as error:
            failed += 1
            print("✗", test.__name__, error)
    print(f"прошло {len(tests) - failed}, упало {failed}")

def damage(power, armor):
    return max(0, power - armor)

def test_usual():
    assert damage(10, 3) == 7

def test_strong_armor():
    assert damage(2, 9) == 0

def test_wrong_on_purpose():
    got = damage(5, 5)
    assert got == 1, f"вышло {got}"

run([test_usual, test_strong_armor, test_wrong_on_purpose])
```

```text output
✓ test_usual
✓ test_strong_armor
✗ test_wrong_on_purpose вышло 0
прошло 2, упало 1
```

```quiz py-q-773
Почему упавший тест не остановил остальные?
- [x] Запускатель ловит `AssertionError` и идёт дальше
- [ ] Тесты запускаются на разных компьютерах
- [ ] Он был последним
> Хочется видеть **все** поломки сразу, а не чинить по одной.
```

## Настоящий pytest

А вот то же самое с настоящим `pytest`. Он сам нашёл обе функции по имени `test_`.

```fastapi run
def damage(power, armor):
    return max(0, power - armor)

def test_usual():
    assert damage(10, 3) == 7

def test_strong_armor():
    assert damage(2, 9) == 0
```

```text output
..                                                                       [100%]
2 passed
```

Каждая точка — прошедший тест. Сломаем функцию и посмотрим, что он скажет.

```fastapi run
def damage(power, armor):
    return power - armor

def test_usual():
    assert damage(10, 3) == 7

def test_strong_armor():
    assert damage(2, 9) == 0
```

```text output
.F                                                                       [100%]
=================================== FAILURES ===================================
______________________________ test_strong_armor _______________________________

    def test_strong_armor():
>       assert damage(2, 9) == 0
E       assert -7 == 0
E        +  where -7 = damage(2, 9)

main.py:8: AssertionError
=========================== short test summary info ============================
FAILED main.py::test_strong_armor - assert -7 == 0
1 failed, 1 passed
```

Буква `F` на месте второй точки, а ниже — причина: вышло −7, а ждали ноль.

## Проверить, что будет ошибка

Плохие данные функция должна отвергнуть. Это тоже проверяют.

```python run
def set_power(value):
    if value < 0:
        raise ValueError(f"мощность {value}")
    return value

def test_negative_power():
    try:
        set_power(-1)
    except ValueError as error:
        assert "-1" in str(error)
    else:
        raise AssertionError("ошибки не было")

test_negative_power()
print("отвергает")
```

```text output
отвергает
```

В pytest это короче: `with pytest.raises(ValueError, match="-1"):`.

```quiz py-q-774
Зачем здесь `else`?
- [x] Если ошибки не случилось, тест обязан упасть
- [ ] Для порядка
- [ ] Чтобы поймать другую ошибку
> Без него тест прошёл бы и с функцией, которая принимает всё подряд.
```

## Сначала тест

Можно написать тест **до** кода. Он падает, потом ты пишешь код, и он проходит. Так ты точно знаешь, что тест умеет падать.

```order
Расставь шаги этого способа.
1. Написать тест на новое правило
2. Увидеть, что он падает
3. Написать самый простой код, чтобы он прошёл
4. Привести код в порядок, тесты по-прежнему проходят
> Его называют TDD. Не обязательно всегда, но для исправления ошибок он отличный: сначала тест, который её показывает.
```

```quiz py-q-775
Тест ни разу не падал. Можно ли ему верить?
- [x] Нет, пока не увидишь, как он ловит поломку
- [ ] Да
- [ ] Да, если он длинный
> Сломай код нарочно на минуту. Если тест молчит, он ничего не проверяет.
```

```quiz py-q-776
Функции пишет дату «сегодня» и случайное число. Почему её трудно проверить?
- [ ] Её нельзя вызвать
- [x] Ответ каждый раз другой
- [ ] Она медленная
> Такие вещи передают снаружи. Как — в уроке о подмене.
```

## Урон, который не забудет про броню

```python run
def damage(power, armor, critical=False):
    """Урон турели: удар минус броня, критический удар вдвое сильнее."""
    if power < 0 or armor < 0:
        raise ValueError("сила и броня не бывают отрицательными")
    if critical:
        power *= 2
    return max(0, power - armor)

def test_armor_reduces_damage():
    assert damage(10, 3) == 7

def test_armor_cannot_heal():
    assert damage(2, 9) == 0
    assert damage(9, 9) == 0

def test_critical_doubles_power_before_armor():
    assert damage(10, 3, critical=True) == 17

def test_rejects_negative():
    for args in [(-1, 0), (0, -1)]:
        try:
            damage(*args)
        except ValueError:
            continue
        raise AssertionError(f"пропустил {args}")

tests = [value for name, value in list(globals().items()) if name.startswith("test_")]
for test in tests:
    test()
print("прошло тестов:", len(tests))
```

```text output
прошло тестов: 4
```

```quiz py-q-777
Кто-то уберёт броню из формулы. Какие тесты упадут?
- [ ] Никакие
- [ ] Только последний
- [x] Все, где броня не ноль: первые три
> Поломка найдётся за секунду, а не на учениях.
```

```quiz py-q-778
В третьем тесте 17, а не 14. Что он закрепляет?
- [x] Удваивают силу до вычитания брони, а не после
- [ ] Скорость
- [ ] Название функции
> 10 · 2 − 3 = 17. А (10 − 3) · 2 было бы 14. Тест хранит решение, о котором договорились.
```

## Что запомнить

- Тест: вызвать настоящую функцию и сравнить с ответом, посчитанным отдельно.
- Имя теста называет правило или случай.
- Проверяй границу и по одному значению с каждой стороны.
- Проверяй и то, что плохие данные отвергаются.
- Убедись, что тест умеет падать. На каждую найденную ошибку — новый тест.
