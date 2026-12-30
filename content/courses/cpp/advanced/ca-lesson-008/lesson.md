# Модульные тесты

Ты уже проверяешь программу: запускаешь и смотришь глазами. **Модульный тест** делает то же сам, за миллисекунду, и помнит все прошлые беды.

## Архив Горизонта

Зоя проверяет кофеварку каждое утро: чашка, кнопка, вкус. Вкус проверяет трижды. Мы предложили автоматизировать. Теперь кофе пьёт робот и ставит себе оценки.

## Тест это программа

```cpp run
#include <iostream>
#include <source_location>
#include <string>

int failed = 0;

template <typename T>
void expectEqual(const T& actual, const T& expected, std::source_location place = std::source_location::current()) {
    if (actual == expected) return;
    ++failed;
    std::cout << "строка " << place.line() << ": ждали " << expected << ", вышло " << actual << '\n';
}

int price(int cups) {
    return cups >= 10 ? cups * 4 : cups * 5;
}

int main() {
    expectEqual(price(0), 0);
    expectEqual(price(9), 45);
    expectEqual(price(10), 40);
    expectEqual(price(11), 45);
    std::cout << (failed ? "есть красные" : "всё зелёное") << '\n';
}
```

```text output
строка 22: ждали 45, вышло 44
есть красные
```

**`std::source_location::current()`** в аргументе по умолчанию даёт строку того, **кто звал**. Раньше для этого нужны были макросы.

Последняя проверка красная. Кто неправ, тест или код? Десять чашек по четыре это 40, одиннадцать это 44. Ошибся тест. Бывает и так.

```quiz ca-q-081
Скидка начинается с десяти чашек. Какие значения проверить обязательно?
- [ ] 1, 2, 3, 4, 5
- [x] 9 и 10: по обе стороны границы
- [ ] Миллион случайных
> Ошибаются на границе: `>` вместо `>=`. Середина обычно работает сама.
```

## Настоящие библиотеки

В работе берут **GoogleTest** или **Catch2**. Проверки те же, а запуск, отчёт и отбор тестов готовы.

```cpp
#include <gtest/gtest.h>

TEST(Price, StartsDiscountAtTenCups) {
    EXPECT_EQ(price(9), 45);
    EXPECT_EQ(price(10), 40);
}

TEST(Price, RejectsNegative) {
    EXPECT_THROW(price(-1), std::invalid_argument);
}
```

- `EXPECT_EQ` пишет ошибку и идёт дальше, **`ASSERT_EQ`** выходит из теста.
- Имя теста говорит, **что** обещано. Красное имя должно быть понятно без кода.

```order ca-q-082
Собери тест по шагам
1. Приготовить: создать кошелёк с десятью монетами
2. Сделать: заплатить три
3. Проверить: осталось семь
> По-английски Arrange, Act, Assert. Один тест, одно действие. Если действий три, при красном непонятно, какое сломалось.
```

## Подменить лишнее

Код, который сам смотрит на часы, проверить нельзя: утром ответ один, ночью другой. Поэтому часы **дают снаружи**.

```cpp run
#include <functional>
#include <iostream>
#include <string>
#include <utility>

class Greeter {
public:
    explicit Greeter(std::function<int()> hour) : hour_(std::move(hour)) {}
    std::string greet() const { return hour_() < 12 ? "Доброе утро" : "Добрый день"; }

private:
    std::function<int()> hour_;
};

int main() {
    Greeter morning([] { return 8; });
    Greeter evening([] { return 12; });
    std::cout << morning.greet() << '\n' << evening.greet() << '\n';
}
```

```text output
Доброе утро
Добрый день
```

```bug ca-q-083
Тест зелёный днём и красный ночью. Какая строка виновата?
---
bool isOpen() {
    auto now = std::chrono::system_clock::now(); <-
    auto hour = toHour(now);
    return hour >= 9 && hour < 21;
}
> Функция сама лезет за временем. Передай ей час аргументом, и тест сможет спросить про любой.
```

```compare cpp
TEST(Price, StartsAtTen) { EXPECT_EQ(price(10), 40); }
=== c
TEST_ASSERT_EQUAL_INT(40, price(10));
> Библиотека Unity, не путать с движком.
=== csharp
[Fact] public void StartsAtTen() => Assert.Equal(40, Price(10));
> xUnit. Ожидаемое стоит первым.
=== java
@Test void startsAtTen() { assertEquals(40, price(10)); }
> JUnit.
=== kotlin
@Test fun `starts at ten`() = assertEquals(40, price(10))
> Имя теста можно писать словами.
=== swift
@Test func startsAtTen() { #expect(price(10) == 40) }
> Swift Testing покажет обе стороны.
=== rust
#[test] fn starts_at_ten() { assert_eq!(price(10), 40); }
> Тесты лежат рядом с кодом, `cargo test` найдёт сам.
=== go
func TestPrice(t *testing.T) { if price(10) != 40 { t.Fail() } }
> Встроено в `go test`.
=== python
def test_starts_at_ten(): assert price(10) == 40
> pytest.
=== javascript typescript
test('starts at ten', () => expect(price(10)).toBe(40));
> Vitest или Jest.
=== php
public function testStartsAtTen(): void { $this->assertSame(40, price(10)); }
> PHPUnit.
```

```work
Тест на каждую найденную ошибку
Пришла жалоба: сначала пишут **красный тест**, который её повторяет, потом чинят. Так ошибка не вернётся тихо. Проверяют поведение, а не внутренности: иначе каждая перестановка кода ломает двадцать тестов.
```

## Что запомнить

- Приготовить, сделать, проверить.
- Проверяй обе стороны границы.
- Время, случай и сеть давай снаружи.
