# SQLite

Положим предметы в настоящую базу, которая живёт в одном файле.

## Архив Горизонта

Инвентарь хранили в списке, и после перезапуска склад каждый раз оказывался пустым.

## Таблица и параметры

SQLite — база данных в одном файле, она входит в стандартную поставку Python. SQL — язык запросов к ней. Пример запускают на своём компьютере:

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE items (name TEXT PRIMARY KEY, count INTEGER NOT NULL)")
db.execute("INSERT INTO items VALUES (?, ?)", ("насос", 3))
name = "насос"
print(db.execute("SELECT count FROM items WHERE name = ?", (name,)).fetchone())
db.close()
```

```text
(3,)
```

Знак `?` — параметр: значение передают отдельно, и оно не может стать частью команды. Склеивать запрос из строк нельзя: чужой ввод превратится в команду. Это называется **SQL-инъекцией**.

```quiz py-q-251
Как правильно подставить имя от пользователя в запрос?
- [x] Параметром ? и отдельным кортежем
- [ ] Склеить строки через +
- [ ] f-строкой с кавычками
> Параметр всегда остаётся данными.
```

## Транзакция

Транзакция — несколько изменений, которые применяются все вместе или не применяются вовсе:

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE stock (place TEXT, count INTEGER CHECK (count >= 0))")
db.executemany("INSERT INTO stock VALUES (?, ?)", [("A", 1), ("B", 0)])
db.commit()
try:
    with db:
        db.execute("UPDATE stock SET count = count + 2 WHERE place = 'B'")
        db.execute("UPDATE stock SET count = count - 2 WHERE place = 'A'")
except sqlite3.IntegrityError:
    print("перенос отменён")
print(db.execute("SELECT * FROM stock").fetchall())
```

```text
перенос отменён
[('A', 1), ('B', 0)]
```

Блок `with db:` сохраняет изменения при успехе и откатывает при ошибке. Соединение он не закрывает.

```pairs py-q-252
Соедини слово SQL и действие.
SELECT = прочитать строки
INSERT = добавить строку
UPDATE = изменить строки
DELETE = удалить строки
> Изменяющие команды проверяют условием WHERE.
```

## Найди ошибку

```python run
name = "x' OR '1'='1"
query = f"SELECT * FROM items WHERE name = '{name}'"
print(query)
```

```text output
SELECT * FROM items WHERE name = 'x' OR '1'='1'
```

Ввод стал частью условия, и запрос вернёт всю таблицу. Используй параметр `?`.

```work
Самая распространённая база
SQLite лежит в каждом телефоне и браузере. Для приложения на одном компьютере её хватает с запасом. Для сайта, где пишут сразу многие, берут PostgreSQL. Внешние ключи в SQLite включают сами: `PRAGMA foreign_keys = ON`.
```

## Что запомнить

- Значения передают параметрами.
- Связанные изменения делают транзакцией.
- `with db:` фиксирует или откатывает.
