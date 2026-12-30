# Новый столбец одной строкой

Со столбцами считают как с числами. Умножил цену на количество, и вся таблица посчитана сразу.

## Архив Горизонта

Лада считала выручку кафе по чекам. На трёхсотом чеке в зал зашёл кот, и всё началось с первого. Кота зовут Итого.

## Столбец на столбец

```pandas run
import pandas as pd

orders = pd.read_csv("orders.csv")
orders["total"] = orders["price"] * orders["quantity"]
print(orders[["item", "price", "quantity", "total"]].head(4))
print(orders["total"].sum())
```

```text output
  item  price  quantity  total
0  суп    120         3    360
1  чай     45         2     90
2  суп    120         3    360
3  суп    120         1    120
42540
```

Действие идёт строка к строке. Такой счёт называют **векторным**: ты описываешь действие один раз, а pandas выполняет его для всего столбца быстрым кодом на C.

```quiz da-q-041
В таблице 100 000 заказов. Чем плох цикл `for i in range(len(orders))`, который считает `total` по одной клетке?
- [x] Он в сотни раз медленнее и длиннее
- [ ] Он даёт другой ответ
- [ ] pandas запрещает циклы
> Каждый поход за одной клеткой стоит дорого. Столбец целиком pandas считает без возвращений в Python.
```

## Условие внутри столбца

```pandas run
import numpy as np
import pandas as pd

orders = pd.read_csv("orders.csv")
orders["total"] = orders["price"] * orders["quantity"]
orders["size"] = np.where(orders["total"] >= 200, "большой", "обычный")
print(orders[["item", "total", "size"]].head(3))

levels = pd.cut(orders["total"], [0, 100, 250, 1000], labels=["мало", "средне", "много"])
print(levels.value_counts())
```

```text output
  item  total     size
0  суп    360  большой
1  чай     90  обычный
2  суп    360  большой
total
мало      156
средне    142
много      25
Name: count, dtype: int64
```

- **`np.where(условие, да, нет)`** это `if` для столбца.
- **`pd.cut`** раскладывает числа по полкам с названиями.

## Цепочка вместо черновиков

**`assign`** добавляет столбцы и возвращает новую таблицу. Его удобно ставить в цепочку, где каждый шаг на своей строке.

```pandas run
import pandas as pd

best = (
    pd.read_csv("orders.csv")
    .assign(total=lambda t: t["price"] * t["quantity"])
    .query("channel == 'доставка'")
    .sort_values(["total", "order_id"], ascending=[False, True])
    .head(3)
)
print(best[["order_id", "item", "total"]])
```

```text output
     order_id     item  total
2        1003      суп    360
23       1024     рагу    330
169      1170  сырники    330
```

- `lambda t` получает таблицу такой, какой она стала к этому шагу.
- **`sort_values`** сортирует. Два столбца значат: при равных суммах смотри на номер.

```order da-q-042
Собери цепочку: три самых дорогих заказа из зала.
1. Прочитать `orders.csv`
2. Добавить столбец `total`
3. Оставить строки, где канал это зал
4. Отсортировать по `total` от большего
5. Взять первые три строки
> Если взять три строки раньше сортировки, получатся просто три первых заказа.
```

```compare python
for order in orders:
    order["total"] = order["price"] * order["quantity"]
orders.sort(key=lambda order: -order["total"])
=== csharp
var result = orders
    .Select(o => o with { Total = o.Price * o.Quantity })
    .OrderByDescending(o => o.Total);
> Цепочка LINQ читается так же, как цепочка pandas.
=== javascript
const result = orders
  .map(o => ({ ...o, total: o.price * o.quantity }))
  .sort((a, b) => b.total - a.total);
> `map` создаёт новые объекты, как `assign` новую таблицу.
=== typescript
const result: OrderWithTotal[] = orders
  .map(o => ({ ...o, total: o.price * o.quantity }))
  .sort((a, b) => b.total - a.total);
> Для нового поля нужен новый тип.
=== java
orders.stream().map(Order::withTotal)
    .sorted(comparingInt(Order::total).reversed()).toList();
> Метод `withTotal` пишешь сам.
=== kotlin
orders.map { it.copy(total = it.price * it.quantity) }.sortedByDescending { it.total }
> `copy` у data class это тот же `assign` для одной строки.
=== swift
orders.map { $0.withTotal() }.sorted { $0.total > $1.total }
> Замыкания короче, мысль та же.
=== go
for i := range orders {
    orders[i].Total = orders[i].Price * orders[i].Quantity
}
slices.SortFunc(orders, func(a, b Order) int { return b.Total - a.Total })
> Меняем на месте и сортируем функцией сравнения.
=== rust
orders.iter_mut().for_each(|o| o.total = o.price * o.quantity);
orders.sort_by_key(|o| std::cmp::Reverse(o.total));
> `Reverse` переворачивает порядок.
=== cpp
for (auto& o : orders) o.total = o.price * o.quantity;
std::ranges::sort(orders, std::greater{}, &Order::total);
> Проекция `&Order::total` говорит, по чему сортировать.
=== php
foreach ($orders as &$o) $o['total'] = $o['price'] * $o['quantity'];
usort($orders, fn($a, $b) => $b['total'] <=> $a['total']);
> Оператор `<=>` сравнивает два значения.
=== c
for (size_t i = 0; i < count; i++) orders[i].total = orders[i].price * orders[i].quantity;
qsort(orders, count, sizeof orders[0], by_total);
> Функцию сравнения `by_total` пишешь сам, а размер строки говоришь вслух.
```

```work
Почему все любят цепочки
В черновом блокноте быстро появляются `df`, `df2`, `df_final` и `df_final_2`. Никто не помнит, в какой из них правда. Цепочка в круглых скобках читается сверху вниз как рецепт, и лишних имён не остаётся. Если она длиннее экрана, её режут на функции.
```

## Что запомнить

- Столбцы складывают и умножают целиком, без цикла.
- `np.where` это условие для столбца, `pd.cut` полки для чисел.
- `assign`, `query`, `sort_values` собираются в цепочку.
