# План запроса: EXPLAIN

Запрос говорит, что нужно. Как это добыть, решает сама база: она составляет **план**. Если запрос медленный, гадать не надо, план можно попросить.

## Архив Горизонта

Аравинд послал робота за банкой гвоздей. Робот вернулся через час и с гордостью отчитался: проверил все двадцать тысяч полок. Банка стояла на первой.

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

## Попросить план

```postgres run
EXPLAIN (COSTS OFF)
SELECT * FROM sales WHERE guest_id = 42;
```

```text output
QUERY PLAN
Seq Scan on sales
  Filter: (guest_id = 42)
```

**`Seq Scan`** значит «прочитал всю таблицу». Здесь двадцать тысяч строк ради десяти. Поставим индекс и спросим ещё раз.

```postgres run
CREATE INDEX sales_guest ON sales (guest_id);

EXPLAIN (COSTS OFF)
SELECT * FROM sales WHERE guest_id = 42;
```

```text output
QUERY PLAN
Bitmap Heap Scan on sales
  Recheck Cond: (guest_id = 42)
  ->  Bitmap Index Scan on sales_guest
        Index Cond: (guest_id = 42)
```

```walk #1
Bitmap Heap Scan on sales
  Recheck Cond: (guest_id = 42)
  ->  Bitmap Index Scan on sales_guest
        Index Cond: (guest_id = 42)
---
План читают изнутри, от самого правого отступа. Сначала индекс нашёл места нужных строк.
> 3-4
Потом база сходила в таблицу только по этим местам.
> 1
Перепроверка нужна, если мест так много, что запомнили целые страницы, а не строки.
> 2
```

```pairs pg-q-102
Что значит строка плана?
Seq Scan = прочитать таблицу целиком
Index Scan = найти в индексе и сразу взять строку из таблицы
Index Only Scan = всё нужное уже есть в индексе
Sort = собрать строки и отсортировать
Nested Loop = для каждой строки слева искать пару справа
> `Seq Scan` не всегда плох: если нужна половина таблицы, прочитать её подряд быстрее, чем прыгать по индексу.
```

## Не план, а правда: ANALYZE

`EXPLAIN` только предполагает. **`EXPLAIN ANALYZE`** выполняет запрос и показывает, сколько строк прошло на самом деле.

```postgres run
EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF, BUFFERS OFF)
SELECT * FROM sales WHERE price = 499 AND status = 'waiting';
```

```text output
QUERY PLAN
Seq Scan on sales (actual rows=0.00 loops=1)
  Filter: ((price = 499) AND (status = 'waiting'::text))
  Rows Removed by Filter: 20000
```

`Rows Removed by Filter` это работа впустую: прочитал и выбросил. Большое число здесь первый знак, что нужен индекс.

```quiz pg-q-103
`EXPLAIN ANALYZE DELETE FROM sales` что сделает?
- [ ] Покажет план и ничего не удалит
- [x] Покажет план и удалит все строки
- [ ] Выдаст ошибку
> `ANALYZE` выполняет запрос по-настоящему. Для команд, которые меняют данные, оберни его в `BEGIN … ROLLBACK`.
```

```work
С чего начинают поиск медленного
Сначала смотрят не на код, а в `pg_stat_statements`: это расширение копит статистику по всем запросам. Первым чинят не самый медленный, а тот, который съел больше всего времени в сумме: тысяча вызовов по 20 мс важнее одного отчёта на 5 секунд. Потом берут его план с `ANALYZE, BUFFERS` и ищут, где прочитано много, а осталось мало.
```

## Что запомнить

- `EXPLAIN` показывает план, `EXPLAIN ANALYZE` выполняет запрос.
- План читают изнутри наружу.
- Много прочитал и мало оставил: здесь и теряется время.
