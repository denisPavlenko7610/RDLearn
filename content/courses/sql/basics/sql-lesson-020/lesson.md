# Проект: отчёт станции

Мира просит отчёт по кораблям: сколько рейсов, сколько груза, доля от всего и место среди остальных. Один запрос, но писать будем по шагам.

## Архив Горизонта

Совет станции собирается раз в год и верит только цифрам. В прошлый раз цифры принесли трое, и все разные. Совет поверил кофеварке.

```sql database
CREATE TABLE ships (id INTEGER PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL);
INSERT INTO ships VALUES
  (1, 'Чайка', 'грузовой'),
  (2, 'Кит', 'пассажирский'),
  (3, 'Искра', 'почтовый'),
  (4, 'Улитка', 'грузовой');

CREATE TABLE flights (
  id INTEGER PRIMARY KEY,
  ship_id INTEGER REFERENCES ships (id),
  port TEXT NOT NULL,
  day TEXT NOT NULL,
  boxes INTEGER NOT NULL
);
INSERT INTO flights VALUES
  (1, 1, 'Маяк', '2291-03-01', 40),
  (2, 2, 'Порт', '2291-03-01', 15),
  (3, 1, 'Порт', '2291-03-02', 35),
  (4, 3, 'Маяк', '2291-03-02', 2),
  (5, 2, 'Маяк', '2291-03-04', 20),
  (6, 1, 'Архив', '2291-03-05', 50);
```

## Шаг первый: числа по кораблям

```sql run
SELECT s.id, s.name, count(f.id) AS flights, coalesce(sum(f.boxes), 0) AS boxes
FROM ships AS s
LEFT JOIN flights AS f ON f.ship_id = s.id
GROUP BY s.id, s.name;
```

```text output
id | name | flights | boxes
1 | Чайка | 3 | 125
2 | Кит | 2 | 35
3 | Искра | 1 | 2
4 | Улитка | 0 | 0
```

Проверяем сразу: Улитка на месте с нулями? Сумма ящиков сходится с `SELECT sum(boxes) FROM flights`?

```quiz sql-q-201
Почему `LEFT JOIN`, а не `JOIN`?
- [x] Корабль без рейсов тоже должен быть в отчёте
- [ ] Он быстрее
- [ ] Чтобы не было `NULL`
> Пропавшую строку в отчёте не замечают, пока не спросят про неё прямо.
```

## Шаг второй: доля и место

```sql run
WITH totals AS (
    SELECT s.id, s.name, count(f.id) AS flights, coalesce(sum(f.boxes), 0) AS boxes
    FROM ships AS s
    LEFT JOIN flights AS f ON f.ship_id = s.id
    GROUP BY s.id, s.name
)
SELECT
    rank() OVER (ORDER BY boxes DESC) AS place,
    name,
    flights,
    boxes,
    round(100.0 * boxes / sum(boxes) OVER (), 1) AS percent
FROM totals
ORDER BY place, name;
```

```text output
place | name | flights | boxes | percent
1 | Чайка | 3 | 125 | 77.2
2 | Кит | 2 | 35 | 21.6
3 | Искра | 1 | 2 | 1.2
4 | Улитка | 0 | 0 | 0
```

`OVER ()` с пустыми скобками смотрит на **все** строки: это общий итог рядом с каждой. А `100.0` с точкой нужен, чтобы деление не стало целым.

```bug
Проценты почти у всех нулевые. Где причина?
---
SELECT name,
    boxes / sum(boxes) OVER () * 100 AS percent <-
FROM totals;
> Целое делят на целое: 125 / 162 = 0, и умножать уже нечего. Сначала умножь на `100.0`.
```

## Шаг третий: сохранить как представление

```sql run
CREATE VIEW ship_report AS
SELECT s.name, count(f.id) AS flights, coalesce(sum(f.boxes), 0) AS boxes
FROM ships AS s
LEFT JOIN flights AS f ON f.ship_id = s.id
GROUP BY s.id, s.name;

SELECT * FROM ship_report WHERE flights = 0;
```

```text output
name | flights | boxes
Улитка | 0 | 0
```

**Представление** (`VIEW`) это запрос с именем. Данные оно не хранит, а считает заново при каждом обращении.

```order
Как проверить отчёт, прежде чем отдать?
1. Сверить общий итог с простым запросом
2. Найти строки, которые могли пропасть
3. Проверить деление на ноль и пустые значения
4. Пересчитать одну строку руками
> Одна строка, посчитанная руками, ловит больше ошибок, чем десять взглядов на весь отчёт.
```

```work
Отчёты считают не на рабочей базе
Тяжёлый запрос может занять базу, на которой держатся покупки. Поэтому отчёты читают с копии (реплики) или из отдельного хранилища: ClickHouse, BigQuery, Snowflake. Язык тот же, SQL. А если отчёт нужен каждую минуту, его сохраняют в `MATERIALIZED VIEW` и обновляют по расписанию.
```

## Что запомнить

- Большой запрос собирают из маленьких проверенных шагов.
- `OVER ()` ставит общий итог рядом с каждой строкой.
- Отчёт сверяют с простым запросом.
