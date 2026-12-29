# Закрытые поля, get и static

Баланс кошелька меняют через `deposit` и `spend`. Но что мешает написать `wallet.balance = 1000000`? Пока ничего.

## Архив Горизонта

Кай меняет замок на щитовой. «Рычаги снаружи, провода внутри. Хочешь свет — вот рычаг. А провода трогать не надо».

## Решётка закрывает поле

```javascript run
class Wallet {
    #balance = 0;

    deposit(amount) {
        if (amount <= 0) throw new Error("Сумма должна быть больше нуля");
        this.#balance += amount;
    }

    get balance() {
        return this.#balance;
    }
}

const wallet = new Wallet();
wallet.deposit(300);
console.log(wallet.balance);
```

```text output
300
```

`#balance` видно только внутри класса. Обращение снаружи не запустится вовсе:

```javascript run broken
class Wallet {
    #balance = 0;
}
console.log(new Wallet().#balance);
```

`get balance()` вызывают без скобок, как поле. Прочитать можно, записать нельзя: парного `set` нет.

```predict js-q-291
Что появится?
---
class Box {
    #items = ["ключ"];
    get size() {
        return this.#items.length;
    }
}
const box = new Box();
console.log(box.size, box.items);
= 1 undefined
> `size` считается при каждом обращении. А поля `items` без решётки у коробки нет.
```

## Одно на всех

`static` принадлежит самому классу, а не экземпляру:

```javascript run
class Ticket {
    static #last = 0;

    constructor() {
        this.number = ++Ticket.#last;
    }

    static get issued() {
        return Ticket.#last;
    }
}

new Ticket();
const second = new Ticket();
console.log(second.number, Ticket.issued);
```

```text output
2 2
```

```fill js-q-292
Число выданных билетов общее для всех. Как к нему обратиться?
---
console.log([[Ticket|second|this]].issued);
> `static` спрашивают у класса. У экземпляра такого свойства нет.
```

```quiz js-q-293
Раньше закрытые поля помечали чертой: `_balance`. В чём отличие от `#balance`?
- [x] Черта только просит не трогать, решётка запрещает
- [ ] Никакой разницы
- [ ] Черта работает быстрее
> К `_balance` можно обратиться откуда угодно. Это договорённость, а не замок.
```

```work
Зачем прятать от своих же
Не от злодеев, а от случайности. Если баланс меняет двадцать мест, никто не знает, где он испортился. Если только два метода, искать недолго, и проверку добавляют в одном месте.

В TypeScript есть слово `private`, но после сборки от него ничего не остаётся. Решётка работает и в готовой программе.
```

```compare javascript
class Wallet {
    #balance = 0;
    get balance() { return this.#balance; }
}
=== typescript
class Wallet {
    private amount = 0;
    get balance() { return this.amount; }
}
> `private` исчезает после сборки, а решётка защищает и во время работы.
=== python
class Wallet:
    @property
    def balance(self):
        return self._balance
> `get` это `@property`. А решётка не просьба, как черта, а настоящий запрет.
=== java
private int balance;
public int getBalance() { return balance; }
> Слово `private` заменяет решётка, она часть имени. А `get` вызывают без скобок.
=== csharp
public int Balance { get; private set; }
> Короткой записи с `private set` нет: закрытое поле и `get` пишут отдельно.
=== cpp
private:
    int balance = 0;
> Раздела `private:` нет, решётку ставят у каждого имени.
=== c
struct Wallet;
int wallet_balance(const struct Wallet *wallet);
> Прятать структуру в отдельный файл не нужно, хватает решётки.
=== php
private int $balance = 0;
> Слово `private` заменяет решётка, и пишут её при каждом обращении.
=== go
type Wallet struct{ balance int }
> Закрытость задаёт решётка, а не маленькая буква, и граница это класс, а не пакет.
=== kotlin
var balance = 0
    private set
> Короткой записи с `private set` нет: закрытое поле и `get` пишут отдельно.
=== swift
private(set) var balance = 0
> Короткой записи нет: закрытое поле и `get` пишут отдельно.
=== rust
pub struct Wallet { balance: i64 }
> По умолчанию всё открыто, закрывают решёткой, и граница это класс, а не модуль.
```

## Что запомнить

- `#name` видно только внутри класса.
- `get` выглядит как поле, а работает как метод.
- `static` принадлежит классу, а не экземпляру.
