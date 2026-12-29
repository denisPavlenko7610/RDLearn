# Запрос внутри запроса

«Рейсы тяжелее среднего». Чтобы ответить, нужно сначала узнать среднее. Один запрос ставят внутрь другого, это **подзапрос**.

## Архив Горизонта

Рен чинит большой насос маленьким насосом. Маленький откачивает воду, чтобы добраться до большого. Дельта спрашивает, чем чинят маленький. Рен просит не усложнять.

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

## Подзапрос вместо числа

```sql run
SELECT port, boxes
FROM flights
WHERE boxes > (SELECT avg(boxes) FROM flights);
```

```text output
port | boxes
Маяк | 40
Порт | 35
Архив | 50
```

Внутренний запрос в скобках вернул одно число, и внешний с ним сравнил. Появится новый рейс, изменится и среднее.

```bug
PostgreSQL отвечает «more than one row returned». Где причина?
---
SELECT name
FROM ships
WHERE id = (SELECT ship_id FROM flights); <-
> Рейсов много, а знак `=` ждёт одно значение. Нужен `IN`. SQLite здесь молча возьмёт первую строку, что ещё хуже.
```

## Подзапрос вместо списка

```sql run
SELECT name
FROM ships
WHERE id IN (SELECT ship_id FROM flights WHERE port = 'Маяк')
ORDER BY id;
```

```text output
name
Чайка
Кит
Искра
```

То же самое через **`EXISTS`**: он спрашивает «есть ли хоть одна такая строка?»

```sql run
SELECT s.name
FROM ships AS s
WHERE NOT EXISTS (SELECT 1 FROM flights AS f WHERE f.ship_id = s.id);
```

```text output
name
Улитка
```

Внутренний запрос видит строку внешнего: `s.id`. Такой подзапрос называют **связанным**.

```quiz sql-q-091
Почему для «нет ни одного» советуют `NOT EXISTS`, а не `NOT IN`?
- [x] Один `NULL` в подзапросе, и `NOT IN` не вернёт ничего
- [ ] `NOT IN` нельзя с подзапросом
- [ ] `NOT EXISTS` короче
> Помнишь урок про пустоту? «Вдруг неизвестное и есть этот корабль».
```

## Подзапрос вместо таблицы

```sql run
SELECT max(total) AS best_day
FROM (
    SELECT day, sum(boxes) AS total
    FROM flights
    GROUP BY day
) AS days;
```

```text output
best_day
55
```

Ответ запроса это тоже таблица, и из неё можно снова выбирать.

## Сложить два ответа

```sql run
SELECT name, 'корабль' AS what FROM ships WHERE kind = 'грузовой'
UNION ALL
SELECT DISTINCT port, 'порт' FROM flights
ORDER BY what, name;
```

```text output
name | what
Улитка | корабль
Чайка | корабль
Архив | порт
Маяк | порт
Порт | порт
```

```pairs
Что сделать с двумя ответами?
UNION ALL = Поставить один под другим
UNION = Поставить и убрать повторы
INTERSECT = Оставить общее
EXCEPT = Оставить то, чего нет во втором
> Число колонок в обоих ответах должно совпадать. `UNION ALL` быстрее: ему не нужно искать повторы.
```

```work
JOIN, IN или EXISTS?
Современная база часто строит для них один и тот же план, поэтому выбирают то, что понятнее. Нужны колонки из второй таблицы, бери `JOIN`. Нужен только факт «есть или нет», бери `EXISTS`: он не размножит строки, если пар несколько. Подзапросы глубже двух уровней переписывают через `WITH`, до него дойдём.
```

## Что запомнить

- Подзапрос в скобках заменяет число, список или таблицу.
- «Нет ни одного» пишут через `NOT EXISTS`.
- `UNION ALL` ставит ответы друг под другом.
