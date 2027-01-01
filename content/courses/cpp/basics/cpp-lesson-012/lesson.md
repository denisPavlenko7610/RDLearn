# Алгоритмы и лямбды

Отсортировать, найти, посчитать: это уже написано и отлажено за тебя. Осталось сказать алгоритму **правило**, а для этого в C++ есть лямбды.

## Архив Горизонта

Арсен сортировал коробки сам. Одну выше, другую ниже, третью на ногу. На сороковой он сел на неё и сказал: «Пусть будет сортировка сидя». Утром Лада показала ему `std::ranges::sort`. Он заплакал. Возможно, из-за ноги.

## Готовые алгоритмы

```cpp run
#include <algorithm>
#include <iostream>
#include <vector>

int main() {
    std::vector<int> boxes{5, 1, 4, 1};
    std::ranges::sort(boxes);
    for (int box : boxes) std::cout << box << ' ';
    std::cout << '\n';

    std::cout << std::ranges::max(boxes) << '\n';
    std::cout << std::ranges::count(boxes, 1) << '\n';
    std::cout << (std::ranges::find(boxes, 7) == boxes.end()) << '\n';
}
```

```text output
1 1 4 5 
5
2
1
```

Имена с **`std::ranges::`** берут список целиком. В старом коде увидишь `std::sort(boxes.begin(), boxes.end())`: то же самое, но начало и конец пишут руками.

## Лямбда: правило на месте

**Лямбда** это функция без имени. Её пишут прямо там, где нужна.

```cpp run
#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

struct Box {
    std::string title;
    int height;
};

int main() {
    std::vector<Box> boxes{{"tea", 30}, {"piano", 150}, {"lamp", 60}};

    std::ranges::sort(boxes, [](const Box& a, const Box& b) { return a.height > b.height; });
    std::cout << boxes[0].title << '\n';

    std::ranges::sort(boxes, {}, &Box::title);
    std::cout << boxes[0].title << '\n';

    auto isTall = [](const Box& box) { return box.height > 50; };
    std::cout << std::ranges::count_if(boxes, isTall) << '\n';
}
```

```text output
piano
lamp
2
```

- `[]` начало лямбды, дальше параметры и тело, как у функции.
- Первая сортировка: правило «кто раньше». Здесь выше значит раньше.
- Вторая: третьим аргументом поле, по которому смотреть. `{}` это «обычное сравнение».

```pairs cpp-q-121
Какой алгоритм взять
есть ли хоть одна хрупкая = any_of
сколько тяжёлых = count_if
первая красная = find_if
по росту = sort
> У каждого имени смысл видно сразу. Свой цикл пришлось бы прочитать целиком.
```

## Что лямбда берёт с собой

В квадратных скобках перечисляют переменные снаружи. Это **захват**.

```cpp run
#include <iostream>

int main() {
    int limit = 50;
    int found = 0;

    auto check = [limit, &found](int height) {
        if (height > limit) ++found;
    };
    limit = 0;
    check(30);
    check(70);
    std::cout << found << '\n';
}
```

```text output
1
```

`limit` скопирован в момент создания: потом его поменяли, а лямбда не заметила. `&found` взят по ссылке, поэтому счётчик настоящий.

```predict cpp-q-122
Копия или ссылка?
---
#include <iostream>

int main() {
    int cups = 1;
    auto byCopy = [cups] { return cups; };
    auto byReference = [&cups] { return cups; };
    cups = 5;
    std::cout << byCopy() << ' ' << byReference() << '\n';
}
= 1 5
> Копия запомнила прошлое, ссылка смотрит на настоящее. Но если переменная исчезнет раньше лямбды, ссылка останется в пустоте.
```

```quiz cpp-q-123
Лямбду сохранили и вызовут позже, когда функция уже закончится. Как захватить местную `name`?
- [ ] `[&name]`
- [x] `[name]`
- [ ] `[]`
> Ссылка пережила бы свою переменную. Копия поедет вместе с лямбдой.
```

## Конвейер

```cpp run
#include <iostream>
#include <ranges>
#include <vector>

int main() {
    std::vector<int> heights{30, 150, 60, 90};
    auto tall = heights
        | std::views::filter([](int h) { return h > 50; })
        | std::views::transform([](int h) { return h / 10; });

    for (int h : tall) std::cout << h << ' ';
    std::cout << '\n';
}
```

```text output
15 6 9 
```

**`views`** ничего не копируют: каждое число проходит все ступени в момент, когда его просят.

```compare cpp
std::ranges::sort(boxes, {}, &Box::height);
auto n = std::ranges::count_if(boxes, [](const Box& b) { return b.height > 50; });
=== c
qsort(boxes, count, sizeof *boxes, compareHeight);
> Правило это отдельная функция с `void *`.
=== csharp
boxes.Sort((a, b) => a.Height.CompareTo(b.Height));
var n = boxes.Count(b => b.Height > 50);
> LINQ похож на `views`: тоже ленивый.
=== java
boxes.sort(comparingInt(Box::height));
long n = boxes.stream().filter(b -> b.height() > 50).count();
> `stream` можно пройти один раз.
=== kotlin
boxes.sortBy { it.height }
val n = boxes.count { it.height > 50 }
> Один параметр зовётся `it`.
=== python
boxes.sort(key=lambda b: b.height)
n = sum(b.height > 50 for b in boxes)
> Лямбда только на одно выражение.
=== javascript typescript
boxes.sort((a, b) => a.height - b.height);
const n = boxes.filter(b => b.height > 50).length;
> Без правила `sort` сравнит числа как текст.
=== swift
boxes.sort { $0.height < $1.height }
let n = boxes.count { $0.height > 50 }
> Параметры можно звать `$0` и `$1`.
=== rust
boxes.sort_by_key(|b| b.height);
let n = boxes.iter().filter(|b| b.height > 50).count();
> Захват проверяет компилятор.
=== go
slices.SortFunc(boxes, func(a, b Box) int { return a.Height - b.Height })
> Фильтр обычно пишут циклом.
=== php
usort($boxes, fn($a, $b) => $a->height <=> $b->height);
> Стрелочная функция захватывает копии сама.
```

```work
Свой цикл или алгоритм
На ревью говорят: «нет ли для этого алгоритма?» Имя `any_of` читается быстрее, чем цикл с флагом, и ошибиться в нём негде. Но лямбда на десять строк хуже цикла: такую выносят в обычную функцию с именем.
```

## Что запомнить

- Сначала поищи готовое в `std::ranges`.
- Лямбда — функция на месте: список захвата `[захват]`, параметры `(параметры)`, затем тело.
- Живёт дольше переменной, значит, захватывай копией.
