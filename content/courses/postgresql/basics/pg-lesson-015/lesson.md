# Потерянное обновление и уровни изоляции

Двое одновременно прочитали счёт, посчитали и записали. Одна запись исчезла. Ошибок нет, логи чистые, денег меньше. Эту поломку называют **потерянным обновлением**.

## Архив Горизонта

Сэм и Тимур одновременно увидели: печенья десять. Каждый взял одно и записал «девять». Печений восемь, а в журнале девять. Тридцать дней искали призрака, который ест печенье.

```postgres database
CREATE TABLE accounts (
    name text PRIMARY KEY,
    coins int NOT NULL CHECK (coins >= 0),
    version int NOT NULL DEFAULT 1
);
INSERT INTO accounts (name, coins) VALUES ('Мира', 100), ('Рен', 50), ('Кай', 0);
```

## Как теряется запись

```diagram #1
Сэм <actor> | снимает 10
База <step> | у Миры 100 | PostgreSQL
Тимур <actor> | снимает 20
---
Сэм -> База: читает и пишет
Тимур -> База: читает и пишет
---
1. Сэм > База: SELECT, увидел 100
2. Тимур > База: SELECT, тоже увидел 100
3. Сэм > База: UPDATE, записал 90
4. Тимур > База: UPDATE, записал 80, работа Сэма стёрта
5. База: сняли 30, а убавилось только 20
> Беда в том, что число посчитали в программе по старым данным.
```

## Три защиты

Первая и лучшая: считать внутри `UPDATE`.

```postgres run
UPDATE accounts
SET coins = coins - 10
WHERE name = 'Мира' AND coins >= 10
RETURNING coins;
```

```text output
coins
90
```

Вторая: занять строку при чтении, **`SELECT … FOR UPDATE`**. Остальные подождут. О ней следующий урок.

Третья: **оптимистичная блокировка**. Запомнить номер версии и записать, только если он не изменился.

```postgres run
UPDATE accounts
SET coins = 80, version = version + 1
WHERE name = 'Мира' AND version = 1
RETURNING version;

UPDATE accounts
SET coins = 70, version = version + 1
WHERE name = 'Мира' AND version = 1
RETURNING version;
```

```text output
version
2

version
```

Вторая запись никого не нашла. Программа видит ноль строк и знает: кто-то успел раньше, надо перечитать.

## Уровни изоляции

```pairs pg-q-152
Что обещает уровень?
READ COMMITTED = каждая команда видит всё, что записано к её началу
REPEATABLE READ = вся транзакция видит один снимок
SERIALIZABLE = итог такой, будто все шли по очереди
> По умолчанию стоит первый. Два других могут ответить ошибкой `40001`, тогда транзакцию просто повторяют.
```

```postgres run
BEGIN ISOLATION LEVEL REPEATABLE READ;
SHOW transaction_isolation;
SELECT sum(coins) FROM accounts;
COMMIT;
```

```text output
transaction_isolation
repeatable read

sum
150
```

```quiz pg-q-153
Отчёт делает пять запросов подряд, и числа должны сходиться между собой. Что выбрать?
- [ ] READ COMMITTED
- [x] REPEATABLE READ
- [ ] Заблокировать все таблицы
> Один снимок на все пять запросов. Чужие записи посередине не попадут, и никто никого не ждёт.
```

```bug pg-q-154
Где здесь теряется запись?
---
const { coins } = await getAccount('Мира');
if (coins < price) throw new Error('Не хватает');
await db.query('UPDATE accounts SET coins = $1 WHERE name = $2', [coins - price, 'Мира']); <-
> Число посчитано по старому чтению. Нужно `SET coins = coins - $1 WHERE name = $2 AND coins >= $1` и проверка, что строка нашлась.
```

```work
Ответ, который ждут на собеседовании
«Два пользователя покупают последний товар одновременно. Что делать?» Ответ: один `UPDATE stock SET amount = amount - 1 WHERE id = $1 AND amount > 0`, потом смотрю на число изменённых строк. Ноль значит, что товар кончился. Без очередей, без блокировок в памяти программы: серверов несколько, а база одна.
```

## Что запомнить

- Прочитал, посчитал в программе, записал: здесь теряется обновление.
- Считай внутри `UPDATE` и проверяй число строк.
- Для согласованного отчёта хватит `REPEATABLE READ`.
