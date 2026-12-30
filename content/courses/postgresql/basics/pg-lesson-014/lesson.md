# Транзакция и версии строк

Пока Рен переводит монеты, Мира смотрит на счёт. Она не ждёт Рена и не видит половину перевода. Как это возможно? База не меняет строку, а пишет рядом новую.

## Архив Горизонта

В журнале станции запрещено стирать. Новую запись делают ниже, старую зачёркивают. Кто открыл журнал утром, читает утренние записи. А Дельта раз в неделю вырезает зачёркнутое, и это лучший день недели.

```postgres database
CREATE TABLE accounts (
    name text PRIMARY KEY,
    coins int NOT NULL CHECK (coins >= 0),
    version int NOT NULL DEFAULT 1
);
INSERT INTO accounts (name, coins) VALUES ('Мира', 100), ('Рен', 50), ('Кай', 0);
```

## Каждый UPDATE пишет новую строку

```postgres run
SELECT ctid, name, coins FROM accounts WHERE name = 'Мира';

UPDATE accounts SET coins = 90 WHERE name = 'Мира';

SELECT ctid, name, coins FROM accounts WHERE name = 'Мира';
```

```text output
ctid | name | coins
(0,1) | Мира | 100

ctid | name | coins
(0,4) | Мира | 90
```

**`ctid`** это место строки на диске. После изменения оно другое: старая версия осталась лежать, новая встала рядом. Это называется **MVCC**, много версий одновременно.

```diagram #1
Мира <actor> | читает счёт
Таблица <step> | хранит версии строк | accounts
Рен <actor> | переводит монеты
---
Мира -> Таблица: видит снимок
Рен -> Таблица: пишет новую версию
---
1. Рен > Таблица: BEGIN и новая версия строки, 90 монет
2. Мира > Таблица: читает и видит старую версию, 100
3. Рен > Таблица: COMMIT, новая версия стала видна всем
4. Мира > Таблица: читает ещё раз и видит 90
5. Таблица: старая версия больше никому не нужна, её уберёт VACUUM
> Мира ни разу не ждала. Читатель не мешает писателю, писатель не мешает читателю.
```

## Откатить часть: SAVEPOINT

```postgres run
BEGIN;
UPDATE accounts SET coins = coins - 10 WHERE name = 'Мира';

SAVEPOINT gift;
UPDATE accounts SET coins = coins + 1000 WHERE name = 'Кай';
ROLLBACK TO gift;

UPDATE accounts SET coins = coins + 10 WHERE name = 'Рен';
COMMIT;

SELECT name, coins FROM accounts ORDER BY name;
```

```text output
name | coins
Кай | 0
Мира | 90
Рен | 60
```

В PostgreSQL ошибка внутри транзакции ломает её целиком: любая следующая команда ответит отказом, пока не сделаешь `ROLLBACK`. **`SAVEPOINT`** даёт точку, к которой можно вернуться.

```compare sql
BEGIN; UPDATE …; UPDATE …; COMMIT;
=== csharp
await using var tx = await connection.BeginTransactionAsync(); /* команды */ await tx.CommitAsync();
> Вышел из блока без `CommitAsync`, и транзакция откатится сама. В Entity Framework один `SaveChanges` уже транзакция.
=== python
with conn.transaction():
    conn.execute(debit)
    conn.execute(credit)
> В psycopg 3 блок `with` делает `COMMIT` в конце и `ROLLBACK` при исключении.
=== javascript typescript
await client.query('BEGIN'); /* команды на том же client */ await client.query('COMMIT');
> Нужен один `client` из пула, а не сам `pool`: пул раздаёт запросы разным соединениям, и транзакция рассыплется.
=== java
connection.setAutoCommit(false); /* команды */ connection.commit();
> В Spring то же делает `@Transactional`. Осторожно: по умолчанию проверяемое исключение откат не вызывает.
=== kotlin
transaction { debit(); credit() }
> Так в библиотеке Exposed. Исключение внутри блока откатит всё.
=== swift
try await connection.withTransaction(logger: log) { tx in try await tx.query(debit, logger: log) }
> В PostgresNIO выход из блока без ошибки это `COMMIT`.
=== php
$pdo->beginTransaction(); /* команды */ $pdo->commit();
> В `catch` вызови `rollBack()`. В Laravel всё это прячет `DB::transaction(fn() => …)`.
=== go
tx, _ := db.BeginTx(ctx, nil); defer tx.Rollback(); /* команды через tx */ tx.Commit()
> `Rollback` после удачного `Commit` ничего не делает, поэтому его спокойно ставят в `defer`.
=== rust
let mut tx = pool.begin().await?; /* команды через &mut *tx */ tx.commit().await?;
> В `sqlx` забытый `commit` означает откат: он происходит, когда `tx` уходит из области видимости.
=== cpp c
pqxx::work tx{conn}; tx.exec(debit); tx.commit();
> В libpqxx объект `work` без `commit` откатится в деструкторе.
```

```quiz pg-q-142
Программа открыла транзакцию, изменила строку и на час ушла ждать ответ чужого сервиса. Чем это плохо?
- [x] Строка занята, а старые версии во всей базе никто не может убрать
- [ ] Ничем: это всего одна строка
- [ ] Другие не смогут читать эту таблицу
> Пока транзакция жива, `VACUUM` не знает, что ещё понадобится, и мусор растёт. Транзакции делают короткими, а чужие сервисы зовут снаружи.
```

```work
idle in transaction
Самая частая причина ночного звонка: соединение в состоянии `idle in transaction`. Программа сделала `BEGIN` и забыла закончить. Ищут такие в `pg_stat_activity`, а чтобы не искать, ставят предел: `idle_in_transaction_session_timeout = '30s'`. После него база сама закроет забытое.
```

## Что запомнить

- `UPDATE` пишет новую версию строки, старая остаётся до `VACUUM`.
- Читатели и писатели не ждут друг друга.
- Транзакции короткие, `SAVEPOINT` для отката части.
