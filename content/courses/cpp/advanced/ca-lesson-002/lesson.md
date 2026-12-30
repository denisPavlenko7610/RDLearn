# Шаблоны классов

`std::vector<int>` и `std::vector<Robot>` это **шаблон класса**: код один, а тип внутри любой. Пора сделать такой же самому.

## Архив Горизонта

Рен подписал коробку «что угодно». Почта приняла. Доставила. Внутри оказалось что угодно. Получатель доволен, но боится открыть вторую.

## Коробка для любого типа

```cpp run
#include <iostream>
#include <optional>
#include <string>
#include <utility>
#include <vector>

template <typename T>
class Stack {
public:
    void push(T item) { items_.push_back(std::move(item)); }

    std::optional<T> pop() {
        if (items_.empty()) return std::nullopt;
        T top = std::move(items_.back());
        items_.pop_back();
        return top;
    }

private:
    std::vector<T> items_;
};

int main() {
    Stack<std::string> letters;
    letters.push("первое");
    letters.push("второе");
    std::cout << *letters.pop() << ' ' << *letters.pop() << ' ' << letters.pop().has_value() << '\n';
}
```

```text output
второе первое 0
```

- Имя `Stack` само по себе ещё не тип. Тип это **`Stack<std::string>`**.
- `Stack<int>` и `Stack<double>` друг другу не родня: общего предка у них нет.
- Метод печатается, только когда его позвали.

```quiz ca-q-021
Функция ждёт `Stack<double>`, а ей дают `Stack<int>`. Что будет?
- [ ] Числа превратятся в дробные
- [x] Ошибка сборки: это два разных типа
- [ ] Сработает, если стек пустой
> `int` превращается в `double`, но стек из них не превращается никогда.
```

## Число вместо типа

Параметром может быть и **значение**. Так устроен `std::array`: размер это часть типа.

```cpp run
#include <array>
#include <iostream>

template <typename T, int Size>
class Ring {
public:
    void add(T item) {
        items_[next_] = item;
        next_ = (next_ + 1) % Size;
    }
    T sum() const {
        T total{};
        for (const T& item : items_) total += item;
        return total;
    }

private:
    std::array<T, Size> items_{};
    int next_ = 0;
};

int main() {
    Ring<int, 3> last;
    for (int value : {10, 20, 30, 40}) last.add(value);
    std::cout << last.sum() << '\n';
}
```

```text output
90
```

Это **кольцевой буфер**: помнит последние три числа, а память больше не просит никогда. Любимая вещь в звуке, играх и приборах.

```order ca-q-022
Кольцо на три места, `next_` равен 0. Добавляем 10, 20, 30, 40. Что происходит?
1. 10 ложится на место 0
2. 20 и 30 занимают места 1 и 2
3. `next_` возвращается к 0, потому что 3 % 3 это 0
4. 40 затирает 10
> Старое исчезает само. Поэтому сумма 90, а не 100.
```

## Тип можно не писать

С C++17 компилятор выводит параметры класса по конструктору: `std::vector numbers{1, 2, 3};` и `std::pair p{1, 2.5};`. Называется **CTAD**.

```fill ca-q-023
Напиши тип: словарь, где имени соответствует список чисел
---
std::map<std::string, [[std::vector<int>|vector]]> scores;
> `vector` без угловых скобок это шаблон, а не тип. Внутри другого шаблона его надо назвать полностью.
```

```bug ca-q-024
Тело метода вынесли из класса. Где ошибка?
---
template <typename T>
class Box {
public:
    T take();
private:
    T item_{};
};
T Box::take() { <-
    return item_;
}
> Снаружи надо повторить шаблон: `template <typename T> T Box<T>::take()`. Поэтому короткие методы пишут прямо в классе.
```

```compare cpp
template <typename T>
class Stack { std::vector<T> items_; };
Stack<int> numbers;
=== c
struct stack { void *items; size_t item_size; };
> Типа нет, есть адрес и размер. Ошибку найдут при запуске.
=== csharp
class Stack<T> { private readonly List<T> items = []; }
> Для `struct` код отдельный, для классов общий.
=== java
class Stack<T> { private final List<T> items = new ArrayList<>(); }
> Во время работы `T` стёрт: везде `Object`.
=== kotlin
class Stack<T> { private val items = mutableListOf<T>() }
> `out T` и `in T` разрешают родство коробок.
=== swift
struct Stack<Element> { private var items: [Element] = [] }
> Копируется целиком, как любая структура.
=== rust
struct Stack<T> { items: Vec<T> }
> Числа в параметрах тоже есть: `Ring<T, const N: usize>`.
=== go
type Stack[T any] struct{ items []T }
> `any` значит «без требований».
=== typescript
class Stack<T> { private items: T[] = []; }
> Проверяет только сборка.
=== python
class Stack[T]:
    def __init__(self): self.items: list[T] = []
> Подсказка для проверяющих программ.
=== javascript php
class Stack { items = []; }
> Внутрь можно положить что угодно, хоть всё сразу.
```

```work
Свой контейнер пишут редко
Почти всегда хватает `vector`. Свой шаблон появляется вокруг него: кольцо, пул, очередь с замком. И обязательно короткое имя: `using Scores = std::map<std::string, std::vector<int>>;`, чтобы не читать угловые скобки весь день.
```

## Что запомнить

- `Stack<int>` это тип, `Stack` это форма.
- Параметром бывает и число: размер уходит в тип.
- Разные параметры дают неродственные типы.
