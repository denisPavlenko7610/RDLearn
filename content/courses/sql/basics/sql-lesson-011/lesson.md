# Своя таблица: типы и ограничения

Таблица это не просто клетки. Она знает, что в них можно класть, и отказывается от остального.

## Архив Горизонта

Марк проверил склад по бумагам: минус три болта, лампа без названия и две детали с одним номером. Бумага приняла всё. Бумага терпелива, болты нет.

```sql database
CREATE TABLE parts (id INTEGER PRIMARY KEY, name TEXT NOT NULL, amount INTEGER NOT NULL, place TEXT);
INSERT INTO parts VALUES
  (1, 'болт', 120, 'A1'),
  (2, 'гайка', 90, 'A1'),
  (3, 'насос', 2, 'B4'),
  (4, 'лампа', 0, 'C2'),
  (5, 'ремень', 7, NULL);
```

## CREATE TABLE

```sql run
CREATE TABLE tools (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    amount INTEGER NOT NULL DEFAULT 1 CHECK (amount >= 0),
    taken_by TEXT
);

INSERT INTO tools (name) VALUES ('отвёртка'), ('пила');
SELECT * FROM tools;
```

```text output
id | name | amount | taken_by
1 | отвёртка | 1 | NULL
2 | пила | 1 | NULL
```

У каждой колонки есть **тип** и правила:

- **`PRIMARY KEY`**: номер строки, не повторяется;
- **`NOT NULL`**: без значения нельзя;
- **`UNIQUE`**: второго такого быть не должно;
- **`DEFAULT`**: что записать, если не сказали;
- **`CHECK`**: условие, которое должно выполняться.

## База говорит «нет»

```sql run crash
CREATE TABLE tools (name TEXT NOT NULL, amount INTEGER CHECK (amount >= 0));
INSERT INTO tools VALUES ('пила', -3);
```

Ошибка здесь это хорошая новость: неверные данные не попали внутрь. Проверка в программе тоже нужна, но программ у базы бывает несколько, а правила одни.

```pairs
Какое правило поможет?
Два человека с одной почтой = UNIQUE
Заказ без покупателя = NOT NULL
Скидка 500 процентов = CHECK
Дата создания, которую забыли указать = DEFAULT
> `UNIQUE` вдобавок ускоряет поиск: база строит для него индекс.
```

```quiz sql-q-111
Какой тип взять для денег?
- [x] Целое число копеек или точный `NUMERIC`
- [ ] `REAL`, там есть дробная часть
- [ ] `TEXT`, чтобы ничего не потерять
> У дробных чисел с плавающей точкой `0.1 + 0.2` не равно `0.3`. В счёте это заметят.
```

```predict sql-q-112
SQLite не строг к типам. Что окажется в колонке?
---
CREATE TABLE loose (n INTEGER);
INSERT INTO loose VALUES ('12'), ('двенадцать');
SELECT n, typeof(n) AS type FROM loose;
= n | type
= 12 | integer
= двенадцать | text
> Похожее на число превратили в число, остальное легло текстом. PostgreSQL отказался бы. В SQLite строгость включают словом `STRICT` после скобки.
```

## Изменить готовую таблицу

```sql run
ALTER TABLE parts ADD COLUMN checked INTEGER NOT NULL DEFAULT 0;
SELECT name, checked FROM parts LIMIT 2;
```

```text output
name | checked
болт | 0
гайка | 0
```

Новая колонка появилась и у старых строк, поэтому ей нужен `DEFAULT`. А `DROP TABLE parts` удаляет таблицу со всеми данными.

```bug
Таблица создаётся, но в неё попадут два одинаковых адреса почты. Какая строка слабая?
---
CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    email TEXT NOT NULL <-
);
> Нет `UNIQUE`. Проверка «есть ли такой» в программе не поможет, если два человека нажали кнопку одновременно.
```

```work
Таблицы меняют файлами, а не руками
Каждое изменение устройства базы записывают отдельным файлом: `012_add_checked.sql`. Это **миграция**. Файлы лежат рядом с кодом, проходят ревью и выполняются по порядку на каждой машине. Инструменты вроде Flyway, Prisma или Entity Framework помнят, что уже применено.
```

## Что запомнить

- Тип и правила колонки задают в `CREATE TABLE`.
- `NOT NULL`, `UNIQUE`, `CHECK` не пускают неверные данные.
- Деньги хранят точно, а не дробью с плавающей точкой.
