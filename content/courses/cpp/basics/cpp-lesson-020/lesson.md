# Копия и перемещение

Присвоить можно двумя способами: сделать такую же вещь или отдать свою. Первое это **копия**, второе **перемещение**. Для списка на миллион строк разница огромная.

## Архив Горизонта

Арсен переезжал по инструкции: «скопировать пианино на новое место, старое выбросить». Собрал второе пианино, вынес первое. Соседи хлопали. Рен спросил, почему нельзя было просто перенести. Арсен сел и долго молчал.

## Две вещи или одна

```cpp run
#include <iostream>
#include <string>
#include <utility>
#include <vector>

int main() {
    std::vector<std::string> truck{"пианино", "лампа", "самовар"};

    std::vector<std::string> copy = truck;
    std::cout << truck.size() << ' ' << copy.size() << '\n';

    std::vector<std::string> house = std::move(truck);
    std::cout << truck.size() << ' ' << house.size() << '\n';
}
```

```text output
3 3
0 3
```

При копии выделили новую память и перенесли каждую строку. При перемещении передали три числа: адрес, размер и вместимость. Старый список остался пустым.

```diagram
truck <data> | пусто после move | был хозяином
house <data> | адрес, размер 3 | новый хозяин

Куча <data> | пианино, лампа, самовар | никуда не двигались
---
truck -> Куча: до
house -> Куча: после
---
1. truck > Куча: Список держит адрес кучи
2. house > Куча: std::move передал адрес, сами строки остались на месте
> Перемещение миллиона строк стоит столько же, сколько перемещение трёх.
```

**`std::move`** сам ничего не двигает. Он только говорит: «эта вещь мне больше не нужна, забирай». Забирает конструктор на той стороне.

```quiz cpp-q-201
Что можно делать со списком после `std::move(list)`?
- [ ] Ничего, он удалён
- [x] Положить в него новое значение или дать исчезнуть
- [ ] Читать старые элементы
> Вещь жива, но что в ней лежит, обещано не всегда. Поэтому её либо заполняют заново, либо не трогают.
```

## Где перемещение само

```cpp run
#include <iostream>
#include <string>

struct Piano {
    std::string name = "пианино";
    Piano() = default;
    Piano(const Piano& other) : name(other.name) { std::cout << "копия\n"; }
    Piano(Piano&& other) noexcept : name(std::move(other.name)) { std::cout << "перенос\n"; }
};

Piano build() {
    Piano piano;
    return piano;
}

int main() {
    Piano mine = build();
    Piano second = mine;
    Piano third = std::move(second);
    std::cout << mine.name << ", " << third.name << ", [" << second.name << "]\n";
}
```

```text output
копия
перенос
пианино, пианино, []
```

- Из функции вещь вернулась вообще **без** переноса: компилятор сразу построил её на месте. `return std::move(piano)` писать не надо, это только мешает.
- `Piano&&` это ссылка на вещь, которую разрешили забрать. Такой конструктор перемещающий.
- **`noexcept`** обещает не бросать исключений. Без него `vector` при переезде побоится переносить и будет копировать.

```predict cpp-q-202
Сколько копий?
---
#include <iostream>
#include <string>
#include <vector>

struct Box {
    Box() = default;
    Box(const Box&) { std::cout << "копия "; }
    Box(Box&&) noexcept { std::cout << "перенос "; }
};

int main() {
    std::vector<Box> truck;
    truck.reserve(2);
    Box box;
    truck.push_back(box);
    truck.push_back(std::move(box));
    std::cout << truck.size() << '\n';
}
= копия перенос 2
> Просто `box` ещё нужен нам, поэтому копия. После `std::move` его разрешили забрать.
```

## Ничего не пиши

Если поля умеют копироваться и перемещаться, класс умеет тоже. Компилятор всё напишет сам: это и есть **правило нуля**.

```cpp run
#include <iostream>
#include <memory>
#include <string>
#include <utility>

struct House {
    std::string owner;
    std::unique_ptr<int> key;
};

int main() {
    House first{"Арсен", std::make_unique<int>(42)};
    House second = std::move(first);
    std::cout << second.owner << ' ' << *second.key << ' ' << (first.key == nullptr) << '\n';
}
```

```text output
Арсен 42 1
```

`House` можно перенести, но нельзя скопировать: внутри `unique_ptr`. Запрет получился сам собой.

```bug cpp-q-203
Где лишняя копия всего списка?
---
void Store::setBoxes(std::vector<Box> boxes) {
    boxes_ = boxes; <-
}
> Параметр и так уже свой: его можно забрать. `boxes_ = std::move(boxes);`, и список просто переедет в поле.
```

```compare cpp
auto copy = list;
auto moved = std::move(list);
=== c
memcpy(copy, list, size);
> Перемещение это скопировать указатель и обнулить старый. Руками.
=== rust
let copy = list.clone();
let moved = list;
> Всё наоборот: обычное присваивание перемещает, а копию просят явно. Старым именем пользоваться нельзя.
=== swift
var copy = list
> Копия ленивая: память общая, пока кто-нибудь не изменит.
=== csharp java kotlin
var same = list;
> Ни копии, ни переноса: второе имя для того же списка.
=== python
same = items
copy = items.copy()
> Без `copy()` получится второе имя.
=== javascript typescript
const same = list;
const copy = [...list];
> То же самое.
=== go
copied := slices.Clone(list)
> Присваивание среза делит память.
=== php
$copy = $list;
> Копия, но ленивая, до первого изменения.
```

```work
Не гадай, меряй
Лишние копии видны в профилировщике: в отчёте неожиданно много `operator new`. Частые виновники: `for (auto x : list)` без `&`, параметр без `const&` и `push_back` вещи, которая дальше не нужна. Одна пропущенная `&` в горячем цикле иногда стоит целого кадра.
```

## Что запомнить

- Копия делает вторую вещь, перемещение отдаёт свою.
- После `std::move` вещь не читают.
- Возвращай местную переменную просто: `return x;`.
