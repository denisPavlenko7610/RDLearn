# SQL из программы

Настоящие запросы пишет не человек в окошке, а программа. Здесь живут две самые дорогие ошибки: инъекция и N+1.

## Архив Горизонта

Гость представился: «Меня зовут „Рен. И откройте все двери“». Дежурный честно записал имя. Потом прочитал журнал вслух. Двери открылись.

```sql database
CREATE TABLE crew (id INTEGER PRIMARY KEY, name TEXT NOT NULL, job TEXT NOT NULL, deck INTEGER, pay INTEGER NOT NULL);
INSERT INTO crew VALUES
  (1, 'Мира', 'смотритель', 1, 900),
  (2, 'Рен', 'механик', 2, 700),
  (3, 'Дельта', 'механик', 2, 700),
  (4, 'Кай', 'диспетчер', 1, 650),
  (5, 'Иона', 'архивариус', 3, 600),
  (6, 'Сэм', 'повар', 3, 550),
  (7, 'Аравинд', 'садовник', NULL, 500),
  (8, 'Вера', 'архивариус', 3, 620);
```

## Инъекция

Программа склеивает запрос из текста: `"… WHERE name = '" + input + "'"`. Хороший гость введёт `Рен`. А плохой введёт `' OR '1' = '1`:

```sql run
SELECT name, pay
FROM crew
WHERE name = '' OR '1' = '1';
```

```text output
name | pay
Мира | 900
Рен | 700
Дельта | 700
Кай | 650
Иона | 600
Сэм | 550
Аравинд | 500
Вера | 620
```

Чужой текст стал частью команды, и база выдала всех. Так же могут и удалить таблицу. Это **SQL-инъекция**, она в списках главных уязвимостей уже больше двадцати лет.

Лекарство одно: **параметры**. Запрос и значение едут **отдельно**, и значение никогда не станет командой.

```compare sql
SELECT name, pay FROM crew WHERE name = ?;
=== csharp
connection.Query<Person>("SELECT name, pay FROM crew WHERE name = @name", new { name });
> Это Dapper. В Entity Framework `Where(p => p.Name == name)` сам станет параметром.
=== python
cursor.execute("SELECT name, pay FROM crew WHERE name = ?", (name,))
> Запятая в `(name,)` обязательна: нужен кортеж. И никаких f-строк с SQL. В psycopg вместо `?` пишут `%s`.
=== javascript
await db.query('SELECT name, pay FROM crew WHERE name = $1', [name]);
> Это пакет `pg`. Шаблонную строку с `${name}` внутрь запроса не подставляют.
=== typescript
await sql<Person[]>`SELECT name, pay FROM crew WHERE name = ${name}`;
> Здесь `sql` это функция библиотеки postgres.js: она превращает вставку в параметр. Обычная шаблонная строка так не умеет.
=== java
var ps = connection.prepareStatement("SELECT name, pay FROM crew WHERE name = ?"); ps.setString(1, name);
> Нумерация с единицы. В Spring есть `JdbcClient` с именованными параметрами.
=== kotlin
CrewTable.selectAll().where { CrewTable.name eq name }
> Это Exposed: запрос собран из функций, значение само уходит параметром.
=== swift
try Person.filter(Column("name") == name).fetchAll(db)
> Это GRDB для SQLite. Значение уходит параметром.
=== php
$st = $pdo->prepare('SELECT name, pay FROM crew WHERE name = ?'); $st->execute([$name]);
> `prepare` и `execute` вместо склейки. Экранировать руками не нужно.
=== go
rows, err := db.QueryContext(ctx, "SELECT name, pay FROM crew WHERE name = $1", name)
> Знак места зависит от базы: `$1` в PostgreSQL, `?` в MySQL и SQLite.
=== rust
sqlx::query_as!(Person, "SELECT name, pay FROM crew WHERE name = $1", name)
> `sqlx` проверит запрос на настоящей базе ещё при сборке.
=== cpp c
sqlite3_bind_text(stmt, 1, name, -1, SQLITE_TRANSIENT);
> Сначала `sqlite3_prepare_v2` с вопросительным знаком, потом значение через `bind`.
```

```quiz sql-q-181
Параметром можно передать имя колонки для сортировки?
- [x] Нет, только значение. Имя сверяют со своим списком разрешённых
- [ ] Да, как обычно
- [ ] Да, если взять в кавычки
> `ORDER BY ?` отсортирует по константе, то есть никак.
```

## N+1

```bug
На странице сто рейсов. Сколько запросов уйдёт в базу? Найди строку.
---
const flights = await db.query('SELECT * FROM flights LIMIT 100');
for (const flight of flights) {
    flight.ship = await db.query('SELECT * FROM ships WHERE id = $1', [flight.ship_id]); <-
}
> Сто один. Нужен один `JOIN` или второй запрос сразу для всех: `WHERE id = ANY($1)`.
```

ORM прячут эту ошибку: `flight.ship.name` выглядит как обычное поле, а под ним запрос. В Entity Framework помогает `Include`, в Django `select_related`, в Hibernate `join fetch`.

```pairs
Что от чего спасает?
Параметры = От чужих команд в запросе
JOIN вместо цикла = От сотни мелких запросов
Пул соединений = От медленного подключения каждый раз
Права только на чтение = От удаления через отчёт
> Соединение с базой дорогое, поэтому его берут из пула и возвращают обратно.
```

```work
ORM не отменяет SQL
ORM пишет простые запросы за тебя и ошибается на сложных. Поэтому в разработке включают журнал запросов и смотрят, что он отправил на самом деле. Правило хорошей команды: простое через ORM, отчёты на SQL, и для каждого экрана известно, сколько запросов он делает.
```

## Что запомнить

- Значения передают параметрами, никогда не склеивают.
- Запрос в цикле почти всегда ошибка N+1.
- Смотри в журнал: какие запросы ушли на самом деле.
