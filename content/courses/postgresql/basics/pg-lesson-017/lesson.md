# Представления, функции и триггеры

Один и тот же запрос из десяти строк лежит в пяти местах программы. В одном его поправили, в четырёх забыли. База умеет хранить запросы под именем и выполнять код в ответ на изменения.

## Архив Горизонта

Рен повесил на дверь склада колокольчик: открыли, звякнуло, записал. Потом повесил колокольчик на колокольчик. К обеду звенело всё. Мира сняла второй и сказала, что один триггер это порядок, а два это оркестр.

```postgres database
CREATE TABLE dishes (
    id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name text NOT NULL,
    price int NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT '2092-04-01 08:00+00'
);
CREATE TABLE sold (
    dish_id int NOT NULL REFERENCES dishes (id),
    amount int NOT NULL,
    day date NOT NULL
);
CREATE TABLE price_log (
    dish_id int NOT NULL,
    was int NOT NULL,
    now int NOT NULL
);
INSERT INTO dishes (name, price) VALUES ('Чай', 80), ('Суп', 210), ('Пирог', 150);
INSERT INTO sold VALUES (1, 10, '2092-04-01'), (2, 3, '2092-04-01'), (1, 4, '2092-04-02');
```

## Представление: запрос с именем

```postgres run
CREATE VIEW income AS
SELECT d.name, sum(s.amount * d.price) AS total
FROM sold AS s
JOIN dishes AS d ON d.id = s.dish_id
GROUP BY d.name;

SELECT * FROM income ORDER BY total DESC;
```

```text output
name | total
Чай | 1120
Суп | 630
```

**`VIEW`** данных не хранит: каждый раз выполняется запрос внутри. **`MATERIALIZED VIEW`** хранит готовый ответ и обновляется по команде `REFRESH`. Им ускоряют тяжёлые отчёты, где вчерашние числа годятся.

## Функция

```postgres run
CREATE FUNCTION with_discount(price int, percent int DEFAULT 10) RETURNS int
LANGUAGE sql IMMUTABLE
RETURN price - price * percent / 100;

SELECT name, with_discount(price) AS usual, with_discount(price, 50) AS friday
FROM dishes
ORDER BY id;
```

```text output
name | usual | friday
Чай | 72 | 40
Суп | 189 | 105
Пирог | 135 | 75
```

**`IMMUTABLE`** обещает: одинаковый вход, одинаковый ответ. Такую функцию можно поставить в индекс.

## Триггер: код на событие

```walk #1
CREATE FUNCTION log_price() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO price_log VALUES (new.id, old.price, new.price);
    RETURN new;
END;
$$;

CREATE TRIGGER on_price
AFTER UPDATE OF price ON dishes
FOR EACH ROW
WHEN (old.price IS DISTINCT FROM new.price)
EXECUTE FUNCTION log_price();
---
Функция для триггера возвращает особый тип `trigger`. Два доллара это кавычки, внутри которых можно писать что угодно.
> 1
`old` это строка до изменения, `new` после.
> 3
Когда звать: после изменения колонки `price`.
> 8-9
Для каждой строки, но только если цена правда другая. Без этого условия журнал заполнится пустыми записями.
> 10-11
```

```postgres run
CREATE FUNCTION log_price() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO price_log VALUES (new.id, old.price, new.price);
    RETURN new;
END;
$$;

CREATE TRIGGER on_price
AFTER UPDATE OF price ON dishes
FOR EACH ROW
WHEN (old.price IS DISTINCT FROM new.price)
EXECUTE FUNCTION log_price();

UPDATE dishes SET price = 90 WHERE id = 1;
UPDATE dishes SET price = price;

SELECT * FROM price_log;
```

```text output
dish_id | was | now
1 | 80 | 90
```

```quiz pg-q-172
Какую работу стоит отдать триггеру?
- [x] Записать, кто и когда поменял цену
- [ ] Отправить письмо покупателю
- [ ] Посчитать скидку по правилам отдела продаж
> Журнал и отметка времени касаются самих данных. Письмо и правила живут в программе, где их видно и можно проверить.
```

```work
Сколько логики держать в базе
Триггеры невидимы: читаешь код программы и не понимаешь, откуда взялась запись. Поэтому обычно договариваются так: ограничения, `updated_at` и журнал в базе, правила бизнеса в коде. В больших банках бывает наоборот, вся логика в функциях базы. На собеседовании хороший ответ не «триггеры плохие», а «вот что я им доверю и почему».
```

## Что запомнить

- `VIEW` это имя для запроса, `MATERIALIZED VIEW` хранит ответ.
- В триггере `old` и `new` это строка до и после.
- Триггеру отдают журнал и отметки, не бизнес-правила.
