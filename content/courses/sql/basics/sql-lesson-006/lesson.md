# Группы: GROUP BY и HAVING

Один итог на всё это мало. Обычно нужен итог **по каждому**: гостю, дню, блюду.

## Архив Горизонта

Сэм раскладывает чеки по стаканам: стакан Кая, стакан Рена, стакан Миры. Потом считает каждый. Чай пить не из чего.

```sql database
CREATE TABLE orders (id INTEGER PRIMARY KEY, guest TEXT NOT NULL, dish TEXT NOT NULL, price INTEGER NOT NULL, day TEXT NOT NULL);
INSERT INTO orders VALUES
  (1, 'Кай', 'уха', 8, '2291-03-01'),
  (2, 'Рен', 'пирог', 5, '2291-03-01'),
  (3, 'Кай', 'пирог', 5, '2291-03-02'),
  (4, 'Мира', 'чай', 2, '2291-03-02'),
  (5, 'Рен', 'уха', 8, '2291-03-02'),
  (6, 'Кай', 'чай', 2, '2291-03-03'),
  (7, 'Рен', 'пирог', 5, '2291-03-04');
```

## Разложить и посчитать

```sql run
SELECT guest, count(*) AS orders, sum(price) AS total
FROM orders
GROUP BY guest
ORDER BY total DESC;
```

```text output
guest | orders | total
Рен | 3 | 18
Кай | 3 | 15
Мира | 1 | 2
```

**`GROUP BY guest`** раскладывает строки по гостям, и агрегат считает каждую кучку отдельно. В ответе одна строка на группу.

Правило: в `SELECT` может стоять то, **по чему** группировали, и агрегаты. Остальное внутри группы разное, показать нечего.

```predict sql-q-061
Сколько строк будет в ответе?
---
SELECT dish, count(*) AS n
FROM orders
GROUP BY dish
ORDER BY n DESC, dish;
= dish | n
= пирог | 3
= уха | 2
= чай | 2
> Строк столько, сколько разных блюд.
```

Группировать можно по нескольким колонкам. Тогда группа это каждое сочетание:

```sql run
SELECT guest, dish, count(*) AS n
FROM orders
GROUP BY guest, dish
ORDER BY guest, dish;
```

```text output
guest | dish | n
Кай | пирог | 1
Кай | уха | 1
Кай | чай | 1
Мира | чай | 1
Рен | пирог | 2
Рен | уха | 1
```

## Отобрать группы

```sql run
SELECT guest, sum(price) AS total
FROM orders
WHERE dish <> 'чай'
GROUP BY guest
HAVING sum(price) > 10
ORDER BY guest;
```

```text output
guest | total
Кай | 13
Рен | 18
```

**`WHERE`** отбирает строки **до** группировки. **`HAVING`** отбирает группы **после** подсчёта.

```query
SELECT guest, sum(price) AS total
FROM orders
WHERE day < '2291-03-04'
GROUP BY guest
HAVING sum(price) > 10
ORDER BY total
=== FROM orders
id | guest | dish | price | day
1 | Кай | уха | 8 | 2291-03-01
2 | Рен | пирог | 5 | 2291-03-01
3 | Кай | пирог | 5 | 2291-03-02
4 | Мира | чай | 2 | 2291-03-02
5 | Рен | уха | 8 | 2291-03-02
6 | Кай | чай | 2 | 2291-03-03
7 | Рен | пирог | 5 | 2291-03-04
> Взяли все заказы.
=== WHERE day < '2291-03-04'
id | guest | dish | price | day
1 | Кай | уха | 8 | 2291-03-01
2 | Рен | пирог | 5 | 2291-03-01
3 | Кай | пирог | 5 | 2291-03-02
4 | Мира | чай | 2 | 2291-03-02
5 | Рен | уха | 8 | 2291-03-02
6 | Кай | чай | 2 | 2291-03-03
- 7 | Рен | пирог | 5 | 2291-03-04
> Поздний заказ выбросили ещё до подсчёта.
=== GROUP BY guest
id | guest | dish | price | day
1) 1 | Кай | уха | 8 | 2291-03-01
1) 3 | Кай | пирог | 5 | 2291-03-02
1) 6 | Кай | чай | 2 | 2291-03-03
2) 4 | Мира | чай | 2 | 2291-03-02
3) 2 | Рен | пирог | 5 | 2291-03-01
3) 5 | Рен | уха | 8 | 2291-03-02
> Разложили по гостям: у каждого своя кучка и свой цвет.
=== HAVING sum(price) > 10
id | guest | dish | price | day
1) 1 | Кай | уха | 8 | 2291-03-01
1) 3 | Кай | пирог | 5 | 2291-03-02
1) 6 | Кай | чай | 2 | 2291-03-03
- 2) 4 | Мира | чай | 2 | 2291-03-02
3) 2 | Рен | пирог | 5 | 2291-03-01
3) 5 | Рен | уха | 8 | 2291-03-02
> Сумма кучки Миры 2, а нужно больше 10. Ушла вся кучка сразу.
=== SELECT guest, sum(price) AS total
guest | total
Кай | 15
Рен | 13
> Из каждой кучки осталась одна строка.
=== ORDER BY total
guest | total
Рен | 13
Кай | 15
> Отсортировали готовый ответ: меньшая сумма поднялась наверх.
```

```order
Собери этот порядок по памяти.
1. FROM: взять заказы
2. WHERE: выбросить лишние строки
3. GROUP BY: разложить по гостям
4. HAVING: оставить большие группы
5. SELECT: показать имя и сумму
6. ORDER BY: отсортировать ответ
> Этот порядок объясняет почти все «странные» ошибки SQL. На собеседовании его просят назвать.
```

```quiz sql-q-062
Нужны дни, когда было больше двух заказов. Где писать условие?
- [x] `HAVING count(*) > 2`
- [ ] `WHERE count(*) > 2`
- [ ] Всё равно
> Пока работает `WHERE`, групп ещё нет и считать нечего.
```

```bug
Нужен итог по гостям только за второе марта. Запрос падает в PostgreSQL. Почему?
---
SELECT guest, sum(price)
FROM orders
GROUP BY guest
HAVING day = '2291-03-02'; <-
> В группе дни разные. Условие про строку, значит, его место в `WHERE`.
```

```compare sql
SELECT guest, sum(price) AS total FROM orders GROUP BY guest;
=== csharp
orders.GroupBy(o => o.Guest).Select(g => new { g.Key, Total = g.Sum(o => o.Price) });
> `GROUP BY` в LINQ отдаёт сами группы, а SQL сразу одну строку итога на каждую.
=== python
for o in orders: totals[o.guest] += o.price
> Словарь с суммами по ключу и есть `GROUP BY`. Ключ идёт в `GROUP BY`, сложение в `sum`.
=== javascript typescript
const groups = Object.groupBy(orders, o => o.guest);
> `Object.groupBy` раскладывает, а сложить придётся ещё раз. SQL делает оба шага.
=== java
orders.stream().collect(groupingBy(Order::guest, summingInt(Order::price)));
> `groupingBy` с `summingInt` это тот же запрос.
=== kotlin
orders.groupBy { it.guest }.mapValues { (_, list) -> list.sumOf { it.price } }
> `groupBy` раскладывает, `sumOf` считает. В SQL это одна команда.
=== swift
Dictionary(grouping: orders, by: \.guest).mapValues { $0.reduce(0) { $0 + $1.price } }
> Сначала словарь групп, потом сумма. В SQL это одна команда.
=== php
foreach ($orders as $o) { $totals[$o->guest] = ($totals[$o->guest] ?? 0) + $o->price; }
> Массив с суммами по ключу и есть `GROUP BY`.
=== go
for _, o := range orders { totals[o.Guest] += o.Price }
> Карта с суммами по ключу и есть `GROUP BY`.
=== rust
for o in &orders { *totals.entry(&o.guest).or_insert(0) += o.price; }
> `entry` с нулём по умолчанию и есть `GROUP BY` с `sum`.
=== cpp c
for (auto& o : orders) totals[o.guest] += o.price;
> `map` с суммами по ключу и есть `GROUP BY`.
```

```work
MySQL и SQLite прощают, а потом мстят
SQLite разрешит `SELECT guest, dish, sum(price) … GROUP BY guest` и покажет **какое-то** блюдо из группы. Отчёт выглядит правдоподобно, и ошибку находят через месяц. PostgreSQL и SQL Server такой запрос не примут, MySQL по умолчанию тоже. Привыкай к строгому правилу сразу.
```

## Что запомнить

- `GROUP BY` даёт одну строку на группу.
- `WHERE` отбирает строки, `HAVING` группы.
- В `SELECT` только колонки группы и агрегаты.
