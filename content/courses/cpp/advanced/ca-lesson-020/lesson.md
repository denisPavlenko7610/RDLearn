# Новый C++ и чужие компьютеры

C++ обновляют каждые три года, и код на нём становится короче. А ещё его запускают на телефоне, приставке и холодильнике, где `int` и пути к файлам ведут себя по-своему.

## Архив Горизонта

Арсен привёз табличку с порта. На нашем столе она читалась «ВХОД», на их «ДОХВ». Читали с другого конца. С тех пор на табличках рисуем стрелку, откуда начинать.

## Цепочки ranges

```cpp run
#include <iostream>
#include <ranges>
#include <string>
#include <vector>

struct Robot {
    std::string name;
    int charge;
};

int main() {
    std::vector<Robot> robots{{"Байт", 80}, {"Бит", 5}, {"Герц", 60}, {"Вольт", 95}};
    auto ready = robots | std::views::filter([](const Robot& robot) { return robot.charge >= 50; })
                        | std::views::transform(&Robot::name)
                        | std::views::take(2);
    for (const auto& name : ready) std::cout << name << '\n';
}
```

```text output
Байт
Герц
```

**`views`** ничего не копируют и считают по требованию: пока не спросили, работы нет. Нужен настоящий вектор, добавь в конец `std::ranges::to<std::vector>()`.

```quiz ca-q-201
В векторе миллион роботов, а цепочка кончается на `take(2)`. Скольких проверит `filter`?
- [ ] Весь миллион
- [x] Столько, сколько понадобится, чтобы найти двух подходящих
- [ ] Ровно двух
> Элементы идут по цепочке по одному. Нашлись двое, и дальше никто не спрашивает.
```

## Сравнение одной строкой

```cpp run
#include <algorithm>
#include <compare>
#include <iostream>
#include <vector>

struct Version {
    int major;
    int minor;
    auto operator<=>(const Version&) const = default;
};

int main() {
    std::vector<Version> list{{1, 10}, {1, 9}, {0, 30}};
    std::ranges::sort(list);
    for (auto [major, minor] : list) std::cout << major << '.' << minor << ' ';
    std::cout << (Version{2, 0} > Version{1, 99}) << '\n';
}
```

```text output
0.30 1.9 1.10 1
```

**`<=>`** зовут «космический корабль». Одна строка даёт все шесть сравнений, поля сравниваются сверху вниз.

```pairs ca-q-202
Соедини версию языка и подарок
C++17 = `optional`, `string_view`, `if constexpr`, распаковка `auto [a, b]`
C++20 = концепты, `ranges`, `<=>`, корутины, модули
C++23 = `std::print`, `std::expected`, `ranges::to`
C++26 = контракты, рефлексия, `std::execution`
> Стандарт выходит раньше, чем его поймут все компиляторы. Таблица поддержки есть на cppreference.
```

## Что меняется от системы к системе

```cpp run
#include <bit>
#include <cstdint>
#include <iostream>

int main() {
    std::cout << "long: " << sizeof(long) << ", указатель: " << sizeof(void*) << '\n';
    std::cout << "int32: " << sizeof(std::int32_t) << ", int64: " << sizeof(std::int64_t) << '\n';
    std::cout << (std::endian::native == std::endian::little ? "младший байт первый" : "старший байт первый") << '\n';
}
```

```text output
long: 4, указатель: 4
int32: 4, int64: 8
младший байт первый
```

Здесь `long` занимает 4 байта, на Linux 8, на Windows снова 4. Поэтому для файлов и сети берут **`std::int32_t`** и братьев.

```bug ca-q-203
Сохранение, записанное на одной системе, не читается на другой. Какая строка виновата?
---
struct Save {
    std::int32_t level;
    long coins; <-
    std::uint8_t lives;
};
file.write(reinterpret_cast<const char*>(&save), sizeof save);
> У `long` везде свой размер. А ещё между полями бывают разные пустоты, поэтому поля пишут по одному, а не структурой целиком.
```

- Пути собирает **`std::filesystem::path`**: `folder / "save.bin"` сам поставит нужную черту.
- `#ifdef _WIN32` прячут в один файл, остальной код о системе не знает.
- Есть ли возможность, спрашивают у компилятора: `#ifdef __cpp_lib_expected`.

```fill ca-q-204
Собрать путь к файлу так, чтобы работало на любой системе
---
std::filesystem::path file = [[folder / "saves" / "one.bin"|folder + "\\saves\\one.bin"]];
> Обратная черта это только Windows. Для `path` оператор `/` значит «внутри».
```

```compare cpp
robots | std::views::filter(isReady) | std::views::transform(&Robot::name)
=== c
for (int i = 0; i < count; i++) if (is_ready(robots[i])) puts(robots[i].name);
> Обычный цикл.
=== csharp
robots.Where(r => r.IsReady).Select(r => r.Name)
> LINQ тоже считает по требованию.
=== java
robots.stream().filter(Robot::isReady).map(Robot::name)
> Поток одноразовый.
=== kotlin
robots.asSequence().filter { it.isReady }.map { it.name }
> Без `asSequence` каждый шаг строит список.
=== swift
robots.lazy.filter(\.isReady).map(\.name)
> Без `lazy` считает сразу.
=== rust
robots.iter().filter(|r| r.is_ready()).map(|r| &r.name)
> Ленивые всегда.
=== go
for r := range robots { if r.Ready { fmt.Println(r.Name) } }
> Предпочитают обычный цикл.
=== python
(r.name for r in robots if r.is_ready)
> Круглые скобки, значит, по требованию.
=== javascript typescript
robots.values().filter(r => r.isReady).map(r => r.name)
> Методы итераторов ленивы, методы массива нет.
=== php
array_map(fn($r) => $r->name, array_filter($robots, fn($r) => $r->isReady))
> Считает сразу, внутри массивы.
```

```work
Какой стандарт выбрать
Берут самый новый, который понимают **все** компиляторы проекта. Для приставки или старого Android это может быть C++17. Unreal Engine 5 собирается с C++20. Проверка простая: сервер сборки собирает на Windows, Linux и macOS каждый коммит, и сюрпризы приходят сразу, а не перед выпуском.
```

## Что запомнить

- `views` считают по требованию и не копируют.
- `<=>` с `default` даёт все сравнения.
- Для файлов и сети: `std::int32_t` и запись по полям.
