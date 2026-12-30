# Типы: деньги, время и точность

Тип колонки это обещание: что в ней лежит и что с этим можно делать. Неудачный тип потом меняют ночью и с кофе.

## Архив Горизонта

Вера сверяла кассу, и одна копейка не сходилась. Искали неделю. Копейка сидела в числе `0.1`, которое на самом деле было `0.1000000000000000055`. Вера выписала ей штраф. Копейку.

```postgres database
CREATE TABLE products (
    id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name text NOT NULL,
    price numeric(10, 2) NOT NULL,
    added timestamptz NOT NULL
);
INSERT INTO products (name, price, added) VALUES
    ('Чай', 80.10, '2092-04-01 09:00+00'),
    ('Печенье', 45.20, '2092-04-01 21:30+00'),
    ('Лампа', 1200.00, '2092-04-02 08:15+00');
```

## Деньги: только numeric

```postgres run
SELECT 0.1::float8 + 0.2::float8 AS float_sum,
       0.1::numeric + 0.2::numeric AS numeric_sum;

SELECT sum(price) AS total, round(avg(price), 2) AS average
FROM products;
```

```text output
float_sum | numeric_sum
0.30000000000000004 | 0.3

total | average
1325.30 | 441.77
```

- **`numeric(10, 2)`** хранит число точно: десять цифр, две после запятой.
- **`float8`** хранит приблизительно. Хорош для координат и температур, для денег никогда.
- Две черты двоеточий, **`::`**, переводят значение в другой тип.

## Время: только timestamptz

**`timestamptz`** хранит момент, один для всей планеты. Показывает его в часовом поясе сеанса. Обычный `timestamp` пояс забывает, и через полгода никто не знает, чьи это были девять утра.

```postgres run
SET timezone = 'UTC';
SELECT name, added FROM products WHERE id = 2;

SET timezone = 'Asia/Tokyo';
SELECT name, added FROM products WHERE id = 2;
```

```text output
name | added
Печенье | 2092-04-01 21:30:00+00

name | added
Печенье | 2092-04-02 06:30:00+09
```

Момент тот же, а день в Токио уже следующий. Поэтому «продажи за 1 апреля» зависят от того, где кончается твой день.

```postgres run
SELECT (added AT TIME ZONE 'Asia/Tokyo')::date AS day, count(*)
FROM products
GROUP BY day
ORDER BY day;
```

```text output
day | count
2092-04-01 | 1
2092-04-02 | 2
```

```pairs pg-q-021
Какой тип выбрать?
цена товара = numeric(10, 2)
момент заказа = timestamptz
день рождения = date
любой текст = text
> `varchar(255)` в PostgreSQL не быстрее, чем `text`. Длину ограничивают, только если так требует правило.
```

```quiz pg-q-022
Что вернёт `7 / 2` в PostgreSQL?
- [ ] 3.5
- [x] 3
- [ ] Ошибку
> Целое на целое даёт целое. Нужна дробь, приведи одно: `7 / 2.0` или `7::numeric / 2`.
```

```work
Номер: bigint или uuid
Для ключа берут `bigint` или `uuid`. Обычный `int` кончается на двух миллиардах, и в живых системах это уже случалось. `uuid` удобен, когда номер придумывают до записи в базу или показывают снаружи: по нему не посчитать, сколько у тебя заказов. С версии 18 есть `uuidv7()`: такие номера растут по времени и не портят индекс, как случайные.
```

## Что запомнить

- Деньги в `numeric`, момент в `timestamptz`, текст в `text`.
- `::тип` переводит значение.
- Целое делится нацело.
