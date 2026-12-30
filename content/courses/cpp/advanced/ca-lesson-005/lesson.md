# Сколько угодно аргументов

`std::print` берёт хоть один аргумент, хоть десять, и все разных типов. Это **вариативный шаблон**: параметров столько, сколько дали.

## Архив Горизонта

Сэм принимает заказы. «Мне борщ, чай, салат, кота погладить и счёт.» Раньше на каждую длину заказа был свой бланк. Бланк на сорок блюд использовали один раз. На свадьбе чаек.

## Пачка параметров

```cpp run
#include <iostream>

template <typename... Dishes>
void order(const Dishes&... dishes) {
    std::cout << sizeof...(dishes) << ": ";
    ((std::cout << dishes << ' '), ...);
    std::cout << '\n';
}

int main() {
    order("борщ");
    order("чай", 2, 3.5, 'c');
}
```

```text output
1: борщ 
4: чай 2 3.5 c 
```

- **`typename... Dishes`** это **пачка** типов, а `dishes` пачка значений.
- `sizeof...` говорит, сколько их.
- `(выражение, ...)` повторяет выражение для каждого. Это **свёртка**, fold.

## Свёртка со знаком

```cpp run
#include <iostream>

template <typename... Numbers>
auto total(Numbers... numbers) {
    return (numbers + ... + 0);
}

template <typename... Flags>
bool allReady(Flags... flags) {
    return (flags && ...);
}

int main() {
    std::cout << total(1, 2, 3.5) << ' ' << total() << '\n';
    std::cout << allReady(true, true, false) << '\n';
}
```

```text output
6.5 0
0
```

`+ 0` в конце спасает пустой вызов: складывать нечего, и ответ ноль. Для `&&` пустая пачка сама даёт `true`.

```pairs ca-q-051
Во что развернётся свёртка для `a, b, c`?
`(args + ...)` = `a + (b + c)`
`(... + args)` = `(a + b) + c`
`(args + ... + 0)` = `a + (b + (c + 0))`
`(show(args), ...)` = три вызова по порядку
> Многоточие справа, значит, скобки копятся справа. Для сложения всё равно, для вычитания уже нет.
```

```quiz ca-q-052
Что ответит `total()` без `+ 0` в свёртке?
- [ ] Ноль
- [x] Программа не соберётся
- [ ] Случайное число
> У сложения нет ответа для пустоты. Он есть только у `&&`, `||` и запятой.
```

## Передать дальше как есть

Часто пачку принимают, чтобы отдать конструктору. Временное надо переместить, а чужое нельзя трогать. Это **идеальная передача**: `T&&` и `std::forward`.

```cpp run
#include <iostream>
#include <memory>
#include <string>
#include <utility>

struct Table {
    Table(std::string guest, int seats) : guest(std::move(guest)), seats(seats) {}
    std::string guest;
    int seats;
};

template <typename T, typename... Args>
std::unique_ptr<T> reserve(Args&&... args) {
    std::cout << "готовлю место\n";
    return std::unique_ptr<T>(new T(std::forward<Args>(args)...));
}

int main() {
    std::string name = "Рен";
    auto table = reserve<Table>(name, 4);
    std::cout << table->guest << ' ' << table->seats << ", имя на месте: " << name << '\n';
}
```

```text output
готовлю место
Рен 4, имя на месте: Рен
```

- `Args&&` в шаблоне это **универсальная ссылка**: подходит и временному, и постоянному.
- **`std::forward`** передаёт аргумент таким, каким он пришёл. `std::move` здесь украл бы `name`.
- Так написаны `make_unique` и `emplace_back`.

```bug ca-q-053
После вызова строка вызывающего оказалась пустой. Кто её забрал?
---
template <typename... Args>
void add(std::vector<std::string>& list, Args&&... args) {
    (list.push_back(std::move(args)), ...); <-
}
> `std::move` забирает всё подряд, даже чужие переменные. Нужен `std::forward<Args>(args)`.
```

```compare cpp
template <typename... T>
auto total(T... n) { return (n + ... + 0); }
=== c
int total(int count, ...);
> `va_list`: тип и число аргументов проверяет только совесть.
=== csharp
int Total(params ReadOnlySpan<int> n) => 0;
> Все одного типа.
=== java
int total(int... n) { return IntStream.of(n).sum(); }
> Внутри это массив.
=== kotlin
fun total(vararg n: Int) = n.sum()
> Готовый массив передают со звёздочкой: `total(*list)`.
=== swift
func total(_ n: Int...) -> Int { n.reduce(0, +) }
> Разные типы умеют пачки: `each T`.
=== rust
macro_rules! total { ($($n:expr),*) => { 0 $(+ $n)* } }
> Для этого есть макросы, как `println!`.
=== go
func total(n ...int) int { return 0 }
> Внутри срез.
=== python
def total(*n): return sum(n)
> Типы любые.
=== javascript typescript
const total = (...n) => n.reduce((a, b) => a + b, 0);
> Три точки там же, где и в C++.
=== php
function total(int ...$n) { return array_sum($n); }
> Три точки перед именем.
```

```work
Где это встретится
Сам ты напишешь вариативный шаблон раз в полгода, а пользоваться будешь каждый день: `emplace_back(args...)`, `std::make_unique<T>(args...)`, `std::print`. На собеседовании спросят разницу `move` и `forward`: первый всегда отдаёт, второй отдаёт, только если пришло временное.
```

## Что запомнить

- `...` слева от имени собирает пачку, справа раскрывает.
- Свёртка повторяет действие для каждого.
- Пришло как `Args&&`, уходи через `std::forward`.
