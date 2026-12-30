# Проект: арена роботов

Последний урок, новых слов почти нет. Собираем всё вместе: маленькую арену, где роботы ходят, стреляют и выбывают. Без движка и без картинки: сначала правила, картинка потом.

## Архив Горизонта

Рен и Кай построили арену для роботов. Правила: победит последний. Роботы встали, подумали и пошли пить масло. Победил чайник, он один остался. Чемпион кипит до сих пор.

## План

```diagram
Loop <actor> | копилка времени | шаг 100 мс
World <class> | сущности и пулы | правила
Tests <step> | проверяют правила | без картинки

Bullets <data> | пул с поколениями | 64 места
---
Loop -> World: step()
Tests -> World: step()
World -> Bullets: spawn и kill
---
1. Loop > World: Цикл копит время и зовёт шаг мира
2. World > Bullets: Мир берёт пули из пула, а не через new
3. Tests > World: Тесты зовут тот же шаг напрямую и не ждут времени
> Мир не знает ни о времени, ни об экране. Поэтому его легко проверить и можно запустить на сервере.
```

## Мир и один шаг

```cpp run
#include <iostream>
#include <string>
#include <vector>

struct Robot {
    std::string name;
    int x;
    int direction;
    int health = 3;
};
struct Bullet {
    int x;
    int direction;
    bool isActive = true;
};

class World {
public:
    void add(Robot robot) { robots.push_back(std::move(robot)); }

    void step() {
        shoot();
        moveBullets();
        clean();
    }
    std::size_t alive() const { return robots.size(); }
    std::vector<Robot> robots;
    std::vector<Bullet> bullets;

private:
    void shoot() {
        for (const Robot& robot : robots) bullets.push_back({robot.x + robot.direction, robot.direction});
    }
    void moveBullets() {
        for (Bullet& bullet : bullets) {
            bullet.x += bullet.direction * 2;
            for (Robot& robot : robots) {
                if (!bullet.isActive || robot.x != bullet.x) continue;
                --robot.health;
                bullet.isActive = false;
            }
            if (bullet.x < 0 || bullet.x > 20) bullet.isActive = false;
        }
    }
    void clean() {
        std::erase_if(bullets, [](const Bullet& bullet) { return !bullet.isActive; });
        std::erase_if(robots, [](const Robot& robot) { return robot.health <= 0; });
    }
};

int main() {
    World world;
    world.add({"Байт", 2, 1});
    world.add({"Чайник", 9, -1, 5});
    int steps = 0;
    while (world.alive() > 1 && steps < 50) {
        world.step();
        ++steps;
    }
    std::cout << "шагов " << steps << ", остался " << world.robots.front().name << ", пуль " << world.bullets.size() << '\n';
}
```

```text output
шагов 5, остался Чайник, пуль 4
```

Шаг из трёх частей, и порядок важен: выстрелили, подвинули, убрали. Удаляют в самом конце: пока идёт обход, никого не выкидывают.

```bug ca-q-251
Программа иногда падает посреди боя. Какая строка опасна?
---
for (Robot& robot : robots) {
    if (robot.health <= 0) {
        robots.erase(robots.begin()); <-
    }
}
> Удаление во время обхода сдвигает элементы, а цикл об этом не знает. Пометил, закончил обход, потом `std::erase_if`.
```

```order ca-q-252
В каком порядке строить такой проект
1. Правила мира в библиотеке, без времени и экрана
2. Тесты на правила
3. Цикл с постоянным шагом
4. Картинка или движок
5. Профилировщик и ускорение того, что он показал
> Картинка в начале радует, но мешает проверить правила. Ускорение в начале мешает всему.
```

```quiz ca-q-253
Хотим, чтобы один и тот же бой всегда шёл одинаково: для повтора и сети. Что мешает?
- [ ] Постоянный шаг
- [x] `random_device` и настоящее время внутри мира
- [ ] Пул пуль
> Случайность берут от **зерна**, которое сохраняют вместе с повтором, а время приходит номером шага. Тогда те же входы дают тот же бой.
```

## Что дальше

- **Видно на экране**: SFML, raylib или SDL3. Мир не меняется, добавляется рисование.
- **В движке**: курс по Unreal, там твой C++ сразу в деле.
- **Глубже**: корутины, `std::execution`, SIMD, свои аллокаторы.

```compare cpp
while (world.alive() > 1) world.step();
=== c
while (world_alive(&world) > 1) world_step(&world);
> Мир передают первым аргументом.
=== csharp
while (world.Alive > 1) world.Step();
> Логику без Unity держат в отдельной сборке.
=== java
while (world.alive() > 1) world.step();
> Слово в слово.
=== kotlin
while (world.alive > 1) world.step()
> Без точки с запятой.
=== swift
while world.alive > 1 { world.step() }
> Мир удобно сделать структурой: снимок это копия.
=== rust
while world.alive() > 1 { world.step(); }
> Удаление во время обхода не соберётся.
=== go
for world.Alive() > 1 { world.Step() }
> `while` в Go нет.
=== python
while world.alive > 1: world.step()
> Удобно для пробы правил.
=== javascript typescript
while (world.alive > 1) world.step();
> Тот же мир пойдёт и в браузере, и на сервере.
=== php
while ($world->alive() > 1) $world->step();
> Так считают бои в пошаговых браузерных играх.
```

```work
Что показать на собеседовании
Репозиторий с такой ареной говорит больше списка курсов: цели CMake, тесты, пресет с санитайзерами, сборка на каждый коммит и короткий README с картинкой. Спросят про одно решение: почему пул, почему постоянный шаг. Ответ «замерил, и вот числа» закрывает вопрос.
```

## Что запомнить

- Правила отдельно от времени и картинки.
- Удаляют после обхода, а не внутри.
- Сначала работает и проверено, потом быстро.
