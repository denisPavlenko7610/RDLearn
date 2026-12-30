# assert и правила, которые нельзя нарушать

Плохой ввод это жизнь: его проверяют и отвечают. А вот индекс `-1` внутри **твоего** кода это ошибка в самой программе. Её не обрабатывают, её **ловят** и чинят.

## Архив Горизонта

Марк повесил у бассейна табличку «глубина не бывает отрицательной». Мы смеялись. Во вторник бассейн показал минус два. Табличка сработала. Бассейн унесли.

## assert

```cpp run crash
#include <cassert>
#include <iostream>

int average(int total, int count) {
    assert(count > 0 && "считать не по кому");
    return total / count;
}

int main() {
    std::cout << average(90, 3) << '\n';
    std::cout << average(90, 0) << '\n';
}
```

**`assert`** останавливает программу и называет условие и строку. Без него ты увидел бы странное число где-то далеко отсюда.

- Работает в сборке для разработки.
- В готовой сборке определён `NDEBUG`, и `assert` исчезает **целиком**.

```bug ca-q-071
В готовой сборке робот перестал заводиться. Почему?
---
void prepare(Robot& robot) {
    assert(robot.start()); <-
    robot.walk();
}
> С `NDEBUG` исчезает всё, что в скобках, вместе с вызовом `start()`. Внутри `assert` ничего не делают, только проверяют.
```

## Проверка при сборке

То, что известно заранее, проверит компилятор. Это **`static_assert`**.

```cpp run
#include <array>
#include <iostream>

constexpr std::array floors{1, 2, 3, 5, 8};

constexpr bool isGrowing(const auto& items) {
    for (std::size_t i = 1; i < items.size(); ++i)
        if (items[i] <= items[i - 1]) return false;
    return true;
}

static_assert(isGrowing(floors), "этажи должны расти");
static_assert(sizeof(int) == 4);

int main() {
    std::cout << "этажей: " << floors.size() << '\n';
}
```

```text output
этажей: 5
```

Перепутай два числа местами, и программа не соберётся. Дешевле ошибки не бывает.

```pairs ca-q-072
Соедини беду и ответ на неё
человек ввёл буквы вместо числа = сообщение и ещё одна попытка
файл не открылся = ошибка вызывающему
индекс за границей в своём коде = `assert`
размер таблицы не степень двойки = `static_assert`
> Граница простая: если такое случится у честного пользователя, `assert` не годится.
```

## Три вида правил

- **Предусловие**: что должно быть верно на входе. `count > 0`.
- **Постусловие**: что обещает функция на выходе. «Список отсортирован».
- **Инвариант**: что верно всегда между вызовами. «Занято не больше, чем мест».

```cpp run
#include <algorithm>
#include <cassert>
#include <iostream>
#include <vector>

class Shelf {
public:
    explicit Shelf(int places) : places_(places) { check(); }

    void put(int item) {
        assert(!isFull());
        items_.insert(std::ranges::upper_bound(items_, item), item);
        check();
    }
    bool isFull() const { return std::ssize(items_) == places_; }
    int smallest() const { return items_.front(); }

private:
    void check() const {
        assert(std::ssize(items_) <= places_);
        assert(std::ranges::is_sorted(items_));
    }

    int places_;
    std::vector<int> items_;
};

int main() {
    Shelf shelf(3);
    for (int item : {7, 2, 5}) shelf.put(item);
    std::cout << shelf.smallest() << ' ' << shelf.isFull() << '\n';
}
```

```text output
2 1
```

Одна функция `check()` хранит все правила класса, и её зовут после каждого изменения.

```quiz ca-q-073
Метод `put` на полной полке. Кто виноват, если сработал `assert(!isFull())`?
- [ ] Класс `Shelf`: должен был отказать вежливо
- [x] Тот, кто звал: он не проверил `isFull()`
- [ ] Никто, программа просто устала
> Предусловие это договор. Нарушил вызывающий, а `assert` лишь показал где.
```

```compare cpp
assert(count > 0);
static_assert(sizeof(int) == 4);
=== c
assert(count > 0);
> Тот же макрос. `static_assert` есть с C11.
=== csharp
Debug.Assert(count > 0);
ArgumentOutOfRangeException.ThrowIfNegativeOrZero(count);
> На границе библиотеки бросают исключение.
=== java
assert count > 0 : "никого нет";
> Выключен, пока не запустишь с `-ea`.
=== kotlin
require(count > 0) { "никого нет" }
check(isOpen)
> `require` про аргументы, `check` про состояние. Работают всегда.
=== swift
precondition(count > 0)
> `assert` исчезает в готовой сборке, `precondition` остаётся.
=== rust
debug_assert!(count > 0);
> `assert!` работает всегда, `debug_assert!` только в разработке.
=== go
if count <= 0 { panic("никого нет") }
> `assert` нет намеренно.
=== python
assert count > 0, "никого нет"
> Исчезает с ключом `-O`.
=== javascript typescript
console.assert(count > 0, 'никого нет');
> Только пишет в консоль, не останавливает.
=== php
assert($count > 0);
> На рабочем сервере обычно выключен.
```

```work
Свои макросы
В крупных проектах у `assert` есть братья: Unreal даёт `check`, `verify` (выполняет выражение даже в готовой сборке) и `ensure` (пишет отчёт и едет дальше). В C++26 появляются **контракты**: `pre(count > 0)` прямо в объявлении функции, но компиляторы только учатся их понимать.
```

## Что запомнить

- `assert` ловит ошибки программиста, а не пользователя.
- Внутри `assert` ничего не меняют.
- Известное заранее проверяет `static_assert`.
