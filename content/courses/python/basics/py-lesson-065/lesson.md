# SQLite

Список живёт, пока работает программа. Файл JSON приходится каждый раз переписывать целиком. А **база данных** хранит записи на диске, быстро находит нужную и не даёт сохранить половину изменения. SQLite уже есть в Python, и вся база в ней — один файл.

## Архив Горизонта

Инвентарь хранили в списке, и после перезапуска склад каждый раз оказывался пустым.

## Таблица

В базе данные лежат в **таблицах**: у каждой колонки имя и тип. Говорят с базой на языке **SQL**.

```python run
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE items (name TEXT PRIMARY KEY, count INTEGER NOT NULL)")
db.execute("INSERT INTO items VALUES ('насос', 3)")
db.execute("INSERT INTO items VALUES ('реле', 40)")

for row in db.execute("SELECT name, count FROM items ORDER BY count DESC"):
    print(row)
```

```text output
('реле', 40)
('насос', 3)
```

`":memory:"` — база в памяти, удобно для проб. Напиши вместо этого `"stock.db"`, и появится файл, который переживёт перезапуск.

```walk
CREATE TABLE items (
    name TEXT PRIMARY KEY,
    count INTEGER NOT NULL
)
---
Создать таблицу `items`
> 1
Имя — текст и **первичный ключ**: двух одинаковых не бывает
> 2
Количество — целое число, пропустить нельзя
> 3
```

```pairs py-q-252
Соедини слово SQL и действие.
SELECT = прочитать строки
INSERT = добавить строку
UPDATE = изменить строки
DELETE = удалить строки
> Изменяющие команды проверяют условием WHERE.
```

Их четверых хватает на большую часть работы. SQL подробно — в отдельном курсе.

```python run crash
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE items (name TEXT PRIMARY KEY, count INTEGER NOT NULL)")
db.execute("INSERT INTO items VALUES ('насос', 3)")
db.execute("INSERT INTO items VALUES ('насос', 5)")
```

База сама охраняет правило. Списку пришлось бы напоминать.

## Значения отдельно

Данные в запрос **никогда** не вклеивают строкой. На их место ставят `?`, а сами значения передают вторым аргументом.

```python run
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE items (name TEXT PRIMARY KEY, count INTEGER NOT NULL)")
db.executemany("INSERT INTO items VALUES (?, ?)", [("насос", 3), ("реле", 40), ("болт М6", 200)])

name = "насос"
row = db.execute("SELECT count FROM items WHERE name = ?", (name,)).fetchone()
print(row, row[0])
print(db.execute("SELECT count FROM items WHERE name = ?", ("лампа",)).fetchone())
```

```text output
(3,) 3
None
```

Обрати внимание на `(name,)`: это кортеж из одного значения. А если строки нет, придёт `None`.

```python run crash
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE items (name TEXT)")
db.execute("SELECT * FROM items WHERE name = ?", ("насос"))
```

Без запятой это просто строка, и база увидела пять букв вместо одного значения.

```quiz py-q-251
Как правильно подставить имя от пользователя в запрос?
- [x] Параметром ? и отдельным кортежем
- [ ] Склеить строки через +
- [ ] f-строкой с кавычками
> Параметр всегда остаётся данными.
```

```pairs
Соедини способ чтения с ответом.
fetchone() = одна строка или None
fetchall() = список всех строк
for row in db.execute(...) = по одной, не занимая память
> Большую таблицу обходят циклом.
```

```order
Собери поиск предмета.
1. sql = "SELECT count FROM items WHERE name = ?"
2. row = db.execute(sql, (name,)).fetchone()
3. if row is None:
4.     print("нет такого")
5. else:
6.     print(row[0])
> Запрос, значение, строка, проверка на пустоту.
```

## Всё или ничего

Перенос со склада на склад — это два изменения. Если второе не удалось, первое тоже нужно отменить. Для этого есть **транзакция**.

```python run
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE stock (place TEXT, count INTEGER CHECK (count >= 0))")
db.executemany("INSERT INTO stock VALUES (?, ?)", [("A", 1), ("B", 0)])
db.commit()

def move(count):
    try:
        with db:
            db.execute("UPDATE stock SET count = count + ? WHERE place = 'B'", (count,))
            db.execute("UPDATE stock SET count = count - ? WHERE place = 'A'", (count,))
        print("перенесли", count)
    except sqlite3.IntegrityError:
        print("отменено", count)

move(2)
print(db.execute("SELECT * FROM stock").fetchall())
move(1)
print(db.execute("SELECT * FROM stock").fetchall())
```

```text output
отменено 2
[('A', 1), ('B', 0)]
перенесли 1
[('A', 0), ('B', 1)]
```

Правило `CHECK (count >= 0)` не дало уйти в минус, а `with db:` вернул всё как было.

```walk
with db:
    db.execute("UPDATE ... B")
    db.execute("UPDATE ... A")
---
Начали транзакцию
> 1
Изменения пока видим только мы
> 2-3
Дошли до конца — сохранить. Вылетела ошибка — отменить всё
> 1
```

```predict py-q-884
Что выведет программа?
---
import sqlite3

db = sqlite3.connect("shop.db")
db.execute("CREATE TABLE IF NOT EXISTS items (name TEXT)")
db.commit()
db.execute("INSERT INTO items VALUES ('реле')")
db.close()

db = sqlite3.connect("shop.db")
print(db.execute("SELECT count(*) FROM items").fetchone()[0])
db.close()
= 0
> Изменение не сохранили: не было ни `commit`, ни `with db:`. После закрытия оно пропало.
```

```quiz py-q-885
Закрывает ли `with db:` соединение?
- [ ] Да
- [ ] Да, при ошибке
- [x] Нет, он только сохраняет или отменяет
> Закрывать нужно самому: `db.close()` или `contextlib.closing(db)`.
```

## Чужой ввод в запросе

Посмотрим, что случится, если вклеить имя прямо в запрос.

```python run
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE items (name TEXT, owner TEXT)")
db.executemany("INSERT INTO items VALUES (?, ?)", [("ключ", "Рен"), ("карта", "Мира")])

name = "x' OR '1'='1"
bad = f"SELECT * FROM items WHERE name = '{name}'"
print(bad)
print("вклеили:", db.execute(bad).fetchall())
print("передали:", db.execute("SELECT * FROM items WHERE name = ?", (name,)).fetchall())
```

```text output
SELECT * FROM items WHERE name = 'x' OR '1'='1'
вклеили: [('ключ', 'Рен'), ('карта', 'Мира')]
передали: []
```

Кавычка внутри имени закрыла строку, и хвост стал частью команды. Так крадут целые базы, это называется **SQL-инъекция**.

```quiz py-q-886
Почему `?` безопасен?
- [ ] Он шифрует данные
- [x] Значение едет отдельно от команды и командой стать не может
- [ ] Он убирает кавычки
> Проверять кавычки самому не нужно и не надёжно.
```

```quiz py-q-887
А можно ли через `?` передать имя таблицы?
- [x] Нет, только значения. Имена таблиц пишут в коде или выбирают из своего списка
- [ ] Да
- [ ] Да, в кавычках
> И уж точно не берут их из ввода пользователя.
```

## Добавить или обновить

Склад принимает товар. Если он уже есть, нужно прибавить, если нет — завести.

```python run
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE items (name TEXT PRIMARY KEY, count INTEGER NOT NULL)")

def receive(name, count):
    with db:
        db.execute(
            "INSERT INTO items VALUES (?, ?) "
            "ON CONFLICT (name) DO UPDATE SET count = count + excluded.count",
            (name, count),
        )

for name, count in [("реле", 5), ("насос", 1), ("реле", 7)]:
    receive(name, count)
print(db.execute("SELECT * FROM items ORDER BY name").fetchall())
```

```text output
[('насос', 1), ('реле', 12)]
```

`excluded` — это строка, которую не удалось вставить: из неё берут новое количество.

```quiz py-q-888
Чем это лучше, чем сначала `SELECT`, а потом `INSERT` или `UPDATE`?
- [ ] Ничем
- [x] Между двумя запросами товар мог добавить кто-то другой
- [ ] Короче
> Одна команда выполняется целиком.
```

## Спросить базу, а не Python

Не вытаскивай все строки, чтобы сложить их в цикле. База посчитает сама.

```python run
import sqlite3

db = sqlite3.connect(":memory:")
db.row_factory = sqlite3.Row
db.execute("CREATE TABLE moves (item TEXT, count INTEGER, day INTEGER)")
db.executemany("INSERT INTO moves VALUES (?, ?, ?)", [
    ("реле", 5, 1), ("насос", 1, 1), ("реле", -2, 2), ("болт", 40, 2), ("реле", 4, 3),
])

query = """
    SELECT item, sum(count) AS total, count(*) AS moves
    FROM moves
    WHERE day <= ?
    GROUP BY item
    ORDER BY total DESC
"""
for row in db.execute(query, (2,)):
    print(row["item"], row["total"], row["moves"])
```

```text output
болт 40 1
реле 3 2
насос 1 1
```

`row_factory = sqlite3.Row` позволяет брать колонки по имени, а не по номеру.

```pairs
Соедини вопрос с кусочком запроса.
только за первые два дня = WHERE day <= 2
по каждому товару отдельно = GROUP BY item
сначала самые большие = ORDER BY total DESC
не больше пяти строк = LIMIT 5
> Порядок в запросе именно такой.
```

```quiz py-q-889
Таблица выросла до миллиона строк, и поиск по товару стал медленным. Что поможет?
- [ ] Более быстрый компьютер
- [ ] Второй файл базы
- [x] Индекс: `CREATE INDEX moves_item ON moves (item)`
> Индекс похож на указатель в конце книги: сразу показывает, где искать.
```

## Склад помнит всё

Соберём хранилище с именем файла, приёмом, выдачей и честным отказом. Закроем и откроем заново.

```python run
import sqlite3
from contextlib import closing

class Store:
    def __init__(self, path):
        self.db = sqlite3.connect(path)
        with self.db:
            self.db.execute(
                "CREATE TABLE IF NOT EXISTS items "
                "(name TEXT PRIMARY KEY, count INTEGER NOT NULL CHECK (count >= 0))"
            )

    def close(self):
        self.db.close()

    def receive(self, name, count):
        with self.db:
            self.db.execute(
                "INSERT INTO items VALUES (?, ?) "
                "ON CONFLICT (name) DO UPDATE SET count = count + excluded.count",
                (name, count),
            )

    def issue(self, name, count):
        try:
            with self.db:
                done = self.db.execute("UPDATE items SET count = count - ? WHERE name = ?", (count, name))
        except sqlite3.IntegrityError:
            return "не хватает"
        return "выдано" if done.rowcount else "нет такого"

    def count(self, name):
        row = self.db.execute("SELECT count FROM items WHERE name = ?", (name,)).fetchone()
        return row[0] if row else 0

with closing(Store("stock.db")) as store:
    store.receive("реле", 10)
    print(store.issue("реле", 4), store.issue("реле", 50), store.issue("лампа", 1))

with closing(Store("stock.db")) as store:
    print("после перезапуска:", store.count("реле"))
```

```text output
выдано не хватает нет такого
после перезапуска: 6
```

```quiz py-q-890
Где записано правило «не меньше нуля»?
- [ ] Нигде
- [x] В самой таблице, поэтому его нельзя обойти из другой программы
- [ ] В методе `issue`
> Правила о данных держи рядом с данными.
```

```work
Самая распространённая база
SQLite лежит в каждом телефоне и браузере. Для приложения на одном компьютере её хватает с запасом. Для сайта, где пишут сразу многие, берут PostgreSQL. Внешние ключи в SQLite включают сами: `PRAGMA foreign_keys = ON`.
```

## Что запомнить

- `sqlite3.connect("файл.db")` открывает базу. Команды: `INSERT`, `SELECT`, `UPDATE`, `DELETE`.
- Значения — только через `?` и кортеж: `(name,)`.
- `with db:` сохраняет всё или отменяет всё. Закрывает — `db.close()`.
- Правила ставь в таблицу: `PRIMARY KEY`, `NOT NULL`, `CHECK`.
- Считать, отбирать и сортировать проси базу.
