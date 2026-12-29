# Оконные функции

`GROUP BY` складывает строки в одну. А если нужны **и строки, и итог рядом**? Для этого есть окно.

## Архив Горизонта

Сэм хочет видеть каждый чек и сколько всего накопилось к этому часу. Раньше приходилось выбирать: либо чеки, либо сумма. Он выбирал пирог.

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

## OVER: смотреть вокруг

```sql run
SELECT id, guest, price,
    sum(price) OVER (PARTITION BY guest) AS guest_total,
    sum(price) OVER (ORDER BY id) AS running
FROM orders
ORDER BY id;
```

```text output
id | guest | price | guest_total | running
1 | Кай | 8 | 15 | 8
2 | Рен | 5 | 18 | 13
3 | Кай | 5 | 15 | 18
4 | Мира | 2 | 2 | 20
5 | Рен | 8 | 18 | 28
6 | Кай | 2 | 15 | 30
7 | Рен | 5 | 18 | 35
```

Строк осталось столько же. **`OVER (…)`** говорит, на какие строки смотреть:

- **`PARTITION BY guest`**: только на заказы того же гостя;
- **`ORDER BY id`**: от начала до этой строки, получается нарастающий итог.

```pairs
Что посчитает?
row_number() = 1, 2, 3 без повторов
rank() = Места с пропуском: 1, 2, 2, 4
dense_rank() = Места без пропуска: 1, 2, 2, 3
lag(price) = Значение из предыдущей строки
> `lead` смотрит на следующую. Всем им нужен `ORDER BY` внутри `OVER`.
```

```predict sql-q-161
Цены 8, 8, 5. Какие места?
---
SELECT price, rank() OVER (ORDER BY price DESC) AS place, dense_rank() OVER (ORDER BY price DESC) AS level
FROM orders
WHERE id IN (1, 2, 5);
= price | place | level
= 8 | 1 | 1
= 8 | 1 | 1
= 5 | 3 | 2
> Две восьмёрки делят первое место. `rank` после них ставит третье, `dense_rank` второе.
```

## Лучшие в каждой группе

Самая частая задача на окна: по одному лучшему в каждой группе.

```sql run
WITH numbered AS (
    SELECT guest, dish, price,
        row_number() OVER (PARTITION BY guest ORDER BY price DESC, id) AS n
    FROM orders
)
SELECT guest, dish, price
FROM numbered
WHERE n = 1
ORDER BY guest;
```

```text output
guest | dish | price
Кай | уха | 8
Мира | чай | 2
Рен | уха | 8
```

```quiz sql-q-162
Зачем здесь `WITH`? Почему не написать `WHERE n = 1` сразу?
- [x] Окна считаются после `WHERE`, и `n` там ещё нет
- [ ] Так быстрее
- [ ] `row_number` работает только внутри `WITH`
> Порядок: `FROM`, `WHERE`, `GROUP BY`, `HAVING`, окна, `ORDER BY`.
```

## Сравнить с соседом

```sql run
SELECT day, sum(price) AS total,
    sum(price) - lag(sum(price)) OVER (ORDER BY day) AS change
FROM orders
GROUP BY day;
```

```text output
day | total | change
2291-03-01 | 13 | NULL
2291-03-02 | 15 | 2
2291-03-03 | 2 | -13
2291-03-04 | 5 | 3
```

Сначала сгруппировали по дням, потом окно сравнило каждый день с предыдущим. У первого дня соседа нет, поэтому `NULL`.

```bug
Хотели номер заказа у каждого гостя, а номера сквозные. Чего не хватает?
---
SELECT guest, id,
    row_number() OVER (ORDER BY id) AS n <-
FROM orders;
> Нет `PARTITION BY guest`: окно смотрит на всю таблицу сразу.
```

```work
Ничьи в нарастающем итоге
`sum(price) OVER (ORDER BY day)` при двух заказах в один день покажет у обоих **одинаковый** итог: по умолчанию окно берёт все равные строки разом. Нужен итог строка за строкой, добавь в порядок неповторимую колонку или напиши `ROWS UNBOUNDED PRECEDING`. На этом ловят даже опытных.
```

## Что запомнить

- Окно считает итог, но строки не склеивает.
- `PARTITION BY` делит на группы, `ORDER BY` задаёт порядок внутри.
- Лучший в группе: `row_number()` в шаге `WITH`, потом `WHERE n = 1`.
