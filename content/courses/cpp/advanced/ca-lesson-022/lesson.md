# Компоненты и ECS

Есть класс «Робот», от него «Летающий робот», от него «Стреляющий». А куда поставить того, кто стреляет, но не летает? Вместо дерева берут **части** и складывают из них что угодно.

## Архив Горизонта

Мира чертила родословную предметов. Лодка от транспорта, утка от птицы. Надувная утка сломала всё: транспорт, птица, резина. Чертёж порвали. Утка плавает и ни от кого не происходит.

## Сборка из частей

```cpp run
#include <iostream>
#include <optional>
#include <string>
#include <vector>

struct Engine { int speed; };
struct Weapon { int damage; };

struct Thing {
    std::string name;
    std::optional<Engine> engine;
    std::optional<Weapon> weapon;
};

int main() {
    std::vector<Thing> things{
        {"лодка", Engine{5}, {}},
        {"башня", {}, Weapon{30}},
        {"дрон", Engine{12}, Weapon{4}},
    };
    for (const Thing& thing : things) {
        if (thing.engine) std::cout << thing.name << " едет " << thing.engine->speed << '\n';
        if (thing.weapon) std::cout << thing.name << " бьёт " << thing.weapon->damage << '\n';
    }
}
```

```text output
лодка едет 5
башня бьёт 30
дрон едет 12
дрон бьёт 4
```

Новый предмет это новый набор частей, а не новый класс. Так живут `GameObject` в Unity и `AActor` с компонентами в Unreal.

```quiz ca-q-221
Нужна башня, которая умеет ездить. Что поменять?
- [ ] Написать класс `MovingTower`
- [x] Дать башне `Engine`
- [ ] Сделать `Engine` предком `Weapon`
> Код движения уже есть и не знает, что едет башня.
```

## ECS: части отдельно от предметов

В больших играх идут дальше. **Сущность** это просто номер. **Компонент** это данные. **Система** это функция, которая проходит по всем, у кого есть нужное.

```diagram
Сущность 7 <data> | просто номер | у неё есть части
moveSystem <actor> | функция | каждый шаг

Места <class> | массив | x, y
Скорости <class> | массив | dx, dy
---
Сущность 7 -> Места: есть место
Сущность 7 -> Скорости: есть скорость
moveSystem -> Скорости: читает
moveSystem -> Места: меняет
---
1. Сущность 7 > Места: В массиве мест лежит её запись
2. Сущность 7 > Скорости: В массиве скоростей тоже
3. moveSystem > Скорости: Система берёт всех, у кого есть скорость
4. moveSystem > Места: И двигает их места
> Кто эта сущность, робот или чайка, система не знает. Ей хватает двух массивов.
```

```cpp run
#include <iostream>
#include <unordered_map>

using Entity = int;
struct Position { int x; };
struct Velocity { int dx; };

struct World {
    Entity create() { return next++; }
    std::unordered_map<Entity, Position> positions;
    std::unordered_map<Entity, Velocity> velocities;
    Entity next = 1;
};

void moveSystem(World& world) {
    for (auto& [entity, velocity] : world.velocities)
        if (auto place = world.positions.find(entity); place != world.positions.end()) place->second.x += velocity.dx;
}

int main() {
    World world;
    Entity robot = world.create();
    Entity rock = world.create();
    world.positions[robot] = {0};
    world.velocities[robot] = {3};
    world.positions[rock] = {50};
    for (int step = 0; step < 4; ++step) moveSystem(world);
    std::cout << world.positions[robot].x << ' ' << world.positions[rock].x << '\n';
}
```

```text output
12 50
```

Камень не движется не потому, что мы проверили «ты камень?». У него просто нет скорости.

## Плотное хранение

`unordered_map` разбросан по памяти, а мы помним про кэш. Настоящие ECS держат компоненты подряд, в **sparse set**: один массив говорит, где лежит запись, второй хранит сами записи вплотную.

```walk
void remove(Entity entity) {
    int place = sparse[entity];
    int last = dense.size() - 1;
    dense[place] = dense[last];
    owners[place] = owners[last];
    sparse[owners[place]] = place;
    dense.pop_back();
    owners.pop_back();
    sparse[entity] = -1;
}
---
Где лежит запись этой сущности.
> 2
Последняя запись переезжает на её место, дыр не остаётся.
> 3-5
Переехавшей сущности говорим её новое место.
> 6
Хвост убрали, номер помечен пустым.
> 7-9
```

```pairs ca-q-222
Соедини слово и роль
Entity = номер, больше ничего
Component = данные без поведения
System = поведение без данных
Sparse set = плотный массив и таблица, кто где лежит
> Данные отдельно, поведение отдельно. Ровно наоборот, чем в обычных классах.
```

```compare cpp
struct Velocity { float dx, dy; };
for (auto [entity, place, speed] : world.view<Position, Velocity>()) { }
=== c
for (int i = 0; i < count; i++) x[i] += dx[i];
> Библиотека Flecs.
=== csharp
foreach (var (place, speed) in SystemAPI.Query<RefRW<Position>, RefRO<Velocity>>()) { }
> Unity Entities.
=== rust
fn go(mut all: Query<(&mut Position, &Velocity)>) { }
> Bevy выбирает компоненты по типам аргументов.
=== java kotlin
class MoveSystem extends IteratingSystem { }
> Ashley для libGDX.
=== swift
struct MoveSystem: System { }
> RealityKit.
=== go
query.Each(func(id ecs.Entity) { })
> Библиотеки Arche и Donburi.
=== python
for entity, (place, speed) in world.get_components(Position, Velocity): ...
> esper.
=== javascript typescript
for (const id of query(world, [Position, Velocity])) { }
> bitECS.
=== php
$robot->components[Engine::class] = new Engine(5);
> Хватает обычного словаря частей.
```

```work
ECS нужен не всем
Для сотни предметов хватит обычных компонентов, как в Unity и Unreal. ECS берут, когда сущностей тысячи: толпы, пули, частицы. В C++ готовая библиотека это **EnTT**, на ней написан Minecraft для Windows. Смешивать можно: герой обычный объект, а стая чаек в ECS.
```

## Что запомнить

- Предмет это набор частей, а не лист дерева.
- Сущность номер, компонент данные, система действие.
- Нет компонента, значит, система пройдёт мимо.
