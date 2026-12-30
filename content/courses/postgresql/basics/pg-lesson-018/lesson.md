# Права: кто что видит

Программа обычно ходит в базу под одним именем, и часто это имя может всё, включая `DROP TABLE`. Одна ошибка в коде, и таблицы нет. Права это последняя дверь, когда остальные забыли закрыть.

## Архив Горизонта

Ключ от всех дверей станции висел на гвозде с табличкой «Не брать». Его брали все. Дельта сделала каждому свой ключ, а на гвоздь повесила новую табличку: «Здесь был ключ. Спасибо».

```postgres database
CREATE TABLE diary (
    id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    owner text NOT NULL,
    body text NOT NULL,
    secret boolean NOT NULL DEFAULT false
);
INSERT INTO diary (owner, body, secret) VALUES
    ('mira', 'Чай удался', false),
    ('mira', 'Торт для Рена на пятницу', true),
    ('ren', 'Болт нашёлся в кармане', false),
    ('ren', 'Болт опять пропал', true);
CREATE ROLE station;
GRANT SELECT, INSERT ON diary TO station;
```

## Роль и права

```postgres crash
SET ROLE station;

SELECT id, body FROM diary WHERE id = 1;
DELETE FROM diary;
```

- **`CREATE ROLE`** заводит роль. Пользователь это роль, которой можно входить.
- **`GRANT`** даёт право, **`REVOKE`** забирает.
- Роли `station` разрешили читать и добавлять. Удалять ей не дали, и база отказала.

## Права на строки: RLS

Роль видит таблицу целиком, а нужно только своё. Обычно пишут `WHERE owner = …` в каждом запросе. Забыл один раз, и чужие дневники утекли. **RLS**, защита на уровне строк, добавляет это условие сама.

```walk #1
ALTER TABLE diary ENABLE ROW LEVEL SECURITY;

CREATE POLICY own_pages ON diary
USING (owner = current_setting('app.guest', true))
WITH CHECK (owner = current_setting('app.guest', true));

SET ROLE station;
SET app.guest = 'mira';
SELECT body FROM diary;
---
Включаем защиту. Пока правил нет, роль не увидит ни одной строки.
> 1
`USING` решает, какие строки видно и можно менять.
> 3-4
`WITH CHECK` решает, какие строки можно записать. Без него Мира писала бы от имени Рена.
> 5
Программа говорит, кто сейчас работает. В жизни это `SET LOCAL` внутри транзакции.
> 7-8
Условия в запросе нет, а чужого в ответе не будет.
> 9
```

```postgres run
ALTER TABLE diary ENABLE ROW LEVEL SECURITY;

CREATE POLICY own_pages ON diary
USING (owner = current_setting('app.guest', true))
WITH CHECK (owner = current_setting('app.guest', true));

SET ROLE station;
SET app.guest = 'mira';
SELECT body FROM diary ORDER BY id;

SET app.guest = 'ren';
SELECT count(*) FROM diary;
```

```text output
body
Чай удался
Торт для Рена на пятницу

count
2
```

```quiz pg-q-182
Политика стоит, а программа всё равно видит все строки. Почему?
- [x] Она входит как владелец таблицы или суперпользователь, на них RLS не действует
- [ ] Политика начинает работать после перезапуска
- [ ] RLS не работает с `SELECT`
> Поэтому программе дают отдельную роль без лишних прав. Владельцу правила можно навязать через `FORCE ROW LEVEL SECURITY`.
```

## Текст запроса и данные едут отдельно

```bug pg-q-183
Гость назвался `x' OR '1'='1` и прочитал все дневники.
---
const text = `SELECT body FROM diary WHERE owner = '${guest}'`; <-
await db.query(text);
> Это **SQL-инъекция**: данные стали частью команды. Нужны параметры: `db.query('SELECT body FROM diary WHERE owner = $1', [guest])`.
```

```postgres run
PREPARE pages (text) AS SELECT count(*) FROM diary WHERE owner = $1;

EXECUTE pages ('mira');
EXECUTE pages ('x'' OR ''1''=''1');
```

```text output
count
2

count
0
```

Параметр остался просто странным именем, под которым никто не живёт.

```work
Три роли вместо одной
Обычный набор: владелец таблиц, под которым идут миграции; роль программы, которая умеет читать и писать строки, но не менять таблицы; роль только для чтения, для отчётов и людей. В Supabase пошли дальше: браузер ходит в базу почти напрямую, и защищает данные только RLS. Забытая политика там это открытая дверь в интернет.
```

## Что запомнить

- Программе своя роль, без права удалять таблицы.
- RLS добавляет условие к каждому запросу сам.
- Данные передавай параметрами, никогда не склеивай с текстом.
