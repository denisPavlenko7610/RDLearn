# Последняя запись каждого

«Покажи последний заказ каждого гостя» это вопрос, который задают на работе каждую неделю и почти на каждом собеседовании. В PostgreSQL на него есть короткий ответ.

## Архив Горизонта

Мира решила встречать гостей словами «вам как в прошлый раз?». Первый гость растрогался. Второй в прошлый раз отравился.

```postgres database
CREATE TABLE guests (
    id int PRIMARY KEY,
    name text NOT NULL
);
CREATE TABLE orders (
    id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    guest_id int NOT NULL REFERENCES guests (id),
    dish text NOT NULL,
    price int NOT NULL,
    status text NOT NULL,
    day date NOT NULL
);
INSERT INTO guests VALUES (1, 'Мира'), (2, 'Рен'), (3, 'Дельта');
INSERT INTO orders (guest_id, dish, price, status, day) VALUES
    (1, 'чай', 80, 'paid', '2092-04-01'),
    (1, 'пирог', 150, 'paid', '2092-04-03'),
    (2, 'суп', 210, 'cancelled', '2092-04-01'),
    (2, 'чай', 80, 'paid', '2092-04-02'),
    (1, 'суп', 210, 'paid', '2092-04-05');
```

## DISTINCT ON

```postgres run
SELECT DISTINCT ON (guest_id) guest_id, dish, day
FROM orders
ORDER BY guest_id, day DESC;
```

```text output
guest_id | dish | day
1 | суп | 2092-04-05
2 | чай | 2092-04-02
```

**`DISTINCT ON (guest_id)`** оставляет первую строку каждой группы. Какая строка первая, решает `ORDER BY`: сначала группа, потом «самое нужное сверху».

```bug pg-q-051
Хотели последний заказ каждого гостя, пришёл случайный.
---
SELECT DISTINCT ON (guest_id) guest_id, dish, day
FROM orders
ORDER BY guest_id; <-
> Внутри группы порядок не задан, и база отдаёт любую строку. Нужно `ORDER BY guest_id, day DESC`.
```

## FILTER: несколько счётчиков в одном запросе

```postgres run
SELECT guest_id,
       count(*) AS orders,
       count(*) FILTER (WHERE status = 'cancelled') AS cancelled,
       sum(price) FILTER (WHERE status = 'paid') AS paid
FROM orders
GROUP BY guest_id
ORDER BY guest_id;
```

```text output
guest_id | orders | cancelled | paid
1 | 3 | 0 | 440
2 | 2 | 1 | 80
```

**`FILTER`** ограничивает один подсчёт, а не весь запрос. `WHERE` убрал бы отменённые заказы отовсюду.

## LATERAL: подзапрос, который видит строку слева

Нужны два последних заказа каждого гостя, и гости без заказов тоже. `DISTINCT ON` даёт только один.

```postgres run
SELECT g.name, o.dish, o.day
FROM guests AS g
LEFT JOIN LATERAL (
    SELECT dish, day
    FROM orders
    WHERE guest_id = g.id
    ORDER BY day DESC
    LIMIT 2
) AS o ON true
ORDER BY g.id, o.day DESC;
```

```text output
name | dish | day
Мира | суп | 2092-04-05
Мира | пирог | 2092-04-03
Рен | чай | 2092-04-02
Рен | суп | 2092-04-01
Дельта | NULL | NULL
```

**`LATERAL`** выполняет подзапрос для каждого гостя заново. Обычный подзапрос в `FROM` не знает, кто такой `g`.

```quiz pg-q-052
Дельта ничего не заказывала, но в ответе есть. Почему?
- [x] `LEFT JOIN` оставил строку слева, а справа поставил `NULL`
- [ ] `LATERAL` всегда возвращает хотя бы одну строку
- [ ] Это ошибка в данных
> С `CROSS JOIN LATERAL` Дельта пропала бы.
```

```work
Три способа, один ответ
На собеседовании «последний заказ каждого» решают через `row_number()`, через `LATERAL` или через `DISTINCT ON`. Первый способ понимает любая база. Второй быстрее всех, когда гостей мало, заказов миллионы и есть индекс `(guest_id, day)`: для каждого гостя читается ровно одна строка. Назови два способа и скажи, когда какой, и вопрос закрыт.
```

## Что запомнить

- `DISTINCT ON (группа)` + `ORDER BY группа, важное DESC`.
- `FILTER (WHERE …)` считает по условию.
- `LATERAL` это «для каждой строки слева выполни вот это».
