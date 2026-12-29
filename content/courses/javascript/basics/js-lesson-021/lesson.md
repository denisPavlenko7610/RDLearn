# map и filter

Из списка товаров нужны только те, что в наличии, и только их названия. Два коротких вызова заменяют цикл, копилку и условие.

## Архив Горизонта

Мира готовит сводку для утренней смены. «Из журнала беру только тревоги, из каждой только время. Сам журнал не трогаю: он ещё пригодится».

## Преобразовать каждый

```javascript run
const celsius = [18, 21, 25];
const labels = celsius.map(value => `${value}°`);

console.log(labels);
console.log(celsius);
```

```text output
[ '18°', '21°', '25°' ]
[ 18, 21, 25 ]
```

`map` вызывает функцию для каждого элемента и складывает ответы в **новый** массив той же длины. Исходный не меняется.

## Оставить подходящие

```javascript run
const celsius = [18, 21, 25];
const warm = celsius.filter(value => value > 20);

console.log(warm);
```

```text output
[ 21, 25 ]
```

`filter` оставляет элементы, для которых функция ответила `true`. Сами элементы не меняются.

## Одно за другим

```javascript run
const orders = [
    { id: 1, paid: true },
    { id: 2, paid: false },
    { id: 3, paid: true },
];

const paidIds = orders.filter(order => order.paid).map(order => order.id);
console.log(paidIds);
```

```text output
[ 1, 3 ]
```

```diagram
orders <data> | три заказа
  1 да, 2 нет, 3 да

filter <step> | order.paid | оставляет два
map <step> | order.id | берёт номер

paidIds <data> | новый массив
  [1, 3]
---
orders -> filter
filter -> map
map -> paidIds
---
1. orders > filter: Каждый заказ спрашивают, оплачен ли он.
2. filter > map: Дальше идут только оплаченные, но ещё целиком.
3. map > paidIds: От каждого остаётся номер.
> Сначала отбирают, потом преобразуют: лишнего не считают.
```

```predict js-q-211
Что появится?
---
const words = ["кот", "станция", "сон"];
const result = words.filter(word => word.length === 3).map(word => word.toUpperCase());
console.log(result.length, result[1]);
= 2 СОН
> Подошли «кот» и «сон», у результата номера начинаются заново.
```

```bug
В новом массиве три раза `undefined`. Почему?
---
const prices = [10, 20, 30];
const doubled = prices.map(price => {
    price * 2; <-
});
console.log(doubled);
> С фигурными скобками нужен `return`. Без ответа `map` кладёт `undefined`.
```

```quiz js-q-212
Нужно вывести каждый товар в консоль, новый список не нужен. Что взять?
- [x] `for...of`
- [ ] `map`
- [ ] `filter`
> `map` создаёт массив ответов. Если он не нужен, это лишняя работа и обман читателя.
```

```work
Так рисуют списки в React
Данные приходят массивом, а на странице нужны карточки. `map` превращает одно в другое, поэтому эта строка есть почти в каждом компоненте. Во Vue для того же есть `v-for`, в Angular `@for`.

Длинную цепочку из пяти вызовов разбивают на шаги с именами. Тогда по дороге можно посмотреть, что получилось.
--- jsx
{products.filter(p => p.inStock).map(p => <Card key={p.id} product={p} />)}
```

```compare javascript
const warm = celsius.filter(c => c > 20).map(c => c + "°");
=== typescript
const warm = celsius.filter(c => c > 20).map(c => c + "°");
> Запись та же.
=== python
warm = [f"{c}°" for c in celsius if c > 20]
> Генератора списков нет, вместо него цепочка вызовов. Результат сразу массив, `list()` не нужен.
=== java
var warm = celsius.stream().filter(c -> c > 20).map(c -> c + "°").toList();
> `stream()` и `toList()` не нужны: методы есть у самого массива.
=== csharp
var warm = celsius.Where(c => c > 20).Select(c => $"{c}°").ToList();
> `Where` это `filter`, `Select` это `map`. Считается всё сразу, а не в момент обхода.
=== cpp
auto warm = celsius | std::views::filter([](int c) { return c > 20; });
> Работает сразу и возвращает новый массив, а не ленивый вид на старый.
=== c
for (int i = 0; i < n; i++)
    if (celsius[i] > 20) warm[count++] = celsius[i];
> Цикл со счётчиком сворачивается в один вызов `filter`.
=== php
$warm = array_map(fn($c) => "$c°", array_filter($celsius, fn($c) => $c > 20));
> Методы вызывают у массива по порядку, и номера в результате идут заново с нуля.
=== go
for _, c := range celsius {
	if c > 20 { warm = append(warm, c) }
}
> Цикл сворачивается в один вызов `filter`.
=== kotlin
val warm = celsius.filter { it > 20 }.map { "$it°" }
> То же самое, только параметр называют сами: слова `it` нет.
=== swift
let warm = celsius.filter { $0 > 20 }.map { "\($0)°" }
> То же самое, только параметр называют сами: `$0` нет.
=== rust
let warm: Vec<_> = celsius.iter().filter(|c| **c > 20).collect();
> `iter()` и `collect()` не нужны: каждый вызов сразу возвращает массив.
```

## Что запомнить

- `map` меняет каждый элемент и сохраняет длину.
- `filter` оставляет элементы с ответом `true`.
- Оба возвращают новый массив, исходный цел.
