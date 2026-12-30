# Почему медленно: пять частых причин

Код работает, тесты зелёные, а через год страница открывается восемь секунд. Причин мало, и почти все видно заранее.

## Архив Горизонта

Аравинд попросил робота принести тысячную страницу журнала. Робот перевернул девятьсот девяносто девять, каждую прочитал вслух, потом отдал тысячную. «Зато честно», сказал робот.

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

## OFFSET читает то, что выбросит

```postgres run
EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF, BUFFERS OFF)
SELECT id, price FROM sales ORDER BY id LIMIT 10 OFFSET 15000;
```

```text output
QUERY PLAN
Limit (actual rows=10.00 loops=1)
  ->  Index Scan using sales_pkey on sales (actual rows=15010.00 loops=1)
        Index Searches: 1
```

Прочитано 15010 строк ради десяти. Чем дальше страница, тем медленнее. Лекарство: запомнить последний показанный номер и продолжить с него.

```postgres run
EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF, BUFFERS OFF)
SELECT id, price FROM sales WHERE id > 15000 ORDER BY id LIMIT 10;
```

```text output
QUERY PLAN
Limit (actual rows=10.00 loops=1)
  ->  Index Scan using sales_pkey on sales (actual rows=10.00 loops=1)
        Index Cond: (id > 15000)
        Index Searches: 1
```

Это **постраничность по ключу**, keyset. Так листают ленты: прыгнуть на страницу 1500 нельзя, зато «ещё» всегда мгновенно.

```diagram #1
Страница <actor> | показывает 10 строк | клиент
Программа <step> | помнит последний номер | сервер
База <step> | идёт по индексу | PostgreSQL
---
Страница -> Программа: дай ещё после 15000
Программа -> База: id > 15000 LIMIT 10
---
1. Страница > Программа: присылает номер последней строки
2. Программа > База: просит десять строк после него
3. База: спускается по индексу сразу к 15001 и читает десять
4. Программа: отдаёт строки и новый последний номер
> Вставили новую строку в начало? Ничего не съедет: точка отсчёта это номер, а не место.
```

## Сортировка по двум колонкам

Дни повторяются, поэтому к дню добавляют `id`. Пары сравнивают целиком:

```postgres run
SELECT id, day
FROM sales
WHERE (day, id) < ('2092-03-30', 19979)
ORDER BY day DESC, id DESC
LIMIT 3;
```

```text output
id | day
19889 | 2092-03-30
19799 | 2092-03-30
19709 | 2092-03-30
```

`(day, id) < (…)` значит «день раньше, а при том же дне номер меньше».

```quiz pg-q-134
Гость листает ленту, а сверху появилось два новых заказа. Что увидит страница с `OFFSET 10`?
- [ ] Следующие десять заказов, как обычно
- [x] Два последних заказа с прошлой страницы ещё раз
- [ ] Ошибку
> Всё съехало на два места вниз. Продолжение после ключа такого не знает: ключ никуда не съезжает.
```

## Сто запросов вместо одного

```bug pg-q-132
Страница показывает 50 гостей и делает 51 запрос.
---
const guests = await db.query('SELECT id, name FROM guests LIMIT 50');
for (const guest of guests) {
    guest.orders = await db.query('SELECT * FROM orders WHERE guest_id = $1', [guest.id]); <-
}
> Это **N+1**. Одного запроса хватит: `WHERE guest_id = ANY ($1)` со всеми номерами сразу, или `JOIN`.
```

```pairs pg-q-133
Причина и лекарство
много строк прочитано и выброшено = индекс под условие
далёкая страница через OFFSET = продолжить после последнего номера
запрос в цикле = один запрос с ANY или JOIN
функция вокруг колонки = индекс по выражению
план странный после загрузки данных = ANALYZE таблицы
> Последняя причина самая загадочная: база выбирает план по статистике, а статистика устарела.
```

```work
Точное число строк стоит дорого
«Найдено 1 283 911 результатов» под поиском означает, что база посчитала их все, каждый раз. `count(*)` в PostgreSQL проходит по строкам или индексу целиком. Поэтому большие сайты пишут «больше 1000» или просто показывают кнопку «Ещё». Примерное число есть бесплатно: колонка `reltuples` в `pg_class`.
```

## Что запомнить

- Вместо `OFFSET` продолжай после последнего ключа.
- Запрос внутри цикла это N+1.
- После большой загрузки данных нужен `ANALYZE`.
