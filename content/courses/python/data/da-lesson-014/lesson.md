# По каждому отдельно

Почти каждый вопрос к таблице звучит как «сколько у каждого»: у каждого блюда, района, дня. За это отвечает **`groupby`**.

## Архив Горизонта

Лада разложила чеки по стопкам: стопка супа, стопка кофе, стопка «кот наступил». Третья оказалась самой высокой. Кот считает себя лучшим сотрудником месяца.

## Разложить, посчитать, собрать

```pandas run
import pandas as pd

orders = pd.read_csv("orders.csv")
orders["total"] = orders["price"] * orders["quantity"]
by_item = orders.groupby("item")["total"].sum()
print(by_item.sort_values(ascending=False))
```

```text output
item
суп        11400
кофе        7700
рагу        6435
пирог       4845
сырники     4400
чай         4320
какао       3440
Name: total, dtype: int64
```

```diagram
Таблица <data> | 323 заказа | orders
Стопки <step> | по одной на блюдо | groupby
Итоги <data> | одна строка на стопку | by_item
---
Таблица -> Стопки
Стопки -> Итоги
---
1. Таблица > Стопки: разложить по столбцу item
2. Стопки: в каждой взять total и сложить
3. Стопки > Итоги: собрать ответы, имя стопки стало индексом
> Разложить, посчитать, собрать. По-английски split, apply, combine.
```

Сам `groupby` ещё ничего не считает, он только раскладывает. Считает метод после него: `sum`, `mean`, `count`, `max`.

```quiz da-q-141
Сколько строк будет в `orders.groupby("channel")["total"].mean()`, если каналов три, а заказов 323?
- [x] Три
- [ ] 323
- [ ] Одна
> Одна строка на группу. Исходные строки схлопнулись.
```

## Несколько ответов сразу

```pandas run
import pandas as pd

orders = pd.read_csv("orders.csv")
orders["total"] = orders["price"] * orders["quantity"]
report = orders.groupby("channel").agg(
    orders=("order_id", "count"),
    revenue=("total", "sum"),
    average=("total", "mean"),
).round(1)
print(report)
```

```text output
          orders  revenue  average
channel                           
доставка      40     5380    134.5
зал          174    22895    131.6
с собой      109    14265    130.9
```

Знаешь SQL? Это `SELECT channel, count(*), sum(total), avg(total) FROM orders GROUP BY channel`, имя `groupby` пришло оттуда.

**`agg`** собирает отчёт: слева имя нового столбца, справа откуда брать и чем считать. Готовые имена вроде `"sum"` работают быстрее своей функции.

## Две группировки

```pandas run
import pandas as pd

orders = pd.read_csv("orders.csv")
table = orders.groupby(["category", "channel"], as_index=False)["quantity"].sum()
print(table)
```

```text output
  category   channel  quantity
0      еда  доставка        26
1      еда       зал       127
2      еда   с собой        72
3  напитки  доставка        36
4  напитки       зал       126
5  напитки   с собой        87
```

Два столбца дают группу на каждую пару. **`as_index=False`** оставляет их обычными столбцами: такую таблицу удобно фильтровать и рисовать дальше.

```bug da-q-142
Нужен самый дорогой заказ каждого канала, а печатается что-то вроде `<DataFrameGroupBy object at 0x…>`.
---
import pandas as pd
orders = pd.read_csv("orders.csv")
best = orders.groupby("channel") <-
print(best)
> Стопки разложены, но никто не сказал, что с ними делать. Нужно продолжение: `["price"].max()`.
```

```compare python
totals = defaultdict(int)
for order in orders:
    totals[order["item"]] += order["total"]
=== csharp
var totals = orders.GroupBy(o => o.Item)
    .ToDictionary(g => g.Key, g => g.Sum(o => o.Total));
> Группа в LINQ это настоящий список, её можно перебрать.
=== javascript
const totals = {};
for (const o of orders) totals[o.item] = (totals[o.item] ?? 0) + o.total;
> Есть и `Object.groupBy(orders, o => o.item)`, но складывать всё равно самому.
=== typescript
const totals: Record<string, number> = {};
for (const o of orders) totals[o.item] = (totals[o.item] ?? 0) + o.total;
> `Record` описывает словарь итогов.
=== java
Map<String, Integer> totals = orders.stream()
    .collect(groupingBy(Order::item, summingInt(Order::total)));
> Сборщик внутри сборщика: сначала разложить, потом сложить.
=== kotlin
val totals = orders.groupingBy { it.item }.fold(0) { sum, o -> sum + o.total }
> `groupingBy` не создаёт промежуточных списков.
=== swift
let totals = orders.reduce(into: [:]) { $0[$1.item, default: 0] += $1.total }
> Словарь со значением по умолчанию.
=== go
totals := map[string]int{}
for _, o := range orders { totals[o.Item] += o.Total }
> Отсутствующий ключ читается как ноль, очень удобно.
=== rust
let mut totals = HashMap::new();
for o in &orders { *totals.entry(&o.item).or_insert(0) += o.total; }
> `entry` даёт место в словаре, есть там ключ или нет.
=== cpp
std::map<std::string, int> totals;
for (const auto& o : orders) totals[o.item] += o.total;
> `map` сразу держит ключи по порядку.
=== php
foreach ($orders as $o) $totals[$o['item']] = ($totals[$o['item']] ?? 0) + $o['total'];
> Обычный массив работает словарём.
=== c
for (size_t i = 0; i < count; i++) totals[orders[i].item_id] += orders[i].total;
> Словаря в стандарте нет, поэтому блюда заранее нумеруют и складывают в массив.
```

```work
Проверь итог суммой
После группировки сложи строки отчёта и сравни с суммой исходной таблицы. Не сошлось, значит, в столбце группы были пропуски: `groupby` молча выбрасывает их. Чтобы увидеть и эту стопку, пишут `groupby("district", dropna=False)`. Проверка занимает строку и спасает от звонка бухгалтера.
```

## Что запомнить

- `groupby` раскладывает, метод после него считает.
- `agg` даёт несколько итогов с понятными именами.
- Пропуски в столбце группы исчезают, если не попросить `dropna=False`.
