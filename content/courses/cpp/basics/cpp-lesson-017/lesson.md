# Умные указатели

Забыть `delete` нельзя, если его делает кто-то другой. **Умный указатель** это маленькая вещь в стеке, которая держит адрес и на скобке сама возвращает память.

## Архив Горизонта

Вера прикрепила к каждому инструменту бейдж хозяина. Ушёл хозяин, инструмент сам едет на склад. Рен ушёл обедать. За ним выехали паяльник, стремянка и стул. Стул был с Каем.

## Один хозяин

```cpp run
#include <iostream>
#include <memory>

struct Lamp {
    int watts;
    Lamp(int w) : watts(w) {}
    ~Lamp() { std::cout << "погасили " << watts << '\n'; }
};

int main() {
    auto desk = std::make_unique<Lamp>(60);
    {
        auto shelf = std::make_unique<Lamp>(15);
        std::cout << "светят " << desk->watts + shelf->watts << '\n';
    }
    std::cout << "уходим\n";
}
```

```text output
светят 75
погасили 15
уходим
погасили 60
```

- **`std::make_unique<Lamp>(60)`** создаёт лампу в куче и сразу даёт ей хозяина.
- **`std::unique_ptr`** это хозяин. Ходят через него как через обычный указатель: `*` и `->`.
- Ни `new`, ни `delete` в программе нет.

## Хозяин не копируется

Два хозяина вернули бы память дважды. Поэтому копию компилятор запрещает.

```cpp run broken
#include <iostream>
#include <memory>

int main() {
    auto first = std::make_unique<int>(5);
    auto second = first;
    std::cout << *second << '\n';
}
```

Зато вещь можно **отдать**: `auto second = std::move(first);`. Адрес переедет, а у прежнего хозяина останется `nullptr`.

```predict cpp-q-171
Что осталось у первого?
---
#include <iostream>
#include <memory>
#include <utility>

int main() {
    auto first = std::make_unique<int>(5);
    auto second = std::move(first);
    std::cout << (first == nullptr) << ' ' << *second << '\n';
}
= 1 5
> `std::move` не копирует число и не трогает кучу. Переехал только адрес.
```

```order cpp-q-172
Отдать лампу другому
1. auto lamp = std::make_unique<Lamp>(60);
2. room.setLamp(std::move(lamp));
3. // lamp теперь пустой
4. } // лампу погасит room
> По `std::move` видно, где вещь сменила хозяина. После него переменной лучше не пользоваться.
```

## Смотреть может любой

Функции, которая просто смотрит, хозяином быть не надо. Ей дают ссылку или обычный указатель.

```cpp run
#include <iostream>
#include <memory>
#include <string>
#include <vector>

struct Robot {
    std::string name;
};

void greet(const Robot& robot) {
    std::cout << "привет, " << robot.name << '\n';
}

int main() {
    std::vector<std::unique_ptr<Robot>> crew;
    crew.push_back(std::make_unique<Robot>("Byte"));
    crew.push_back(std::make_unique<Robot>("Rusty"));

    for (const auto& robot : crew) greet(*robot);
    const Robot* first = crew.front().get();
    std::cout << first->name << '\n';
}
```

```text output
привет, Byte
привет, Rusty
Byte
```

**`get()`** даёт обычный адрес «посмотреть». Освобождать его нельзя.

## Несколько хозяев

Иногда вещь нужна нескольким, и неизвестно, кто закончит последним. Тогда берут **`std::shared_ptr`**: он считает хозяев и убирает вещь за последним.

```cpp run
#include <iostream>
#include <memory>

struct Map {
    ~Map() { std::cout << "карту убрали\n"; }
};

int main() {
    auto pilot = std::make_shared<Map>();
    {
        auto captain = pilot;
        std::cout << "хозяев " << pilot.use_count() << '\n';
    }
    std::cout << "хозяев " << pilot.use_count() << '\n';
}
```

```text output
хозяев 2
хозяев 1
карту убрали
```

Если два `shared_ptr` держат друг друга, счётчик не дойдёт до нуля: утечка по кругу. Одну из сторон делают **`std::weak_ptr`**: он смотрит, но не считается.

```quiz cpp-q-173
Какой указатель взять по умолчанию?
- [ ] `shared_ptr`: вдруг понадобится второй хозяин
- [x] `unique_ptr`
- [ ] Обычный, он быстрее
> `unique_ptr` ничего не стоит: это тот же адрес. Счётчик `shared_ptr` тратит время, а главное, непонятно, кто за вещь отвечает.
```

```compare cpp
auto lamp = std::make_unique<Lamp>(60);
auto map = std::make_shared<Map>();
=== c
struct lamp *lamp = make_lamp(60);
> Хозяина пишут в комментарии: «освободи сам».
=== rust
let lamp = Box::new(Lamp::new(60));
let map = Rc::new(Map::new());
> То же разделение: `Box` и `Rc`. Для потоков `Arc`.
=== swift
let lamp = Lamp(60)
weak var owner: Room?
> Каждый объект как `shared_ptr`. Против круга тоже `weak`.
=== csharp
using var file = File.OpenRead("map.txt");
> Память собирает среда, а `using` закрывает файл на скобке.
=== java
try (var file = Files.newInputStream(path)) { }
> Для файлов похоже, для памяти не нужно.
=== kotlin
file.use { it.read() }
> `use` закроет сам.
=== python
with open("map.txt") as file: ...
> Закроет в конце блока.
=== go
defer file.Close()
> Закрытие откладывают руками.
=== javascript typescript
using file = openFile('map.txt');
> Новое слово `using` закрывает ресурс на скобке.
=== php
$file = null;
> Объект удаляется, когда ссылок не осталось.
```

```work
Кто хозяин
На ревью C++ чаще всего спрашивают: «кто этим владеет?» По типам ответ должен быть виден сразу: `unique_ptr` в поле значит «это моё», ссылка в параметре «я только смотрю». В Unreal Engine у игровых объектов свой сборщик мусора и свои указатели, `TObjectPtr`, но вопрос тот же.
```

## Что запомнить

- `unique_ptr` один хозяин, память вернётся сама.
- Отдать можно только через `std::move`.
- `shared_ptr` бери, когда хозяев правда несколько.
