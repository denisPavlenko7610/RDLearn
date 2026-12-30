# Структуры

Имя, здоровье и скорость в трёх отдельных списках рано или поздно перепутаются. **Структура** собирает связанные данные в один свой тип.

## Архив Горизонта

Лада чинила робота по записям. Имена были в одной тетради, поломки в другой. Она аккуратно пришила руку кофеварке. Кофеварка теперь машет гостям. Никто не жалуется.

## Свой тип

```cpp run
#include <iostream>
#include <string>

struct Robot {
    std::string name;
    int hp = 100;
    double speed = 1.0;
};

int main() {
    Robot byte{"Byte", 80, 2.5};
    Robot rusty{.name = "Rusty", .hp = 40};

    byte.hp -= 15;
    std::cout << byte.name << ' ' << byte.hp << '\n';
    std::cout << rusty.name << ' ' << rusty.hp << ' ' << rusty.speed << '\n';
}
```

```text output
Byte 65
Rusty 40 1
```

- Внутри лежат **поля**, к ним ходят через точку.
- У поля может быть значение по умолчанию.
- С точкой и именем видно, что куда: `.hp = 40`. Порядок имён такой же, как в структуре.
- После `}` стоит точка с запятой. Её забывают все.

```predict cpp-q-111
Структура копируется целиком
---
#include <iostream>
#include <string>

struct Robot {
    std::string name;
    int hp;
};

int main() {
    Robot first{"Byte", 100};
    Robot second = first;
    second.hp = 1;
    std::cout << first.hp << ' ' << second.name << '\n';
}
= 100 Byte
> Это две разные вещи. В C#, Java или Python оба имени показывали бы на один объект.
```

## Структура и функции

```cpp run
#include <iostream>
#include <string>
#include <vector>

struct Robot {
    std::string name;
    int hp = 100;
};

void repair(Robot& robot, int points) {
    robot.hp += points;
}

const Robot& weakest(const std::vector<Robot>& crew) {
    const Robot* found = &crew[0];
    for (const auto& robot : crew) {
        if (robot.hp < found->hp) found = &robot;
    }
    return *found;
}

int main() {
    std::vector<Robot> crew{{"Byte", 60}, {"Rusty", 15}, {"Tin", 90}};
    repair(crew[1], 5);
    std::cout << weakest(crew).name << ' ' << crew[1].hp << '\n';
}
```

```text output
Rusty 20
```

Правила прежние: менять по `&`, читать по `const&`. Про звёздочку в `const Robot*` расскажет урок об указателях, пока это просто «место лучшего».

```quiz cpp-q-112
Функция печатает карточку робота. Какой заголовок?
- [ ] `void show(Robot robot)`
- [ ] `void show(Robot& robot)`
- [x] `void show(const Robot& robot)`
> Первый скопирует и имя, и всё остальное. Второй пугает: вдруг поменяет.
```

## Сравнить и вернуть

```cpp run
#include <iostream>

struct Point {
    int x = 0;
    int y = 0;
    bool operator==(const Point&) const = default;
};

Point move(Point point, int dx, int dy) {
    return {point.x + dx, point.y + dy};
}

int main() {
    Point start{1, 2};
    Point end = move(start, 3, 0);
    std::cout << end.x << ' ' << end.y << ' ' << (end == Point{4, 2}) << '\n';

    auto [x, y] = end;
    std::cout << x + y << '\n';
}
```

```text output
4 2 1
6
```

Строка с `= default` просит компилятор сравнивать по полям: сам он сравнение не придумает. А вернуть структуру значит вернуть **несколько ответов** сразу.

```pairs cpp-q-113
Что делает запись
Robot byte{}; = все поля по умолчанию
byte.hp = 5; = меняет одно поле
auto [x, y] = point; = раскладывает поля по именам
Robot copy = byte; = делает вторую такую же вещь
> Структуру можно вложить в другую, положить в `vector` и вернуть из функции.
```

```compare cpp
struct Point { int x = 0; int y = 0; };
Point p{.x = 3};
=== c
struct point { int x; int y; };
struct point p = {.x = 3};
> Значений по умолчанию нет, остальное обнулится.
=== csharp
record struct Point(int X, int Y);
var p = new Point { X = 3 };
> `struct` копируется, `class` нет. У `record` сравнение готово.
=== java
record Point(int x, int y) { }
var p = new Point(3, 0);
> Поля менять нельзя.
=== kotlin
data class Point(val x: Int = 0, val y: Int = 0)
val p = Point(x = 3)
> Сравнение и `copy` в подарок.
=== python
@dataclass
class Point:
    x: int = 0
    y: int = 0
> Имена показывают на один объект.
=== javascript typescript
const p = { x: 3, y: 0 };
> Объект без объявления типа.
=== swift
struct Point { var x = 0; var y = 0 }
let p = Point(x: 3)
> Копируется, как в C++.
=== rust
#[derive(Default, PartialEq)]
struct Point { x: i32, y: i32 }
let p = Point { x: 3, ..Default::default() };
> Сравнение просят явно.
=== go
type Point struct{ X, Y int }
p := Point{X: 3}
> Копируется, сравнивается через `==`.
=== php
final class Point { public function __construct(public int $x = 0, public int $y = 0) {} }
$p = new Point(x: 3);
> Имена аргументов как в C++20.
```

```work
Меньше параметров
Функция `spawn(12, 40, true, false, 3)` на ревью вызывает вопрос: где тут скорость? Настройки собирают в структуру: `spawn({.x = 12, .y = 40, .isFriendly = true})`. Новое поле со значением по умолчанию не ломает старые вызовы.
```

## Что запомнить

- `struct` собирает поля в один тип.
- Структура копируется целиком.
- Несколько ответов из функции это тоже структура.
