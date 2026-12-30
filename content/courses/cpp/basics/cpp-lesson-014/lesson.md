# Указатели

**Указатель** это переменная, в которой лежит не вещь, а её **адрес** в памяти. Как бумажка с адресом: сама она не посылка, но по ней посылку находят.

## Архив Горизонта

Тимур получил бумажку с адресом. По адресу лежала другая бумажка с другим адресом. На пятой бумажке было написано «спасибо за прогулку». Почерк Кая.

## Адрес и то, что по нему лежит

```cpp run
#include <iostream>

int main() {
    int box = 7;
    int* note = &box;

    std::cout << *note << '\n';
    *note = 20;
    std::cout << box << '\n';
    std::cout << (note == &box) << '\n';
}
```

```text output
7
20
1
```

- **`&box`** берёт адрес переменной.
- **`int*`** это тип «адрес числа `int`».
- **`*note`** идёт по адресу и достаёт то, что там лежит. Это **разыменование**.

```diagram
note <data> | адрес box | указатель
box <data> | 20 | сама вещь
---
note -> box: *note
---
1. note: В note лежит только адрес
2. note > box: Звёздочка идёт по адресу к самой вещи
> Скопируешь `note`, получишь вторую бумажку с тем же адресом. Вещь останется одна.
```

```pairs cpp-q-141
Что означает запись
int* p = &x; = p хранит адрес x
*p = 5; = кладёт 5 туда, куда смотрит p
p = &y; = p теперь смотрит на y
p == nullptr = проверка, что адреса нет
> Одна звёздочка в двух ролях: в объявлении это часть типа, в деле это «пойти по адресу».
```

## Пустой адрес

У ссылки хозяин есть всегда, а указатель может никуда не смотреть. Тогда в нём **`nullptr`**. Идти по нему нельзя.

```cpp run crash
#include <iostream>

struct Robot {
    int hp = 100;
};

int main() {
    Robot* nearest = nullptr;
    std::cout << "ищу\n";
    std::cout << nearest->hp << '\n';
}
```

**`nearest->hp`** это короткая запись `(*nearest).hp`: пойти по адресу и взять поле. Перед этим проверяют, что адрес есть.

```cpp run
#include <iostream>
#include <string>
#include <vector>

struct Robot {
    std::string name;
    int hp;
};

Robot* find(std::vector<Robot>& crew, const std::string& name) {
    for (auto& robot : crew) {
        if (robot.name == name) return &robot;
    }
    return nullptr;
}

int main() {
    std::vector<Robot> crew{{"Byte", 60}, {"Rusty", 15}};
    if (Robot* robot = find(crew, "Rusty")) {
        robot->hp += 10;
        std::cout << crew[1].hp << '\n';
    }
    std::cout << (find(crew, "Kai") == nullptr) << '\n';
}
```

```text output
25
1
```

Функция честно отвечает: нашла, вот адрес; не нашла, вот пусто.

```quiz cpp-q-142
Параметр функции: ссылка `Robot&` или указатель `Robot*`?
- [ ] Указатель, он быстрее
- [x] Ссылка, если вещь есть всегда. Указатель, если её может не быть
- [ ] Разницы нет
> По скорости они одинаковы. Указатель говорит читателю: «тут может быть пусто, проверь».
```

## const рядом со звёздочкой

```bug cpp-q-143
Какая строка не соберётся?
---
int hp = 50;
const int* look = &hp;
std::cout << *look;
*look = 100; <-
> `const int*` разрешает смотреть, но не менять. А перевести `look` на другой адрес можно. Читай справа налево: «указатель на `int`, который `const`».
```

```compare cpp
Robot* robot = find(crew, "Rusty");
if (robot) robot->hp += 10;
=== c
struct robot *robot = find(crew, "Rusty");
if (robot) robot->hp += 10;
> Точно так же. `nullptr` появился и в C23, раньше писали `NULL`.
=== csharp
var robot = crew.Find(r => r.Name == "Rusty");
if (robot is not null) robot.Hp += 10;
> Переменная класса и есть ссылка. Звёздочки живут только в `unsafe`.
=== java
var robot = find(crew, "Rusty");
if (robot != null) robot.hp += 10;
> Пустую ссылку поймает исключение.
=== kotlin
find(crew, "Rusty")?.let { it.hp += 10 }
> `?` в типе говорит, что может быть `null`.
=== swift
if let robot = find(crew, "Rusty") { robot.hp += 10 }
> Без проверки не соберётся.
=== rust
if let Some(robot) = find(&mut crew, "Rusty") { robot.hp += 10; }
> Пустых ссылок нет, вместо них `Option`.
=== go
if robot := find(crew, "Rusty"); robot != nil { robot.HP += 10 }
> Указатели есть, а ходить по памяти ими нельзя.
=== python
robot = find(crew, "Rusty")
if robot: robot.hp += 10
> Имя это всегда ссылка на объект.
=== javascript typescript
const robot = crew.find(r => r.name === 'Rusty');
if (robot) robot.hp += 10;
> Не нашлось, значит, `undefined`.
=== php
$robot = find($crew, 'Rusty');
if ($robot) $robot->hp += 10;
> Стрелка такая же, а указателей нет.
```

```work
Самая дорогая ошибка
Создатель пустой ссылки Тони Хоар назвал её «ошибкой на миллиард долларов». В проектах договариваются: функция, которой нужен объект, берёт ссылку. Указатель в параметрах сразу значит «может быть пусто», и первой строкой стоит проверка.
```

## Что запомнить

- `&x` это адрес, `*p` это вещь по адресу.
- `nullptr` значит «никуда»: проверяй перед `->`.
- Вещь есть всегда, бери ссылку; может не быть, указатель.
