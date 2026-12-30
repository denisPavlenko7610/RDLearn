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

## Что запомнить

- Тест вызывает код и сравнивает с ожидаемым.
- pytest находит `test_*` сам.
- Отдельно проверяют границы.
