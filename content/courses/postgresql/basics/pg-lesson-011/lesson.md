# Индекс на несколько колонок

Индекс на две колонки это телефонная книга: сначала фамилия, внутри фамилии имя. Найти всех Ивановых легко. Найти всех Марий, не зная фамилий, придётся пролистать всё.

## Архив Горизонта

Вера разложила чеки сначала по дню недели, потом по гостю. Рен попросил свои чеки. Вера открыла семь папок. На восьмой просьбе она переложила всё иначе и поставила табличку «Сначала КТО».

```postgres database
CREATE TABLE sales (
    id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    guest_id int NOT NULL,
    email text NOT NULL,
    status text NOT NULL,
    price int NOT NULL,
    day date NOT NULL
);
INSERT INTO sales (guest_id, email, status, price, day)
SELECT n % 2000,
       'Guest' || n % 2000 || '@horizon.city',
       CASE WHEN n % 100 = 0 THEN 'waiting' ELSE 'paid' END,
       n % 500,
       date '2092-01-01' + n % 90
FROM generate_series(1, 20000) AS n;
ANALYZE sales;
```

## Нашёл и сразу по порядку

```postgres run
CREATE INDEX sales_guest_day ON sales (guest_id, day);

EXPLAIN (COSTS OFF)
SELECT day, price
FROM sales
WHERE guest_id = 42
ORDER BY day DESC
LIMIT 5;
```

```text output
QUERY PLAN
Limit
  ->  Index Scan Backward using sales_guest_day on sales
        Index Cond: (guest_id = 42)
```

В плане нет `Sort`. Внутри гостя строки уже лежат по дням, база прочитала пять последних и остановилась. **`Backward`** значит «шла с конца».

```diagram #1
Запрос <actor> | гость 42, последние 5
Индекс <step> | гость, внутри дни | sales_guest_day
Таблица <step> | сами строки | sales
---
Запрос -> Индекс: ищет гостя 42
Индекс -> Таблица: пять адресов
---
1. Запрос > Индекс: спуск по дереву сразу к гостю 42
2. Индекс: встаёт на самый поздний день гостя
3. Индекс > Таблица: идёт назад и берёт пять адресов подряд
4. Таблица: отдаёт пять строк, остальные никто не читал
> Сортировать нечего: порядок уже был в индексе.
```

## Какая колонка первая

```order pg-q-112
Порядок колонок в индексе.
1. Колонки из условий с равенством
2. Колонка из ORDER BY или с промежутком (больше, меньше)
3. Колонки, которые только читают (INCLUDE)
> После первой колонки с промежутком остальные уже не сужают поиск, а только проверяются.
```

```quiz pg-q-113
Есть индекс `(guest_id, day)`. Какому запросу он почти не поможет?
- [ ] `WHERE guest_id = 5`
- [ ] `WHERE guest_id = 5 AND day > '2092-02-01'`
- [x] `WHERE day = '2092-02-01'`
> Фамилию не назвали. База может перебрать всех гостей по очереди, это называется skip scan, но выгодно это, только когда гостей единицы.
```

## Всё нужное уже в индексе

```postgres run
CREATE INDEX sales_guest_price ON sales (guest_id) INCLUDE (price);
VACUUM sales;

EXPLAIN (COSTS OFF)
SELECT sum(price) FROM sales WHERE guest_id = 42;
```

```text output
QUERY PLAN
Aggregate
  ->  Index Only Scan using sales_guest_price on sales
        Index Cond: (guest_id = 42)
```

**`INCLUDE`** кладёт колонку в индекс просто для чтения. Получается **`Index Only Scan`**: в таблицу можно не ходить.

```work
Каждый индекс надо кормить
Индекс ускоряет чтение и замедляет запись: каждый `INSERT` обновляет таблицу и все её индексы. На живой базе раз в несколько месяцев смотрят в `pg_stat_user_indexes`: колонка `idx_scan` со значением ноль значит, что индексом никто не пользовался. Его удаляют. А если уже есть `(guest_id, day)`, отдельный индекс на `guest_id` лишний: первый умеет всё то же.
```

## Что запомнить

- Сначала равенства, потом порядок или промежуток.
- Подходящий индекс убирает `Sort`.
- `INCLUDE` даёт `Index Only Scan`, но индекс растёт.
