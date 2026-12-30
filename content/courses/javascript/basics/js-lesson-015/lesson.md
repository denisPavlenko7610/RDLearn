# Функции

Цена со скидкой нужна в корзине, в чеке и в письме. Напишешь расчёт три раза, и однажды они разойдутся. Функция хранит его в одном месте.

## Архив Горизонта

Аравинд снимает со стены три одинаковые инструкции. «На каждой свои исправления. Какая верная, никто не помнит. Оставим одну, а остальные пусть на неё ссылаются».

## Имя, данные, ответ

```javascript run
function priceWithDiscount(price, percent) {
    return price - price * percent / 100;
}

console.log(priceWithDiscount(200, 10));
console.log(priceWithDiscount(80, 25));
```

```text output
180
60
```

`price` и `percent` это **параметры**: имена для того, что передадут. `return` отдаёт ответ и сразу заканчивает функцию. Сама по себе функция ничего не делает, пока её не вызвали со скобками.

```predict js-q-151
Что появится?
---
function double(value) {
    value * 2;
}

console.log(double(4));
= undefined
> `return` забыли. Функция посчитала и никому не сказала, а вызов без ответа даёт `undefined`.
```

```walk
function twice(x) {
    return x * 2;
}
const a = twice(4);
const b = twice(a) + 1;
---
Функцию запомнили, внутрь пока не смотрим
> 1-3
Вызов: `x` стало 4, вернулось 8
> 4, 2
Вызов: `x` стало 8, вернулось 16, прибавили 1
> 5, 2
```

```pairs
Соедини слово с примером.
объявление = function twice(x) { ... }
вызов = twice(4)
параметр = x
аргумент = 4
> Параметр — это имя внутри, аргумент — то, что передали.
```

```predict js-q-502
Что выведет программа?
---
console.log(typeof hello);
console.log(hello());

function hello() {
    return "привет";
}
= function
= привет
> Функцию, объявленную словом `function`, можно вызвать и выше: JavaScript запоминает такие заранее. С `const` так не выйдет.
```

```bug
Функция всегда отвечает `undefined`. Где ошибка?
---
function sum(a, b) {
    a + b;  <-
}
console.log(sum(2, 3));
> Посчитали и выбросили. Нужно `return a + b;`.
```

```predict js-q-503
Что выведет программа?
---
function price() {
    return
        100;
}
console.log(price());
= undefined
> После `return` перенос строки, и JavaScript сам поставил там точку с запятой. Начинай ответ на той же строке.
```

## Вывести и вернуть

`console.log` показывает человеку, `return` отдаёт программе. Вернувшееся число можно сложить, сравнить, передать дальше. Напечатанное уже нет.

```quiz js-q-152
Функция считает доставку. Почему лучше вернуть число, а не напечатать?
- [x] Его можно прибавить к чеку
- [ ] Так она работает быстрее
- [ ] Печатать внутри функций запрещено
> Один и тот же расчёт пригодится и в чеке, и в письме, и в проверке.
```

```javascript run
function printTotal(price, count) {
    console.log(price * count);
}
const total = printTotal(100, 3);
console.log("итого:", total);
```

```text output
300
итого: undefined
```

Число на экране было, а программе не досталось: функция ничего не вернула.

```pairs
Соедини функцию с тем, что она должна делать.
calculateTotal = вернуть число
showTotal = показать на экране
isReady = вернуть true или false
createTicket = вернуть новый билет
> По имени видно, чего ждать. `getUser`, который что-то удаляет, обманывает.
```

```quiz js-q-504
Функция и считает, и печатает, и сохраняет. Что с ней сделать?
- [ ] Назвать `doEverything`
- [x] Разделить на три
- [ ] Ничего
> Маленькую функцию легко назвать, проверить и использовать снова.
```

## Ранний выход

```javascript run
function describe(age) {
    if (age < 0) return "Такого возраста не бывает";
    if (age < 18) return "Детский билет";
    return "Взрослый билет";
}

console.log(describe(12));
console.log(describe(40));
```

```text output
Детский билет
Взрослый билет
```

После `return` функция дальше не идёт, поэтому `else` не нужен.

```order
Расставь, как выполняется `console.log(describe(12))`.
1. Программа заходит в describe, age равно 12
2. Первая проверка ложна
3. Вторая верна, return отдаёт текст
4. console.log получает текст и печатает его
> Сначала вычисляется то, что в скобках, потом работает внешняя команда.
```

```compare javascript
function add(a, b) {
    return a + b;
}
=== typescript
function add(a: number, b: number): number {
    return a + b;
}
> Типов у параметров нет: `add("1", 2)` не ошибка, а строка `"12"`.
=== python
def add(a, b):
    return a + b
> `def` это `function`, а без `return` придёт `undefined`, а не `None`.
=== java
static int add(int a, int b) {
    return a + b;
}
> Класс вокруг не нужен, типов нет, а двух функций с одним именем быть не может: вторая заменит первую.
=== csharp
static int Add(int a, int b) => a + b;
> Класс и типы не нужны, имя пишут с маленькой буквы. Перегрузок нет.
=== cpp c
int add(int a, int b) {
    return a + b;
}
> Объявлять функцию до использования не нужно: слово `function` поднимает её наверх файла.
=== php
function add($a, $b) {
    return $a + $b;
}
> Почти то же. Но внутри видны переменные снаружи, `global` не нужен.
=== go
func add(a int, b int) int {
	return a + b
}
> Два ответа сразу вернуть нельзя: их кладут в массив или объект.
=== kotlin
fun add(a: Int, b: Int): Int = a + b
> Типов нет, поэтому неверный аргумент заметят только по ответу.
=== swift
func add(_ a: Int, _ b: Int) -> Int { a + b }
> Имён у аргументов в вызове нет, важен только порядок. И `return` нужен всегда.
=== rust
fn add(a: i32, b: i32) -> i32 { a + b }
> Последняя строка ответом не считается: без `return` вернётся `undefined`.
```

```work
Функции, которые легко проверить
Функция, которая берёт данные из параметров и возвращает ответ, проверяется одной строкой: дал 200 и 10, ждёшь 180. Если же она сама лезет на страницу, в сеть и в часы, для проверки придётся поднимать половину сайта. Поэтому расчёты держат отдельно, а работу с внешним миром собирают по краям программы.
```

## Функция зовёт функцию

```javascript run
function withTax(price) {
    return price * 1.2;
}
function delivery(price) {
    return price >= 1000 ? 0 : 150;
}
function total(price) {
    const taxed = withTax(price);
    return taxed + delivery(taxed);
}
console.log(total(500), total(900));
```

```text output
750 1080
```

```predict js-q-505
Что выведет программа?
---
function a(x) { return x + 1; }
function b(x) { return a(x) * 10; }
console.log(b(2), a(b(1)));
= 30 21
> `b(2)`: (2 + 1) · 10. Во втором случае `b(1)` это 20, и к нему прибавили один.
```

```quiz js-q-506
Правило доставки изменилось. Сколько мест править?
- [x] Одно
- [ ] Три
- [ ] Столько, сколько вызовов
> Ради этого Аравинд и снял со стены две лишние инструкции.
```

## Чистые функции

Лучше всего, когда ответ зависит **только** от аргументов, а снаружи ничего не меняется.

```javascript run
let discount = 10;

function riskyPrice(price) {
    return price - price * discount / 100;
}
function price(price, percent) {
    return price - price * percent / 100;
}

console.log(riskyPrice(200), price(200, 10));
discount = 50;
console.log(riskyPrice(200), price(200, 10));
```

```text output
180 180
100 180
```

```quiz js-q-507
Почему первая функция опаснее?
- [ ] Она медленнее
- [x] Её ответ меняет любой, кто тронет `discount`
- [ ] Она длиннее
> Вторую можно проверить одной строкой, и она не удивит.
```

```pairs
Соедини функцию с тем, чистая ли она.
(a, b) => a + b = чистая
() => Math.random() = нет: ответ каждый раз другой
text => text.trim() = тоже чистая
item => list.push(item) = нет: меняет список снаружи
> Совсем без нечистых не обойтись, но держи их по краям программы.
```

```fill js-q-508
Функция не должна менять чужой список. Что вернуть?
---
function add(list, item) {
    return [[[...list, item]|list.push(item)|list]];
}
const cart = ["чай"];
console.log(add(cart, "суп").length, cart.length);
> Три точки скопировали старый список в новый.
```

## Сама себя

Функция может вызвать саму себя. Главное — чтобы когда-нибудь она остановилась.

```javascript run
function countdown(n) {
    if (n === 0) return "пуск";
    return `${n}, ${countdown(n - 1)}`;
}
console.log(countdown(3));
```

```text output
3, 2, 1, пуск
```

```javascript run crash
function forever(n) {
    return forever(n + 1);
}
forever(1);
```

Остановки нет, и место для вызовов кончилось. Это называется переполнением стека.

```quiz js-q-509
Что обязательно есть у функции, которая зовёт себя?
- [ ] Три параметра
- [x] Случай, когда она себя уже не зовёт
- [ ] Цикл внутри
> Такой приём называют рекурсией. Он удобен для вложенного: папок в папках, ответов на ответы.
```

## Одна инструкция вместо трёх

```javascript run
function isWorkingHour(hour) {
    return hour >= 9 && hour < 18;
}

function gate(person, hour) {
    if (!person) return "никого";
    if (person.role === "охрана") return "проходи";
    if (!isWorkingHour(hour)) return "закрыто до девяти";
    return person.pass ? "проходи" : "предъяви пропуск";
}

const visits = [
    [{name: "Рен", pass: true}, 10],
    [{name: "Гость", pass: false}, 10],
    [{name: "Мира", pass: true}, 20],
    [{name: "Аравинд", role: "охрана"}, 3],
    [null, 12],
];
for (const [person, hour] of visits) {
    console.log(String(hour).padStart(2), person?.name ?? "—", "→", gate(person, hour));
}
```

```text output
10 Рен → проходи
10 Гость → предъяви пропуск
20 Мира → закрыто до девяти
 3 Аравинд → проходи
12 — → никого
```

```quiz js-q-510
Почему проверку времени вынесли в `isWorkingHour`?
- [x] У правила появилось имя, и им можно пользоваться в других местах
- [ ] Иначе не работает
- [ ] Чтобы строк было больше
> `if (!isWorkingHour(hour))` читается без перевода.
```

```order
Собери функцию, которая считает стоимость поездки.
1. function fare(distance) {
2.     if (distance <= 0) return 0;
3.     const extra = Math.max(0, distance - 5);
4.     return 30 + extra * 4;
5. }
> Плохой случай, расчёт, ответ.
```

## Что запомнить

- Без `return` функция возвращает `undefined`. Ответ начинай на той же строке.
- Возвращай, а не печатай: ответ пригодится дальше.
- Чистая функция зависит только от аргументов и ничего не меняет снаружи.
- Функция, которая зовёт себя, обязана когда-нибудь остановиться.
