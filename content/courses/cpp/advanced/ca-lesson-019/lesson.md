# Кэш и порядок данных

Сложить два числа процессор успевает за одно мгновение. А **сходить за ними в память** стоит как двести сложений. Поэтому быстрый код это чаще всего не хитрый код, а данные, которые лежат рядом.

## Архив Горизонта

Лада берёт болты по одному со склада на соседнем острове. Пароход ходит дважды в день. Стул собрала за месяц. Теперь болты возит ящиком, и стульев больше, чем нас.

## Строка кэша

Процессор берёт из памяти не байт, а сразу **64 байта**. Это строка кэша. Соседи приезжают бесплатно.

```diagram
Регистр <step> | мгновенно | сотня чисел
Кэш L1 <step> | 4 такта | 48 КБ
Кэш L3 <step> | 40 тактов | десятки МБ

Память <data> | 200 тактов | гигабайты
---
Память -> Кэш L3: 64 байта
Кэш L3 -> Кэш L1: 64 байта
Кэш L1 -> Регистр: 4 байта
---
1. Память > Кэш L3: Попросили одно число, приехала вся строка из шестнадцати
2. Кэш L3 > Кэш L1: Строка едет ближе
3. Кэш L1 > Регистр: Следующие пятнадцать чисел уже здесь, ждать не надо
> Числа примерные и у каждого процессора свои. Важен разрыв: в пятьдесят раз между ближним кэшем и памятью.
```

## Кто сколько раз ходит в память

Маленькая модель кэша: помнит восемь последних строк и считает походы.

```cpp run
#include <algorithm>
#include <iostream>
#include <list>

struct Cache {
    void read(int number) {
        int line = number * 4 / 64;
        auto found = std::ranges::find(lines, line);
        if (found == lines.end()) ++misses;
        else lines.erase(found);
        lines.push_front(line);
        if (lines.size() > 8) lines.pop_back();
    }
    std::list<int> lines;
    int misses = 0;
};

int main() {
    constexpr int size = 64;
    Cache rows;
    for (int y = 0; y < size; ++y)
        for (int x = 0; x < size; ++x) rows.read(y * size + x);
    Cache columns;
    for (int x = 0; x < size; ++x)
        for (int y = 0; y < size; ++y) columns.read(y * size + x);
    std::cout << "по строкам " << rows.misses << ", по столбцам " << columns.misses << '\n';
}
```

```text output
по строкам 256, по столбцам 4096
```

Те же числа, та же сумма, а походов в шестнадцать раз больше. Поменять местами два `for` иногда самое выгодное ускорение дня.

```quiz ca-q-191
Почему `std::vector` обычно быстрее `std::list`, даже когда вставляют в середину?
- [ ] У него меньше методов
- [x] Элементы лежат подряд, и их привозят пачками, а узлы списка раскиданы по памяти
- [ ] Список использует замки
> Сдвинуть сотню соседних чисел дешевле, чем сходить за десятью узлами в разные концы памяти.
```

## Поля и пустоты

```cpp run
#include <cstdint>
#include <iostream>

struct Loose {
    std::uint8_t kind;
    double weight;
    std::uint8_t color;
    int id;
};
struct Tight {
    double weight;
    int id;
    std::uint8_t kind;
    std::uint8_t color;
};

int main() {
    std::cout << sizeof(Loose) << ' ' << sizeof(Tight) << '\n';
}
```

```text output
24 16
```

`double` стоит только по адресу, кратному восьми, поэтому компилятор вставляет **пустоты**. Большие поля вперёд, мелкие в конец, и структура худеет.

```order ca-q-192
Расставь поля, чтобы пустот стало меньше
1. double weight
2. int id
3. short floor
4. bool isBroken
> От больших к маленьким. Правило грубое, но почти всегда верное.
```

## Массив структур или структура массивов

Обновляем только места тысячи роботов, а в каждой структуре ещё имя, цвет и история. Едет всё, нужна малая часть.

```bug ca-q-193
Цикл трогает два числа, а в кэш приезжает 200 байт на робота. Какая строка виновата?
---
struct Robot {
    float x;
    float speed;
    std::array<char, 192> history; <-
};
for (Robot& robot : robots) robot.x += robot.speed;
> Редкое лежит вперемешку с частым. Историю выносят в отдельный массив, а места и скорости держат рядом.
```

```cpp run
#include <iostream>
#include <vector>

struct Robots {
    std::vector<float> x;
    std::vector<float> speed;

    void add(float place, float pace) {
        x.push_back(place);
        speed.push_back(pace);
    }
    void move() {
        for (std::size_t i = 0; i < x.size(); ++i) x[i] += speed[i];
    }
};

int main() {
    Robots robots;
    robots.add(0, 2);
    robots.add(10, -1);
    robots.move();
    std::cout << robots.x[0] << ' ' << robots.x[1] << '\n';
}
```

```text output
2 9
```

Это **структура массивов**, SoA. На ней стоят ECS в Unity и Mass в Unreal.

```compare cpp
struct Robots { std::vector<float> x, speed; };
=== c
struct robots { float *x, *speed; int count; };
> То же самое, память выделяют сами.
=== csharp
record struct Robot(float X, float Speed);
var robots = new Robot[1000];
> Массив `struct` лежит подряд, массив `class` хранит только адреса.
=== java
float[] x = new float[1000];
float[] speed = new float[1000];
> Объекты всегда по адресам, поэтому берут массивы чисел.
=== kotlin
val x = FloatArray(1000)
> `Array<Float>` хранит объекты, `FloatArray` числа.
=== swift
var x = ContiguousArray<Float>()
> Массив структур лежит подряд.
=== rust
struct Robots { x: Vec<f32>, speed: Vec<f32> }
> Поля Rust переставляет сам, чтобы не было пустот.
=== go
type Robots struct{ x, speed []float32 }
> Порядок полей важен, как в C++.
=== python
x = np.zeros(1000); speed = np.zeros(1000)
> Обычный список хранит адреса, NumPy числа подряд.
=== javascript typescript
const x = new Float32Array(1000);
> Типизированный массив лежит подряд.
=== php
$x = array_fill(0, 1000, 0.0);
> Раскладку не выбрать, для чисел есть `SplFixedArray`.
```

```work
Сосед по строке мешает потокам
Два потока считают каждый в **своей** переменной, а программа медленнее, чем с одним. Переменные попали в одну строку кэша, и ядра отбирают её друг у друга. Это false sharing. Лечат расстоянием: `alignas(std::hardware_destructive_interference_size)`.
```

## Что запомнить

- Память медленная, соседи приезжают вместе.
- Обходи массив по строкам.
- Частое держи рядом, редкое отдельно.
