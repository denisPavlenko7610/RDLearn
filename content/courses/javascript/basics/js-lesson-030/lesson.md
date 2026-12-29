# Наследование и сборка из частей

Обычный билет и студенческий отличаются только ценой. Переписывать весь класс ради одной строки не хочется.

## Архив Горизонта

Дельта сравнивает свои схемы со схемами прошлой модели. «Девяносто процентов совпадает. Отличия: руки, память и чувство юмора. Последнее не документировано».

## extends и super

```javascript run
class Ticket {
    constructor(to, price) {
        this.to = to;
        this.price = price;
    }

    cost() {
        return this.price;
    }

    describe() {
        return `${this.to}: ${this.cost()} ₽`;
    }
}

class StudentTicket extends Ticket {
    cost() {
        return super.cost() / 2;
    }
}

const tickets = [new Ticket("Порт", 80), new StudentTicket("Парк", 80)];
for (const ticket of tickets) console.log(ticket.describe());
console.log(tickets[1] instanceof Ticket);
```

```text output
Порт: 80 ₽
Парк: 40 ₽
true
```

`extends` берёт всё от основы. Метод с тем же именем заменяет старый, а `super.cost()` зовёт прежний. Смотри: `describe` написан один раз, но для студента сам вызвал новый `cost`.

```diagram
Ticket <class> | основа
  to, price
  cost()
  describe()

StudentTicket <class> | дополнение
  cost()
---
StudentTicket => Ticket
---
1. StudentTicket > Ticket: У студенческого билета нет своего `describe`, берётся общий.
2. Ticket > StudentTicket: Внутри `describe` вызывает `this.cost()`, а `this` это студенческий билет.
3. StudentTicket > Ticket: Его `cost` спрашивает обычную цену через `super` и делит пополам.
> Общее написано один раз, отличие в одном месте.
```

Если у наследника свой конструктор, первым делом он вызывает `super(...)`:

```javascript run crash
class Ticket {
    constructor(to) { this.to = to; }
}
class GroupTicket extends Ticket {
    constructor(to, people) {
        this.people = people;
        super(to);
    }
}
new GroupTicket("Порт", 4);
```

Пока основа не создана, `this` ещё нет.

```predict js-q-301
Что появится?
---
class Robot {
    hello() {
        return "Готов";
    }
}
class Delta extends Robot {
    hello() {
        return super.hello() + ", капитан";
    }
}
console.log(new Delta().hello());
= Готов, капитан
> Сначала ответ основы, потом добавка.
```

## Из частей

Наследование отвечает на вопрос «это разновидность?». Если ответ «нет, это умеет», лучше положить нужное внутрь:

```javascript run
class Battery {
    charge = 100;
    use(percent) { this.charge -= percent; }
}

class Drone {
    battery = new Battery();
    fly() {
        this.battery.use(30);
        return `Заряд ${this.battery.charge}%`;
    }
}

console.log(new Drone().fly());
```

```text output
Заряд 70%
```

Дрон не разновидность батареи, он ею пользуется. И батарею можно заменить, не трогая дрон.

```pairs
Наследование или часть внутри?
Студенческий билет и билет = разновидность, extends
Дрон и батарея = часть внутри
Круглая кнопка и кнопка = extends, если меняется только вид
Заказ и список товаров = список лежит в заказе
> Спроси «можно ли сказать „это такой же …, только …“».
```

```quiz js-q-302
Цепочка из пяти наследников. Чем она плоха?
- [x] Чтобы понять один метод, приходится читать пять классов
- [ ] JavaScript разрешает только три уровня
- [ ] Она не запустится
> Ограничения нет, а читать трудно. Обычно хватает одного уровня.
```

```work
Свои ошибки это самое частое наследование
В обычном проекте `extends` чаще всего встречается у ошибок: `class NotFoundError extends Error`. Тогда по `instanceof` понятно, что случилось, и показать «такой страницы нет» вместо общего «что-то сломалось». Остальное обычно собирают из функций и частей.
--- javascript
class NotFoundError extends Error {
    name = "NotFoundError";
}
```

```compare javascript
class StudentTicket extends Ticket {
    cost() { return super.cost() / 2; }
}
=== typescript
class StudentTicket extends Ticket {
    override cost() { return super.cost() / 2; }
}
> Слова `override` нет, поэтому опечатка в имени метода пройдёт незаметно.
=== python
class StudentTicket(Ticket):
    def cost(self):
        return super().cost() / 2
> `super` без скобок, а основа только одна: нескольких сразу не бывает.
=== java
class StudentTicket extends Ticket {
    @Override int cost() { return super.cost() / 2; }
}
> Почти то же, но интерфейсов и проверки `@Override` нет.
=== csharp
class StudentTicket : Ticket {
    public override int Cost() => base.Cost() / 2;
}
> `base` называется `super`, а `virtual` и `override` не нужны: заменить можно любой метод.
=== cpp
class StudentTicket : public Ticket {
    int cost() const override { return Ticket::cost() / 2; }
};
> Все методы ведут себя как `virtual`, а основу зовут через `super`.
=== c
struct StudentTicket { struct Ticket base; };
> Основа не лежит внутри полем: `extends` подключает её методы сам.
=== php
class StudentTicket extends Ticket {
    public function cost(): int { return parent::cost() / 2; }
}
> `parent::` называется `super.`, остальное похоже.
=== go
type StudentTicket struct{ Ticket }
func (t StudentTicket) Cost() int { return t.Ticket.Cost() / 2 }
> Здесь основа, вызывая метод, попадёт в новую версию. У встраивания в Go так не бывает.
=== kotlin
class StudentTicket(to: String) : Ticket(to, 80) {
    override fun cost() = super.cost() / 2
}
> `open` и `override` не нужны: заменить можно любой метод.
=== swift
class StudentTicket: Ticket {
    override func cost() -> Int { super.cost() / 2 }
}
> Слова `override` нет, поэтому опечатка в имени пройдёт незаметно.
=== rust
impl Cost for StudentTicket {
    fn cost(&self) -> u32 { self.price / 2 }
}
> Наследование есть, трейтов нет: общий код берут у основы.
```

## Что запомнить

- `extends` берёт всё от основы, `super` зовёт её версию.
- В своём конструкторе сначала `super(...)`, потом `this`.
- «Это такой же, только…» — наследование. «Это умеет» — часть внутри.
