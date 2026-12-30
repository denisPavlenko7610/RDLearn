# Массивы и span

Под `vector` лежит самая простая вещь в языке: **массив**, ряд одинаковых ячеек подряд. Встретишь его в каждом втором старом проекте.

## Архив Горизонта

Аравинд построил десять домиков в ряд и раздал ключи. В одиннадцатый постучался гость. «Но домиков десять», сказал Аравинд. «Странно», ответил гость, «а я там уже ужинал».

## Ячейки подряд

```cpp run
#include <array>
#include <iostream>

int main() {
    std::array<int, 4> houses{3, 1, 4};

    houses[3] = 9;
    for (int people : houses) std::cout << people << ' ';
    std::cout << "| " << houses.size() << '\n';

    std::cout << &houses[1] - &houses[0] << '\n';
}
```

```text output
3 1 4 9 | 4
1
```

**`std::array<int, 4>`** это массив, который знает свой размер. Размер задан навсегда и известен компилятору. Недостающие значения станут нулями.

Последняя строка вычитает адреса: соседняя ячейка ровно в одном шаге.

## Старый массив

```cpp run
#include <iostream>
#include <iterator>

int main() {
    int houses[] = {3, 1, 4};
    const int* first = houses;

    std::cout << std::size(houses) << '\n';
    std::cout << *first << ' ' << *(first + 2) << ' ' << first[2] << '\n';
}
```

```text output
3
3 4 4
```

Имя массива легко превращается в адрес первой ячейки. `first + 2` это адрес через две ячейки, а `first[2]` то же самое, только короче.

```predict cpp-q-151
Шагаем по массиву
---
#include <iostream>

int main() {
    int steps[] = {10, 20, 30, 40};
    int* p = steps;
    ++p;
    p += 2;
    std::cout << *p << ' ' << p - steps << '\n';
}
= 40 3
> Указатель сдвигается целыми ячейками, а не байтами. Разность адресов говорит, на сколько ячеек ушли.
```

## Размер потерялся

Передай старый массив функции, и до неё дойдёт только адрес. Сколько ячеек, она не знает.

```cpp run crash
#include <iostream>

int sum(const int* values, int count) {
    int total = 0;
    for (int i = 0; i <= count; ++i) total += values[i];
    return total;
}

int main() {
    int* rooms = new int[3]{1, 2, 3};
    std::cout << sum(rooms, 3) << '\n';
}
```

Одна лишняя чёрточка, `<=` вместо `<`, и цикл залез в чужую память. Ответ случайный. Заодно здесь забыли освободить память: этим займётся следующий урок.

```quiz cpp-q-152
Почему `<=` здесь ошибка?
- [ ] `count` может быть отрицательным
- [x] В массиве из трёх ячеек нет ячейки с номером 3
- [ ] `total` переполнится
> Ошибка на единицу: самая частая на свете. Проход без номеров, `for (int x : …)`, её не допускает.
```

## span: адрес вместе с размером

**`std::span`** это пара «адрес и длина». Он ничего не копирует и подходит ко всему, что лежит подряд.

```cpp run
#include <array>
#include <iostream>
#include <span>
#include <vector>

int sum(std::span<const int> values) {
    int total = 0;
    for (int value : values) total += value;
    return total;
}

int main() {
    std::vector<int> list{1, 2, 3};
    std::array<int, 2> pair{10, 20};
    int old[] = {5, 5};

    std::cout << sum(list) << ' ' << sum(pair) << ' ' << sum(old) << '\n';
    std::cout << sum(std::span(list).first(2)) << '\n';
}
```

```text output
6 30 10
3
```

Для текста есть такой же взгляд со стороны, **`std::string_view`**: строка, которую не копируют.

```fill cpp-q-153
Функция читает кусок чисел, откуда бы он ни пришёл
---
void show([[std::span<const int> values|const int* values]]);
> Указатель забыл бы длину. И помни: `span` не владеет данными, хранить его дольше хозяина нельзя.
```

```compare cpp
std::array<int, 3> a{1, 2, 3};
void show(std::span<const int> part);
=== c
int a[3] = {1, 2, 3};
void show(const int *part, size_t count);
> Длину всегда передают отдельно.
=== csharp
int[] a = [1, 2, 3];
void Show(ReadOnlySpan<int> part)
> `Span` пришёл в C# с той же идеей.
=== java
int[] a = {1, 2, 3};
> Массив знает длину. Куска без копии нет.
=== rust
let a = [1, 2, 3];
fn show(part: &[i32])
> Срез это адрес и длина, за жизнью следит компилятор.
=== go
a := [3]int{1, 2, 3}
part := a[0:2]
> Срез помнит ещё и вместимость.
=== swift
let a = [1, 2, 3]
let part = a[0..<2]
> У среза номера остаются прежними.
=== kotlin
val a = intArrayOf(1, 2, 3)
val part = a.sliceArray(0..1)
> Это уже копия.
=== python
part = a[0:2]
> У списка срез копия. Без копии работает `memoryview`.
=== javascript typescript
const part = bytes.subarray(0, 2);
> У `Uint8Array` общий кусок, а `slice` копирует.
=== php
$part = array_slice($a, 0, 2);
> Копия.
```

```work
Heartbleed
В 2014 году библиотека OpenSSL поверила длине, которую прислал чужой компьютер, и отдавала куски своей памяти вместе с паролями. Там не сравнили два числа. С тех пор правило простое: длина едет вместе с данными, и её проверяют. `span` делает первую половину за тебя.
```

## Что запомнить

- Массив это ячейки подряд, первая имеет номер 0.
- Указатель на массив теряет размер.
- В функцию передавай `std::span`.
