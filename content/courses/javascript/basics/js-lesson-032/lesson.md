# Итераторы и генераторы

Список из миллиона чисел занимает память целиком, даже если нужны первые три. Генератор считает следующее значение, только когда попросят.

## Архив Горизонта

Иона выдаёт карточки из длинного ящика. «Не надо выносить весь ящик. Скажи „ещё“, и я достану следующую».

## Функция, которая умеет ждать

```javascript run
function* tickets(start) {
    let number = start;
    while (true) {
        yield number;
        number++;
    }
}

const queue = tickets(100);
console.log(queue.next());
console.log(queue.next().value);
```

```text output
{ value: 100, done: false }
101
```

Звёздочка делает функцию генератором. `yield` отдаёт значение и ставит функцию на паузу. `next()` будит её до следующего `yield`. Бесконечный цикл здесь не страшен: он идёт ровно по одному шагу.

```predict js-q-321
Что появится?
---
function* steps() {
    console.log("начало");
    yield 1;
    console.log("середина");
    yield 2;
}
const walk = steps();
console.log("создан");
walk.next();
walk.next();
= создан
= начало
= середина
> Вызов `steps()` ничего не выполняет. Код внутри идёт только на `next()`.
```

## Обход и остановка

Генератор можно перебрать через `for...of` или разложить тремя точками:

```javascript run
function* evens(limit) {
    for (let n = 2; n <= limit; n += 2) yield n;
}

console.log([...evens(8)]);
for (const n of evens(100)) {
    if (n > 6) break;
    console.log(n);
}
```

```text output
[ 2, 4, 6, 8 ]
2
4
6
```

Из ста чисел посчитались четыре: на `break` генератор остановился.

```bug
Программа зависнет. На какой строке?
---
function* forever() {
    while (true) yield 1;
}
const first = forever().next().value;
const all = [...forever()]; <-
> Три точки просят все значения, а их бесконечно много.
```

## Своя коллекция

Чтобы объект работал в `for...of`, ему нужен метод с именем `Symbol.iterator`:

```javascript run
const shift = {
    people: ["Мира", "Кай"],
    *[Symbol.iterator]() {
        for (const name of this.people) yield `Дежурит ${name}`;
    },
};

for (const line of shift) console.log(line);
```

```text output
Дежурит Мира
Дежурит Кай
```

```quiz js-q-322
Когда генератор не нужен?
- [x] Когда список короткий и нужен целиком
- [ ] Когда данные приходят частями
- [ ] Когда не известно, сколько значений понадобится
> Массив проще, его можно обойти дважды и спросить длину. Генератор проходят один раз.
```

```work
Страница за страницей
Сервер отдаёт заказы по сто штук. Генератор запрашивает следующую страницу, только когда предыдущая кончилась, а код снаружи видит один сплошной список. Для запросов берут асинхронный вариант: `async function*` и `for await`. С ним познакомишься через пару уроков.
--- javascript
for await (const order of allOrders()) {
    if (order.id === wanted) break;
}
```

```compare javascript
function* evens(limit) {
    for (let n = 2; n <= limit; n += 2) yield n;
}
=== typescript
function* evens(limit: number): Generator<number> {
    for (let n = 2; n <= limit; n += 2) yield n;
}
> Запись та же, только тип значений не указан.
=== python
def evens(limit):
    for n in range(2, limit + 1, 2):
        yield n
> `yield` тот же, но функцию помечают звёздочкой, а в конце приходит `done: true`, а не исключение.
=== java
IntStream evens(int limit) {
    return IntStream.rangeClosed(1, limit / 2).map(n -> n * 2);
}
> `yield` в этом смысле в Java нет: там пишут поток или свой `Iterator`, а здесь хватает звёздочки.
=== csharp
IEnumerable<int> Evens(int limit) {
    for (int n = 2; n <= limit; n += 2) yield return n;
}
> `yield return` пишут коротко: `yield`. Но пройти второй раз нельзя, нужен новый вызов.
=== cpp
std::generator<int> evens(int limit) {
    for (int n = 2; n <= limit; n += 2) co_yield n;
}
> `co_yield` это `yield`, а функцию помечают звёздочкой.
=== c
int next_even(int *state) { return *state += 2; }
> Состояние хранить самому не нужно: функция помнит, где остановилась.
=== php
function evens($limit) {
    for ($n = 2; $n <= $limit; $n += 2) yield $n;
}
> Почти то же, только функцию помечают звёздочкой.
=== go
func evens(limit int) iter.Seq[int] {
	return func(yield func(int) bool) {
		for n := 2; n <= limit && yield(n); n += 2 {}
	}
}
> `yield` здесь слово языка, а не функция, и проверять ответ после него не нужно.
=== kotlin
fun evens(limit: Int) = sequence {
    for (n in 2..limit step 2) yield(n)
}
> Вместо блока `sequence` ставят звёздочку у функции, а `yield` пишут без скобок.
=== swift
let evens = stride(from: 2, through: limit, by: 2)
> Готовых последовательностей меньше, зато свою пишут прямо функцией, без отдельного типа.
=== rust
let evens = (2..=limit).step_by(2);
> Считается так же лениво, но свою последовательность пишут функцией, без трейта `Iterator`.
```

## Что запомнить

- `function*` и `yield` отдают значения по одному.
- Код генератора идёт только на `next()` или в обходе.
- Генератор проходят один раз.
