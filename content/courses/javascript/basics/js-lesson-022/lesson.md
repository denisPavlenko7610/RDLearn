# Поиск и итог: find, some, every, reduce

Есть ли в корзине товар? Все ли поля заполнены? Сколько всего заплатить? Ответ здесь не список, а одно значение.

## Архив Горизонта

Иона ищет карточку. «Мне нужна одна. Как только нашла, остальные ящики не открываю».

## Найти и проверить

```javascript run
const tickets = [
    { seat: 4, paid: true },
    { seat: 7, paid: false },
];

console.log(tickets.find(ticket => ticket.seat === 7).paid);
console.log(tickets.find(ticket => ticket.seat === 9));
console.log(tickets.some(ticket => !ticket.paid));
console.log(tickets.every(ticket => ticket.paid));
```

```text output
false
undefined
true
false
```

- `find` возвращает первый подходящий элемент или `undefined`.
- `some` отвечает, есть ли хоть один.
- `every` отвечает, подходят ли все.

Все трое останавливаются, как только ответ ясен.

```bug
Для места 9 программа падает. В какой строке забыли проверку?
---
const ticket = tickets.find(item => item.seat === 9);
const status = ticket.paid ? "оплачен" : "не оплачен"; <-
console.log(status);
> `find` ничего не нашёл и вернул `undefined`, а у него нет поля `paid`. Помогут `ticket?.paid` или проверка заранее.
```

## Свести к одному

```javascript run
const prices = [90, 60, 45];
const total = prices.reduce((sum, price) => sum + price, 0);
console.log(total);
```

```text output
195
```

`reduce` несёт с собой накопленное. На каждом шаге функция получает его и очередной элемент, а возвращает новое накопленное. Второй аргумент, `0`, это начало.

```predict js-q-221
Что появится?
---
const steps = [3, 1, 2];
const result = steps.reduce((sum, step) => {
    console.log(sum, step);
    return sum + step;
}, 10);
console.log(result);
= 10 3
= 13 1
= 14 2
= 16
> Начали с десяти. Каждая строка показывает, что накоплено и что прибавят сейчас.
```

```quiz js-q-222
Зачем писать начальный `0`, если сумма и так сложится?
- [x] На пустом массиве без него будет ошибка
- [ ] Без него сумма не посчитается никогда
- [ ] Чтобы ответ был числом с дробью
> Пустая корзина это обычный случай. С нулём ответ 0, без него `TypeError`.
```

```pairs
Какой метод ответит?
Есть ли просроченные счета = some
Все ли поля заполнены = every
Заказ с номером 15 = find
Сколько всего заплатили = reduce
> `filter` тоже нашёл бы заказ, но вернул бы массив из одного элемента.
```

```work
reduce берегут для сумм
Через `reduce` можно собрать что угодно, и иногда так и делают: десять строк, которые никто не читает. Сумму, максимум и подсчёт он выражает хорошо. Для остального обычный цикл понятнее. А группировку теперь делает отдельный `Object.groupBy`.
--- javascript
const byStatus = Object.groupBy(orders, order => order.status);
```

```compare javascript
const total = prices.reduce((sum, p) => sum + p, 0);
=== typescript
const total = prices.reduce((sum, p) => sum + p, 0);
> Запись та же.
=== python
total = sum(prices)
> Готовой суммы нет, её собирают через `reduce`. `any` и `all` называются `some` и `every`.
=== java
int total = prices.stream().reduce(0, Integer::sum);
> `anyMatch` это `some`, `allMatch` это `every`. Готового `sum()` нет.
=== csharp
int total = prices.Aggregate(0, (sum, p) => sum + p);
> `Aggregate` это `reduce`, `Any` это `some`, `All` это `every`, `FirstOrDefault` это `find`.
=== cpp
int total = std::accumulate(prices.begin(), prices.end(), 0);
> `accumulate` это `reduce`, `any_of` это `some`, `all_of` это `every`.
=== c
int total = 0;
for (int i = 0; i < n; i++) total += prices[i];
> Копилка переехала внутрь вызова, а начало стало вторым аргументом.
=== php
$total = array_reduce($prices, fn($sum, $p) => $sum + $p, 0);
> Метод вызывают у самого массива, порядок аргументов другой: сначала функция, потом начало.
=== go
total := 0
for _, p := range prices { total += p }
> Копилка переехала внутрь вызова, а начало стало вторым аргументом.
=== kotlin
val total = prices.fold(0) { sum, p -> sum + p }
> `fold` это `reduce` с начальным значением, `any` и `all` называются `some` и `every`.
=== swift
let total = prices.reduce(0) { $0 + $1 }
> Начальное значение стоит последним, а не первым.
=== rust
let total = prices.iter().fold(0, |sum, p| sum + p);
> `fold` это `reduce`, а начальное значение стоит последним.
```

## Что запомнить

- `find` отдаёт элемент или `undefined`: проверяй ответ.
- `some` — есть ли хоть один, `every` — все ли.
- `reduce` начинают с явного значения.
