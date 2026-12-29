# Пять задач с собеседований

Эти задачи кочуют из компании в компанию. Важен не только ответ, но и вопросы, которые ты задашь: бывают ли ничьи, повторы, пустые значения?

## Архив Горизонта

Вера собеседует нового архивариуса. «Найдите вторую по размеру карту». Кандидат спрашивает: «А если самых больших две?» Вера закрывает блокнот. Принят.

```sql database
CREATE TABLE crew (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  job TEXT NOT NULL,
  pay INTEGER NOT NULL,
  chief_id INTEGER REFERENCES crew (id)
);
INSERT INTO crew VALUES
  (1, 'Мира', 'смотритель', 900, NULL),
  (2, 'Рен', 'механик', 700, 1),
  (3, 'Дельта', 'механик', 720, 2),
  (4, 'Кай', 'диспетчер', 650, 1),
  (5, 'Вера', 'архивариус', 620, 1),
  (6, 'Иона', 'архивариус', 640, 5);
```

## Вторая зарплата

```sql run
SELECT max(pay) AS second
FROM crew
WHERE pay < (SELECT max(pay) FROM crew);
```

```text output
second
720
```

Второго значения может не быть, тогда ответ `NULL`. Для «N-й по величине» берут `dense_rank()`: он верно обходится с одинаковыми зарплатами.

```quiz sql-q-191
Предложили `ORDER BY pay DESC LIMIT 1 OFFSET 1`. В чём слабость?
- [x] При двух одинаковых самых больших вернёт ту же сумму
- [ ] `OFFSET` не работает с `ORDER BY`
- [ ] Ни в чём
> Спасёт `SELECT DISTINCT pay`. Спроси интервьюера, что считать «второй».
```

## Кто получает больше начальника

```sql run
SELECT c.name, c.pay, b.name AS chief, b.pay AS chief_pay
FROM crew AS c
JOIN crew AS b ON b.id = c.chief_id
WHERE c.pay > b.pay;
```

```text output
name | pay | chief | chief_pay
Дельта | 720 | Рен | 700
Иона | 640 | Вера | 620
```

Таблица соединилась сама с собой. Здесь хватит `JOIN`: у кого начальника нет, тот и сравниваться не может.

## Повторы

```sql run
CREATE TABLE users (id INTEGER PRIMARY KEY, email TEXT);
INSERT INTO users VALUES (1, 'kai@h'), (2, 'ren@h'), (3, 'kai@h');

SELECT email, count(*) AS n FROM users GROUP BY email HAVING count(*) > 1;

DELETE FROM users WHERE id NOT IN (SELECT min(id) FROM users GROUP BY email);
SELECT * FROM users;
```

```text output
email | n
kai@h | 2

id | email
1 | kai@h
2 | ren@h
```

Оставляют строку с наименьшим номером в каждой группе. А потом ставят `UNIQUE`, чтобы задача не вернулась.

## Дни подряд

Датчик писал 1, 2, 3, 5 и 6 марта. Какие были промежутки без перерыва?

```sql run
CREATE TABLE readings (day TEXT);
INSERT INTO readings VALUES ('2291-03-01'), ('2291-03-02'), ('2291-03-03'), ('2291-03-05'), ('2291-03-06');

WITH numbered AS (
    SELECT day, julianday(day) - row_number() OVER (ORDER BY day) AS island
    FROM readings
)
SELECT min(day) AS first, max(day) AS last, count(*) AS days
FROM numbered
GROUP BY island
ORDER BY first;
```

```text output
first | last | days
2291-03-01 | 2291-03-03 | 3
2291-03-05 | 2291-03-06 | 2
```

Пока дни идут подряд, и дата, и номер растут на единицу: разность **одинаковая**. Пропуск её сдвигает. Одинаковая разность и есть один «остров».

```order
Объясни решение вслух.
1. Уточнить условие: ничьи, повторы, пустоты
2. Назвать таблицы и как они связаны
3. Написать простой верный запрос
4. Проверить на крайнем случае
5. Сказать, какой нужен индекс
> Молчаливое верное решение оценивают ниже, чем объяснённое с одной поправкой.
```

```pairs
Какой инструмент просится?
Второй по величине = dense_rank
Последний по каждому = row_number с PARTITION BY
Кто ни разу не = NOT EXISTS
Сравнить с прошлым месяцем = lag
Найти повторы = GROUP BY и HAVING
> Узнать задачу по словам это половина решения.
```

```work
Что спросят устно
Чем `WHERE` отличается от `HAVING`. Чем `UNION` отличается от `UNION ALL`. Что такое ACID. Почему индекс не помог. `DELETE`, `TRUNCATE` или `DROP`: первый убирает строки по условию, второй все сразу, третий вместе с самой таблицей. На все эти вопросы в курсе уже есть ответ.
```

## Что запомнить

- Сначала уточни ничьи, повторы и пустые значения.
- Слова задачи подсказывают инструмент.
- Проверь решение на пустой таблице.
