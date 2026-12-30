# Класс, который себя бережёт

У структуры всё наружу: любой поставит здоровье минус триста. **Класс** прячет данные и отвечает за то, чтобы внутри всегда был порядок.

## Архив Горизонта

Лада сделала роботу кнопку «здоровье». Кай выкрутил её на миллион. Робот стал таким здоровым, что ушёл из мастерской и открыл спортзал. Мы туда теперь ходим.

## private и public

```cpp run
#include <algorithm>
#include <iostream>

class Robot {
public:
    explicit Robot(int hp) : hp_(std::clamp(hp, 0, 100)) {}

    void hit(int damage) { hp_ = std::max(0, hp_ - damage); }
    int hp() const { return hp_; }
    bool isAlive() const { return hp_ > 0; }

private:
    int hp_;
};

int main() {
    Robot byte(1'000'000);
    byte.hit(30);
    std::cout << byte.hp() << '\n';
    byte.hit(500);
    std::cout << byte.hp() << ' ' << byte.isAlive() << '\n';
}
```

```text output
70
0 0
```

- **`public`** видно всем, **`private`** только самому классу.
- **Конструктор** зовётся как класс и готовит объект. Список после `:` заполняет поля.
- Правило «здоровье от 0 до 100» называется **инвариант**. Нарушить его снаружи нечем.

```cpp run broken
#include <iostream>

class Robot {
public:
    int hp() const { return hp_; }

private:
    int hp_ = 100;
};

int main() {
    Robot byte;
    byte.hp_ = -300;
    std::cout << byte.hp() << '\n';
}
```

```quiz cpp-q-181
Чем `class` отличается от `struct`?
- [ ] `struct` не умеет функции
- [x] Только тем, что по умолчанию: в `struct` всё открыто, в `class` закрыто
- [ ] `class` лежит в куче
> Поэтому договорились: `struct` для простых наборов полей, `class` там, где есть что беречь.
```

## const после скобок

`int hp() const` обещает: функция не меняет объект. Через `const Robot&` можно вызвать **только** такие.

```bug cpp-q-182
Какая строка мешает печатать робота по `const Robot&`?
---
class Robot {
public:
    int hp() { return hp_; } <-
    void hit(int damage);
private:
    int hp_ = 100;
};
> Не хватает `const` после скобок. Функция ничего не меняет, но не сказала об этом, и компилятор её не пускает.
```

## Как строится объект

```cpp run
#include <iostream>
#include <string>

class Door {
public:
    Door(std::string name, int floor) : name_(std::move(name)), floor_(floor) {}
    explicit Door(int floor) : Door("дверь", floor) {}

    void show() const { std::cout << name_ << ", этаж " << floor_ << '\n'; }

private:
    std::string name_;
    int floor_;
};

int main() {
    Door kitchen("кухня", 2);
    Door plain(5);
    kitchen.show();
    plain.show();
}
```

```text output
кухня, этаж 2
дверь, этаж 5
```

- Второй конструктор зовёт первый: проверки живут в одном месте.
- **`explicit`** запрещает случайные превращения. Без него функция, которая ждёт `Door`, молча приняла бы число `5`.
- Есть свой конструктор, значит, пустого `Door door;` больше нет.

```predict cpp-q-183
Поля заполняются по порядку объявления
---
#include <iostream>

int say(const char* name) {
    std::cout << name << ' ';
    return 1;
}

class Robot {
public:
    Robot() : head_(say("голова")), legs_(say("ноги")) { std::cout << "готов\n"; }

private:
    int head_;
    int legs_;
};

int main() {
    Robot byte;
}
= голова ноги готов
> Сначала поля, потом тело конструктора. Порядок задают объявления в классе, а не список после `:`. Если они расходятся, компилятор предупредит.
```

```compare cpp
class Robot {
public:
    explicit Robot(int hp) : hp_(hp) {}
    int hp() const { return hp_; }
private:
    int hp_;
};
=== c
struct robot;
int robot_hp(const struct robot *r);
> Классов нет. Прячут, объявив структуру без полей.
=== csharp
class Robot(int hp) {
    public int Hp { get; private set; } = hp;
}
> Свойство вместо пары функций.
=== java
class Robot {
    private int hp;
    Robot(int hp) { this.hp = hp; }
    int hp() { return hp; }
}
> Доступ пишут у каждого поля.
=== kotlin
class Robot(hp: Int) {
    var hp = hp
        private set
}
> Класс закрыт для наследования, пока не напишешь `open`.
=== python
class Robot:
    def __init__(self, hp): self._hp = hp
> Подчёркивание это просьба, а не запрет.
=== javascript typescript
class Robot {
    #hp;
    constructor(hp) { this.#hp = hp; }
    get hp() { return this.#hp; }
}
> `#` прячет по-настоящему.
=== swift
struct Robot {
    private(set) var hp: Int
}
> Читать можно всем, менять только внутри.
=== rust
pub struct Robot { hp: i32 }
impl Robot { pub fn hp(&self) -> i32 { self.hp } }
> Поле закрыто для других модулей.
=== go
type Robot struct{ hp int }
func (r Robot) HP() int { return r.hp }
> С маленькой буквы, значит, видно только в пакете.
=== php
final class Robot {
    public function __construct(private(set) int $hp) {}
}
> Начиная с PHP 8.4.
```

```work
Не всё подряд
Пара `getHp` и `setHp` на каждое поле не защищает ничего: это тот же `public`, только длиннее. Класс показывает **действия**: `hit`, `repair`, `open`. А если беречь нечего, честнее оставить `struct`.
```

## Что запомнить

- `private` прячет поля, наружу смотрят действия.
- Инвариант это правило, которое верно всегда.
- Функция не меняет объект, пиши `const`.
