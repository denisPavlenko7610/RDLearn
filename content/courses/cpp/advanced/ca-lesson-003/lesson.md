# Специализация и if constexpr

Форма подходит почти всем, а одному типу нужна своя. Для этого есть **специализация** и её младшая сестра **`if constexpr`**.

## Архив Горизонта

Вера печатает акты по форме. Для кота форма не подошла: нет ИНН, подпись лапой. Вера завела отдельную форму. Теперь у кота документов больше, чем у нас.

## Своя версия для одного типа

```cpp run
#include <iostream>
#include <string>

template <typename T>
struct Printer {
    static void show(const T& value) { std::cout << value << '\n'; }
};

template <>
struct Printer<bool> {
    static void show(bool value) { std::cout << (value ? "да" : "нет") << '\n'; }
};

int main() {
    Printer<int>::show(42);
    Printer<bool>::show(true);
}
```

```text output
42
да
```

- `template <>` с типом в скобках у имени это **полная специализация**.
- Компилятор всегда берёт самую точную подходящую версию.
- Специализировать можно и часть: `struct Printer<std::vector<T>>` это **частичная**, для любого вектора.

```cpp run
#include <iostream>
#include <vector>

template <typename T>
struct Printer {
    static void show(const T& value) { std::cout << value; }
};

template <typename T>
struct Printer<std::vector<T>> {
    static void show(const std::vector<T>& items) {
        std::cout << "[ ";
        for (const T& item : items) {
            Printer<T>::show(item);
            std::cout << ' ';
        }
        std::cout << ']';
    }
};

int main() {
    std::vector<std::vector<int>> field{{1, 2}, {3}};
    Printer<decltype(field)>::show(field);
    std::cout << '\n';
}
```

```text output
[ [ 1 2 ] [ 3 ] ]
```

Вектор векторов напечатался сам: версия для вектора позвала себя для внутреннего.

```quiz ca-q-031
Есть общий `Printer<T>`, `Printer<std::vector<T>>` и `Printer<std::vector<bool>>`. Какой возьмут для `std::vector<bool>`?
- [ ] Общий, он написан первым
- [x] `Printer<std::vector<bool>>`, он самый точный
- [ ] Ошибка: подходят сразу три
> Порядок в файле не важен. Побеждает тот, кто описывает тип точнее.
```

## if constexpr: выбор при сборке

Для функции специализация обычно не нужна. Проще спросить тип прямо внутри.

```cpp run
#include <iostream>
#include <string>
#include <type_traits>

template <typename T>
std::string describe(const T& value) {
    if constexpr (std::is_same_v<T, bool>) {
        return value ? "включено" : "выключено";
    } else if constexpr (std::is_arithmetic_v<T>) {
        return "число " + std::to_string(value);
    } else {
        return "текст " + value;
    }
}

int main() {
    std::cout << describe(true) << '\n' << describe(7) << '\n' << describe(std::string("привет")) << '\n';
}
```

```text output
включено
число 7
текст привет
```

Ветки, которые не подошли, **исчезают** ещё до проверки. Поэтому `"текст " + value` не мешает числам. Обычный `if` проверил бы все ветки для каждого типа и не собрался бы.

```bug ca-q-032
Программа не собирается для `describe(7)`. Какая строка виновата?
---
template <typename T>
std::string describe(const T& value) {
    if (std::is_arithmetic_v<T>) { <-
        return std::to_string(value);
    }
    return value;
}
> Нужен `if constexpr` и `else`. С обычным `if` строка `return value;` остаётся и для числа, а число в строку не превращается.
```

```pairs ca-q-033
Соедини проверку и её смысл
`std::is_same_v<T, int>` = это ровно `int`
`std::is_integral_v<T>` = любое целое, даже `bool` и `char`
`std::is_pointer_v<T>` = это указатель
`std::remove_reference_t<T>` = не проверка: тот же тип без ссылки
> Лежат в `<type_traits>`. Окончание `_v` даёт значение, `_t` даёт тип.
```

```compare cpp
if constexpr (std::is_integral_v<T>) { }
template <> struct Printer<bool> { };
=== c
#define show(x) _Generic((x), bool: show_bool, default: show_int)(x)
> `_Generic` выбирает функцию по типу.
=== csharp
if (typeof(T) == typeof(bool)) { }
> Для `struct` лишнюю ветку выкинет JIT.
=== java kotlin
if (value instanceof Boolean flag) { }
> Проверка при запуске: типы шаблона стёрты.
=== swift
extension Printer where T == Bool { }
> Отдельные методы для подходящего типа.
=== rust
impl Show for bool { }
impl Show for i32 { }
> Своя реализация трейта у каждого типа.
=== go
switch v := any(value).(type) { case bool: }
> Выбор при запуске.
=== typescript
type Label<T> = T extends boolean ? 'flag' : 'other';
> Условие над типами, а не над значениями.
=== python
@singledispatch
def show(value): ...
> Версию выбирают по типу первого аргумента.
=== javascript php
if (typeof value === 'boolean') { }
> Обычный `if`, тип узнают на ходу.
```

```work
Перегрузка вместо специализации
Функции почти не специализируют: рядом пишут обычную перегрузку, её правила проще. Специализация нужна для чужих точек настройки: `std::hash<MyKey>`, чтобы свой тип лёг в `unordered_map`, и `std::formatter<MyType>`, чтобы его печатал `std::print`.
```

## Что запомнить

- Побеждает самая точная версия.
- `if constexpr` выбрасывает лишние ветки при сборке.
- `std::hash` и `std::formatter` настраивают специализацией.
