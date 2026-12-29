# Классы с типами

Классы пришли из JavaScript. TypeScript добавил к ним типы полей, доступ и обещания.

## Архив Горизонта

Рен закрыл механизм кожухом и вывел наружу две кнопки. До этого посетители «просто смотрели», и шестерёнок становилось меньше.

## Поля и доступ

```typescript run
class Pump {
    private pressure = 0;

    constructor(
        readonly name: string,
        private readonly limit = 5,
    ) {}

    add(amount: number): this {
        this.pressure = Math.min(this.limit, this.pressure + amount);
        return this;
    }

    get report(): string {
        return `${this.name}: ${this.pressure} из ${this.limit}`;
    }
}

console.log(new Pump('Главный').add(3).add(9).report);
```

```text output
Главный: 5 из 5
```

Слово перед параметром конструктора (`readonly`, `private`) сразу создаёт поле и записывает в него значение.

- **`private`** не пускает снаружи. Но это обещание компилятора, в готовом JavaScript поле видно.
- **`#pressure`** настоящий замок самого JavaScript.
- **`protected`** пускает ещё и наследников.

```quiz ts-q-081
Нужно, чтобы поле не прочитал никакой чужой код, даже на обычном JavaScript. Что взять?
- [x] `#token`
- [ ] `private token`
- [ ] `readonly token`
> `private` исчезает вместе с остальными типами, а `#` остаётся.
```

## Обещание

```typescript run
interface Lamp {
    turnOn(): void;
    readonly on: boolean;
}

class Beacon implements Lamp {
    on = false;
    turnOn() {
        this.on = true;
        console.log('маяк горит');
    }
}

function wake(lamps: Lamp[]) {
    lamps.filter(lamp => !lamp.on).forEach(lamp => lamp.turnOn());
}

wake([new Beacon(), {on: false, turnOn: () => console.log('просто лампочка')}]);
```

```text output
маяк горит
просто лампочка
```

**`implements`** проверяет, что класс выполнил обещание. Но слово необязательно: `wake` приняла и простой объект, ведь важна форма.

## Заготовка для наследников

```typescript run
abstract class Robot {
    constructor(protected readonly name: string) {}
    abstract work(): string;
    report() {
        console.log(`${this.name}: ${this.work()}`);
    }
}

class Cleaner extends Robot {
    override work() {
        return 'мою окна';
    }
}

new Cleaner('Дельта').report();
```

```text output
Дельта: мою окна
```

**`abstract`** нельзя создать, только продолжить. **`override`** подтверждает, что метод заменяет родительский: если тот переименуют, компилятор скажет.

```bug
Какую строку не пропустит компилятор?
---
class Card {
    readonly id: number; <-
    title = 'без имени';
    constructor(title?: string) { this.title = title ?? this.title; }
}
> Полю `id` обещали число, но нигде его не дали. Значение нужно при объявлении или в конструкторе.
```

```compare typescript
class Pump { constructor(readonly name: string, private limit = 5) {} }
=== csharp
class Pump(string name, int limit = 5) { public string Name { get; } = name; }
> Похожая короткая запись. Но `private` там настоящий, и подходит только класс, который назвал интерфейс.
=== java
class Pump { private final String name; Pump(String name) { this.name = name; } }
> Поля и присваивания пишут отдельно, если это не `record`.
=== python
class Pump: def __init__(self, name: str, limit: int = 5): self.name = name
> Скрытое поле только обозначают подчёркиванием.
=== javascript
class Pump { #limit; constructor(name, limit = 5) { this.name = name; this.#limit = limit; } }
> Есть только `#`. Остальные слова добавил TypeScript.
=== cpp
class Pump { public: explicit Pump(std::string name); private: int limit = 5; };
> Доступ указывают группами, и он настоящий.
=== c
struct pump { const char *name; int limit; };
> Классов нет, есть структура и функции рядом.
=== go
type Pump struct { Name string; limit int }
> Доступ решает первая буква имени.
=== kotlin
class Pump(val name: String, private val limit: Int = 5)
> Почти слово в слово.
=== swift
struct Pump { let name: String; private var limit = 5 }
> Чаще берут структуры, а не классы.
=== rust
struct Pump { pub name: String, limit: u32 }
> Методы пишут отдельно, наследования нет.
=== php
class Pump { public function __construct(public readonly string $name, private int $limit = 5) {} }
> Поля в параметрах конструктора работают так же.
```

```work
Класс не единственный выход
В коде на TypeScript часто хватает функций и типов: `interface` для данных, модуль для логики. Классы берут, когда есть состояние с правилами, или когда их ждёт фреймворк: Angular, NestJS, TypeORM. А запись `private name` в конструкторе не понимает запуск без сборки, поэтому в некоторых проектах её запрещают настройкой `erasableSyntaxOnly`.
```

## Что запомнить

- `private` это обещание компилятора, `#` настоящий замок.
- `implements` проверяет класс, но подходит и любой объект нужной формы.
- `abstract` описывает общее, `override` защищает замену.
