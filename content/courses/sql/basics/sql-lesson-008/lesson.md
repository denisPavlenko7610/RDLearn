# LEFT JOIN: и те, у кого пары нет

Обычный `JOIN` тихо теряет строки без пары. А «кто ни разу не летал» это часто и есть вопрос.

## Архив Горизонта

Кай читает отчёт: три корабля, все молодцы. В ангаре стоит четвёртый и моргает фарами. В отчёте его нет, значит, и проблемы нет.

```sql database
CREATE TABLE ships (id INTEGER PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL);
INSERT INTO ships VALUES
  (1, 'Чайка', 'грузовой'),
  (2, 'Кит', 'пассажирский'),
  (3, 'Искра', 'почтовый'),
  (4, 'Улитка', 'грузовой');

CREATE TABLE flights (
  id INTEGER PRIMARY KEY,
  ship_id INTEGER REFERENCES ships (id),
  port TEXT NOT NULL,
  day TEXT NOT NULL,
  boxes INTEGER NOT NULL
);
INSERT INTO flights VALUES
  (1, 1, 'Маяк', '2291-03-01', 40),
  (2, 2, 'Порт', '2291-03-01', 15),
  (3, 1, 'Порт', '2291-03-02', 35),
  (4, 3, 'Маяк', '2291-03-02', 2),
  (5, 2, 'Маяк', '2291-03-04', 20),
  (6, 1, 'Архив', '2291-03-05', 50);
```

## Левая таблица остаётся вся

```sql run
SELECT s.name, f.port
FROM ships AS s
LEFT JOIN flights AS f ON f.ship_id = s.id
ORDER BY s.id, f.id;
```

```text output
name | port
Чайка | Маяк
Чайка | Порт
Чайка | Архив
Кит | Порт
Кит | Маяк
Искра | Маяк
Улитка | NULL
```

**`LEFT JOIN`** оставляет **все** строки левой таблицы. Нет пары, на месте правых колонок `NULL`.

Переключи вид и посмотри, чьи строки остаются:

```join
ships.id = flights.ship_id
---
ships
id | name
1 | Чайка
2 | Кит
4 | Улитка
---
flights
ship_id | port
1 | Маяк
1 | Порт
2 | Маяк
NULL | Архив
> У рейса в Архив корабль ещё не назначен. `LEFT JOIN` спасает Улитку, `RIGHT JOIN` этот рейс, а `FULL JOIN` обоих.
```

Отсюда приём «найти тех, у кого ничего нет»:

```sql run
SELECT s.name
FROM ships AS s
LEFT JOIN flights AS f ON f.ship_id = s.id
WHERE f.id IS NULL;
```

```text output
name
Улитка
```

```predict sql-q-081
Сколько рейсов у Улитки? Смотри, что внутри `count`.
---
SELECT s.name, count(*) AS stars, count(f.id) AS flights
FROM ships AS s
LEFT JOIN flights AS f ON f.ship_id = s.id
WHERE s.id >= 3
GROUP BY s.id, s.name
ORDER BY s.id;
= name | stars | flights
= Искра | 1 | 1
= Улитка | 1 | 0
> Строка с пустой парой всё равно строка, и `count(*)` её считает. А `count(f.id)` пустоту пропускает.
```

## Условие: в ON или в WHERE

```sql run
SELECT s.name, f.port
FROM ships AS s
LEFT JOIN flights AS f ON f.ship_id = s.id AND f.port = 'Маяк'
ORDER BY s.id;
```

```text output
name | port
Чайка | Маяк
Кит | Маяк
Искра | Маяк
Улитка | NULL
```

Все корабли на месте, а рядом рейс на Маяк, если был. Перенеси условие о порте в `WHERE`, и корабли без такого рейса пропадут: `NULL = 'Маяк'` не даёт «да».

```bug
Хотели всех, а получили только летавших. Какая строка виновата?
---
SELECT s.name, f.port
FROM ships AS s
LEFT JOIN flights AS f ON f.ship_id = s.id
WHERE f.boxes > 10; <-
> Условие на правую таблицу в `WHERE` превращает `LEFT JOIN` в обычный. Его место в `ON`.
```

```pairs
Какое соединение?
Только пары = JOIN
Все слева и пары к ним = LEFT JOIN
Все с обеих сторон = FULL JOIN
Каждый с каждым = CROSS JOIN
> `RIGHT JOIN` это `LEFT JOIN`, где таблицы поменяли местами. Его почти не пишут.
```

## Таблица сама с собой

```sql run
SELECT a.name AS first, b.name AS second, a.kind
FROM ships AS a
JOIN ships AS b ON b.kind = a.kind AND a.id < b.id;
```

```text output
first | second | kind
Чайка | Улитка | грузовой
```

Одна таблица под двумя именами: пары кораблей одного вида. Условие `a.id < b.id` убирает пару с самим собой и зеркальные повторы. Так же ищут начальника сотрудника: `JOIN crew AS chief ON chief.id = crew.chief_id`.

```quiz sql-q-082
Нужен список всех гостей и сумма их заказов, у новичков ноль. Что напишешь?
- [x] `LEFT JOIN` и `coalesce(sum(price), 0)`
- [ ] `JOIN` и `sum(price)`
- [ ] `LEFT JOIN` и `count(*)`
> `JOIN` потеряет новичков, а `count(*)` насчитает им по одному заказу.
```

```work
Чего нет, то и ломается
Товары без цены, пользователи без почты, заказы без оплаты: проверки данных почти всегда состоят из `LEFT JOIN … WHERE … IS NULL`. Их запускают по расписанию и смотрят на число строк: должно быть ноль. На собеседовании задача «покупатели без единого заказа» встречается чаще любой другой.
```

## Что запомнить

- `LEFT JOIN` хранит все левые строки, справа может быть `NULL`.
- `WHERE f.id IS NULL` находит тех, у кого пары нет.
- Условие на правую таблицу пишут в `ON`.
