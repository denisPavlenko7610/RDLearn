# Классы

Один объект легко написать руками. А если нужно сто врагов, у каждого своё здоровье и одни и те же действия? Тогда описывают образец.

## Архив Горизонта

Аравинд расставляет фигурки на макете города. «Я не рисую каждого заново. Есть форма, а краска у всех своя».

## Образец и экземпляры

```javascript run
class Lamp {
    constructor(place, level = 1) {
        this.place = place;
        this.level = level;
    }

    brighter() {
        this.level++;
    }

    describe() {
        return `${this.place}: яркость ${this.level}`;
    }
}

const hall = new Lamp("Зал", 3);
const roof = new Lamp("Крыша");
roof.brighter();

console.log(hall.describe());
console.log(roof.describe());
```

```text output
Зал: яркость 3
Крыша: яркость 2
```

- `new Lamp(...)` создаёт пустой объект и запускает `constructor`.
- `this` внутри это тот экземпляр, у которого вызвали метод.
- Поля у каждого свои, методы общие.

```order
Расставь, что происходит при `new Lamp("Крыша")`.
1. Создаётся новый пустой объект
2. Запускается constructor с аргументом "Крыша"
3. this.place получает "Крыша"
4. this.level получает запасную единицу
5. Готовый объект попадает в переменную
> `return` в конструкторе не пишут: объект вернётся сам.
```

```bug
У лампы нет яркости. Какая строка её потеряла?
---
class Lamp {
    constructor(place, level) {
        this.place = place;
        level = level; <-
    }
}
console.log(new Lamp("Зал", 3).level);
> Параметр записали сам в себя. Данные экземпляра всегда через `this.level`.
```

## Когда класс не нужен

Если есть только данные, хватит обычного объекта. Если есть только расчёт, хватит функции. Класс полезен, когда данные и правила их изменения живут вместе и экземпляров много.

```predict js-q-281
Что появится?
---
class Counter {
    count = 0;
    add() {
        this.count++;
        return this;
    }
}
const first = new Counter();
const second = new Counter();
first.add().add();
console.log(first.count, second.count);
= 2 0
> Поле можно объявить прямо в классе. У каждого экземпляра оно своё, а `return this` позволил вызвать метод дважды подряд.
```

```quiz js-q-282
Что будет, если написать `Lamp("Зал")` без `new`?
- [x] Ошибка `TypeError`
- [ ] Создастся обычный объект
- [ ] Вернётся `undefined`
> Класс нельзя вызвать как функцию, и это хорошо: ошибка видна сразу.
```

```work
Классов в JavaScript меньше, чем кажется
В React компоненты давно пишут функциями, в Vue тоже. Классы остались там, где есть долгая жизнь и собственные правила: соединение с сервером, игровой объект, корзина с проверками. В Angular на классах держится почти всё: компоненты и службы.
- класс ради одного метода это просто функция с лишними скобками
```

```compare javascript
class Lamp {
    constructor(place) { this.place = place; }
    describe() { return this.place; }
}
=== typescript
class Lamp {
    constructor(private place: string) {}
    describe() { return this.place; }
}
> Поле из параметра само не появится, его записывают через `this`.
=== python
class Lamp:
    def __init__(self, place):
        self.place = place
> `__init__` это `constructor`, а `self` это `this`, и в параметры его не пишут. Перед созданием нужен `new`.
=== java
class Lamp {
    private final String place;
    Lamp(String place) { this.place = place; }
}
> Поля объявлять не обязательно, типов нет, а конструктор один и называется `constructor`.
=== csharp
class Lamp(string place) {
    public string Describe() => place;
}
> Конструктор один и называется `constructor`, а `this` писать обязательно.
=== cpp
class Lamp {
    std::string place;
public:
    explicit Lamp(std::string p) : place(std::move(p)) {}
};
> `this` пишут всегда и через точку. Объект создают через `new`, а удаляется он сам.
=== c
struct Lamp { const char *place; };
void describe(const struct Lamp *lamp) { puts(lamp->place); }
> Функция живёт внутри образца, а указатель на данные приходит сам и называется `this`.
=== php
class Lamp {
    public function __construct(private string $place) {}
}
> Очень похоже, только `$this->place` превращается в `this.place`.
=== go
type Lamp struct{ Place string }
func (l Lamp) Describe() string { return l.Place }
> Методы пишут внутри класса, а получатель всегда называется `this`.
=== kotlin
class Lamp(val place: String) {
    fun describe() = place
}
> Нужны `new`, слово `constructor` и `this` перед каждым полем.
=== swift
class Lamp {
    let place: String
    init(place: String) { self.place = place }
}
> `init` это `constructor`, `self` это `this`, и писать его нужно всегда.
=== rust
struct Lamp { place: String }
impl Lamp { fn describe(&self) -> &str { &self.place } }
> Данные и методы описывают в одном месте, а `&self` заменяет `this`.
```

## Что запомнить

- `constructor` заполняет поля через `this`.
- У каждого экземпляра свои данные, методы общие.
- Без `new` класс не вызвать.
