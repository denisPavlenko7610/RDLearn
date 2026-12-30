# Записать или обновить: ON CONFLICT и MERGE

Пришла поставка. Чай на складе уже есть, кофе ещё нет. «Если есть, прибавь, если нет, создай» это самая частая пара действий, и в два шага она ломается под нагрузкой.

## Архив Горизонта

Рен принимал поставку: шёл смотреть, есть ли чай, возвращался, записывал. Пока он ходил, Тимур делал то же самое. К вечеру на складе числились два чая, и оба спорили, кто настоящий.

```postgres database
CREATE TABLE stock (
    item text PRIMARY KEY,
    amount int NOT NULL,
    updated date NOT NULL DEFAULT '2092-04-01'
);
INSERT INTO stock (item, amount) VALUES ('чай', 10), ('печенье', 4);
CREATE TABLE delivery (
    item text PRIMARY KEY,
    amount int NOT NULL
);
INSERT INTO delivery VALUES ('чай', 5), ('кофе', 7), ('печенье', -4);
```

## INSERT … ON CONFLICT

```postgres run
INSERT INTO stock (item, amount)
VALUES ('чай', 5), ('кофе', 7)
ON CONFLICT (item) DO UPDATE
SET amount = stock.amount + EXCLUDED.amount
RETURNING item, amount;
```

```text output
item | amount
чай | 15
кофе | 7
```

- **`ON CONFLICT (item)`**: если строка с таким `item` уже есть.
- **`EXCLUDED`**: строка, которую пытались вставить.
- `DO NOTHING` вместо `DO UPDATE` просто пропустит повтор.

Это называют **upsert**. Команда неделимая: двое с одним чаем выстроятся в очередь.

```quiz pg-q-041
Что нужно, чтобы `ON CONFLICT (item)` заработал?
- [x] Уникальный индекс или первичный ключ на `item`
- [ ] Обычный индекс на `item`
- [ ] Ничего, работает всегда
> Без уникальности слово «конфликт» не имеет смысла: повторы разрешены.
```

## Что было и что стало

С версии 18 `RETURNING` показывает обе стороны: **`old`** и **`new`**.

```postgres run
UPDATE stock
SET amount = amount + 5
WHERE item = 'чай'
RETURNING item, old.amount AS was, new.amount AS now;
```

```text output
item | was | now
чай | 10 | 15
```

## MERGE: целая таблица за раз

**`MERGE`** сверяет две таблицы и для каждой пары решает, что делать.

```walk
MERGE INTO stock AS s
USING delivery AS d ON d.item = s.item
WHEN MATCHED AND s.amount + d.amount <= 0 THEN
    DELETE
WHEN MATCHED THEN
    UPDATE SET amount = s.amount + d.amount
WHEN NOT MATCHED THEN
    INSERT (item, amount) VALUES (d.item, d.amount)
RETURNING merge_action(), coalesce(new.item, old.item) AS item;
---
Куда пишем и с чем сверяем. Пары ищут по условию после `ON`.
> 1-2
Товар есть, но после поставки стал нулём: строка не нужна. Первое подходящее правило побеждает, поэтому оно стоит выше.
> 3-4
Товар есть: прибавляем.
> 5-6
На складе такого нет: добавляем.
> 7-8
Показать, что сделано с каждой строкой.
> 9
```

```postgres run
MERGE INTO stock AS s
USING delivery AS d ON d.item = s.item
WHEN MATCHED AND s.amount + d.amount <= 0 THEN
    DELETE
WHEN MATCHED THEN
    UPDATE SET amount = s.amount + d.amount
WHEN NOT MATCHED THEN
    INSERT (item, amount) VALUES (d.item, d.amount);

SELECT item, amount FROM stock ORDER BY item;
```

```text output
item | amount
кофе | 7
чай | 15
```

```work
Повторный запрос не должен списать дважды
Телефон отправил заказ, связь пропала, телефон отправил ещё раз. Чтобы не создать два заказа, запрос несёт свой номер, а в таблице на нём стоит уникальность. `INSERT … ON CONFLICT DO NOTHING` второй раз ничего не запишет. Это называют идемпотентностью, и спрашивают о ней почти на каждом собеседовании по бэкенду.
```

## Что запомнить

- `ON CONFLICT DO UPDATE` это «создай или обнови» одной командой.
- `EXCLUDED` это то, что пытались вставить.
- `MERGE` для сверки двух таблиц, `RETURNING old.x, new.x` для журнала.
