# CASE и даты

Отчёту нужны слова: «быстро», «долго», «в пути». В таблице только даты. Превратим одно в другое.

## Архив Горизонта

Вера спрашивает, где посылки. Даша отвечает: «Едут». Все? «Ну, некоторые уже приехали, но мысленно ещё едут».

```sql database
CREATE TABLE parcels (id INTEGER PRIMARY KEY, guest TEXT NOT NULL, sent TEXT NOT NULL, came TEXT);
INSERT INTO parcels VALUES
  (1, 'Кай', '2291-02-26', '2291-03-01'),
  (2, 'Рен', '2291-02-28', '2291-03-02'),
  (3, 'Мира', '2291-03-01', NULL),
  (4, 'Кай', '2291-03-03', '2291-03-04'),
  (5, 'Сэм', '2291-03-04', NULL);
```

## CASE: если, то

```sql run
SELECT id, guest,
    CASE
        WHEN came IS NULL THEN 'в пути'
        WHEN julianday(came) - julianday(sent) <= 1 THEN 'быстро'
        ELSE 'долго'
    END AS speed
FROM parcels;
```

```text output
id | guest | speed
1 | Кай | долго
2 | Рен | долго
3 | Мира | в пути
4 | Кай | быстро
5 | Сэм | в пути
```

**`CASE`** проверяет условия сверху вниз и берёт первое подошедшее. Нет `ELSE` и ничего не подошло, будет `NULL`.

Приём для отчётов: `CASE` внутри `sum` считает несколько итогов за один проход.

```sql run
SELECT guest,
    sum(CASE WHEN came IS NULL THEN 1 ELSE 0 END) AS on_way,
    sum(CASE WHEN came IS NOT NULL THEN 1 ELSE 0 END) AS arrived
FROM parcels
GROUP BY guest
ORDER BY guest;
```

```text output
guest | on_way | arrived
Кай | 0 | 2
Мира | 1 | 0
Рен | 0 | 1
Сэм | 1 | 0
```

Короче: `count(*) FILTER (WHERE came IS NULL)`. Так умеют PostgreSQL и SQLite.

```bug
Все посылки попали в «дешёвые». Почему?
---
SELECT CASE
    WHEN price > 0 THEN 'дешёвая' <-
    WHEN price > 100 THEN 'дорогая'
END FROM goods;
> Первое условие подходит всем, до второго не доходит. Сначала ставят самое узкое.
```

## Даты

В SQLite дата это текст `ГГГГ-ММ-ДД` и функции для него:

```sql run
SELECT
    date('2291-02-26', '+3 days') AS later,
    strftime('%m', '2291-02-26') AS month,
    julianday('2291-03-01') - julianday('2291-02-26') AS days;
```

```text output
later | month | days
2291-03-01 | 02 | 3
```

В феврале 2291 года 28 дней, и функция это знает. Считать дни руками не стоит никому.

```pairs
Как это в PostgreSQL?
date(d, '+3 days') = d + interval '3 days'
julianday(a) - julianday(b) = a - b
strftime('%Y-%m', d) = to_char(d, 'YYYY-MM')
date('now') = current_date
> Даты самая разная часть SQL. Идея одна, имена функций смотрят в справке своей базы.
```

```quiz sql-q-141
Нужны записи за март. Что надёжнее для колонки с датой **и временем**?
- [x] `sent >= '2291-03-01' AND sent < '2291-04-01'`
- [ ] `sent BETWEEN '2291-03-01' AND '2291-03-31'`
- [ ] `strftime('%m', sent) = '03'`
> `BETWEEN` потеряет вечер 31 марта, а `strftime` прихватит март всех лет и не сможет воспользоваться индексом.
```

```work
Время хранят в UTC
Сервер в одном поясе, база в другом, пользователь в третьем. Поэтому момент времени записывают в UTC, в PostgreSQL это тип `timestamptz`, и переводят в местное время только при показе. Исключение: события в будущем по местным часам, вроде «каждый день в 9:00 в Киеве». Для них хранят и сам пояс.
```

## Что запомнить

- `CASE` берёт первое подходящее условие.
- `sum(CASE …)` считает несколько итогов сразу.
- Промежуток дат: `>=` начало и `<` следующий за концом день.
