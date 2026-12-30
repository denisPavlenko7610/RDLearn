# Шаблоны функций

Функция `max` для `int`, такая же для `double`, такая же для строк. Три копии, и ошибку чинить тоже трижды. **Шаблон** это одна запись, по которой компилятор сам печатает нужные функции.

## Архив Горизонта

Лада сделала формочку для деталей. Кай залил туда сталь, потом пластик, потом суп. Суп держит форму. Теперь это называется обед.

## Одна форма, много типов

```cpp run
#include <iostream>
#include <string>

template <typename T>
T larger(T first, T second) {
    return first < second ? second : first;
}

int main() {
    std::cout << larger(3, 7) << '\n';
    std::cout << larger(2.5, 1.5) << '\n';
    std::cout << larger<std::string>("болт", "гайка") << '\n';
}
```

```text output
7
2.5
гайка
```

- **`template <typename T>`** говорит: `T` это тип, который станет известен потом.
- Тип компилятор обычно **выводит** сам, по аргументам. В третьей строке мы назвали его явно, иначе вышли бы указатели на символы.
- Под каждый использованный тип появляется своя функция. Это называется **инстанцирование**.

```quiz ca-q-011
В программе есть `larger(1, 2)` и `larger(3, 4)`. Сколько функций напечатает компилятор?
- [x] Одну, `larger<int>`
- [ ] Две, по одной на вызов
- [ ] Ни одной, шаблон работает во время запуска
> Считаются типы, а не вызовы. Второй вызов возьмёт ту же готовую функцию.
```

## Когда тип не выводится

```cpp run broken
#include <iostream>

template <typename T>
T larger(T first, T second) {
    return first < second ? second : first;
}

int main() {
    std::cout << larger(3, 7.5) << '\n';
}
```

По первому аргументу `T` это `int`, по второму `double`. Компилятор не выбирает за тебя. Выхода три: `larger<double>(3, 7.5)`, привести аргумент или разрешить два типа.

```cpp run
#include <iostream>

template <typename A, typename B>
auto larger(A first, B second) {
    return first < second ? second : first;
}

int main() {
    std::cout << larger(3, 7.5) << '\n';
}
```

```text output
7.5
```

**`auto`** в ответе значит «посмотри на `return` и реши сам».

```pairs ca-q-012
Соедини вызов и то, что получится
`larger(1, 2)` = `T` выведен как `int`
`larger<double>(1, 2)` = `T` назван явно, числа станут дробными
`larger(1, 2.0)` при одном `T` = ошибка: типы спорят
`larger("a", "b")` = сравнятся адреса, а не тексты
> Последний случай самый коварный: собирается и иногда даже угадывает.
```

## Чего шаблон требует от типа

Шаблон не спрашивает заранее. Он просто пробует: нет у типа `<`, и ошибка появится внутри шаблона.

```bug ca-q-013
`struct Bolt { int size; };` и вызов `larger(Bolt{3}, Bolt{5})`. На какую строку укажет компилятор?
---
template <typename T>
T larger(T first, T second) {
    return first < second ? second : first; <-
}
> У `Bolt` нет `<`. Ошибку покажут внутри шаблона, хотя виноват вызов. Ищи в сообщении слова `requested here`: там твоя строка.
```

Короткая запись того же самого: `auto larger(auto first, auto second)`. Это тоже шаблон, просто без имени типа.

```compare cpp
template <typename T>
T larger(T a, T b) { return a < b ? b : a; }
=== c
#define LARGER(a, b) ((a) < (b) ? (b) : (a))
> Макрос подставляет текст и считает аргумент дважды.
=== csharp
T Larger<T>(T a, T b) where T : IComparable<T> =>
    a.CompareTo(b) < 0 ? b : a;
> Требование к типу пишут сразу, в `where`.
=== java
<T extends Comparable<T>> T larger(T a, T b) {
    return a.compareTo(b) < 0 ? b : a;
}
> Функция одна на все типы, `int` превращается в объект.
=== kotlin
fun <T : Comparable<T>> larger(a: T, b: T) = if (a < b) b else a
> Знак `<` сам зовёт `compareTo`.
=== swift
func larger<T: Comparable>(_ a: T, _ b: T) -> T { a < b ? b : a }
> Без `Comparable` знак `<` не разрешат.
=== rust
fn larger<T: PartialOrd>(a: T, b: T) -> T { if a < b { b } else { a } }
> Функции тоже печатаются под каждый тип.
=== go
func larger[T cmp.Ordered](a, b T) T { return max(a, b) }
> Типовые параметры в квадратных скобках.
=== typescript
const larger = <T,>(a: T, b: T): T => (a < b ? b : a);
> Типы исчезают после сборки.
=== python javascript php
larger = lambda a, b: b if a < b else a
> Типов у аргументов нет, проверка случится при запуске.
```

```work
Шаблоны живут в заголовках
Тело шаблона нужно каждому файлу, который его зовёт, поэтому его пишут в `.h`, а не в `.cpp`. Отсюда долгая сборка больших проектов. Поэтому шаблон заводят, когда нужен **второй** тип, а не на всякий случай.
```

## Что запомнить

- Шаблон это форма, функции по ней печатает компилятор.
- Тип выводится по аргументам, и они не должны спорить.
- Тело шаблона лежит в заголовке.
