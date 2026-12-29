# Соединение таблиц: JOIN

В таблице рейсов нет названия корабля, только его номер. Название лежит в другой таблице. **`JOIN`** ставит строки рядом.

## Архив Горизонта

В журнале Кая написано: «рейс 3, корабль 1». Что за корабль, смотрят в другой книге. На каждом рейсе. Пальцем. Палец Кая уже знает дорогу сам.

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

## Ключи связывают

**Первичный ключ** (`PRIMARY KEY`) это номер строки в своей таблице: `ships.id`. **Внешний ключ** это чужой номер у себя: `flights.ship_id` указывает на корабль.

```sql run
SELECT f.id, s.name, f.port
FROM flights AS f
JOIN ships AS s ON s.id = f.ship_id
ORDER BY f.id;
```

```text output
id | name | port
1 | Чайка | Маяк
2 | Кит | Порт
3 | Чайка | Порт
4 | Искра | Маяк
5 | Кит | Маяк
6 | Чайка | Архив
```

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
2 | Порт
1 | Архив
NULL | Гавань
> Цвет показывает пары. Чайка летала дважды, поэтому и в ответе она дважды. Другие виды соединения разберём в следующем уроке, но переключить можно уже сейчас.
```

`f` и `s` это короткие имена таблиц. **`ON`** говорит, какие строки подходят друг другу. Название корабля повторилось столько раз, сколько у него рейсов.

```quiz sql-q-071
Почему название корабля не записали прямо в `flights`?
- [x] Переименуют корабль, и исправлять придётся одну строку, а не сотню
- [ ] Так запросы короче
- [ ] В таблице мало места
> Каждый факт хранят один раз. Это называют **нормализацией**.
```

```predict sql-q-072
Улитка никуда не летала. Есть ли она в ответе?
---
SELECT DISTINCT s.name
FROM ships AS s
JOIN flights AS f ON f.ship_id = s.id
ORDER BY s.name;
= name
= Искра
= Кит
= Чайка
> Обычный `JOIN` оставляет только пары. Кому пары нет, того нет и в ответе. Как показать Улитку, в следующем уроке.
```

## Соединить и посчитать

```sql run
SELECT s.name, count(*) AS flights, sum(f.boxes) AS boxes
FROM flights AS f
JOIN ships AS s ON s.id = f.ship_id
GROUP BY s.id, s.name
ORDER BY boxes DESC;
```

```text output
name | flights | boxes
Чайка | 3 | 125
Кит | 2 | 35
Искра | 1 | 2
```

Группируют по `s.id`: имена кораблей могут совпасть, номера никогда.

```bug
Строк в ответе в четыре раза больше, чем рейсов. Чего не хватает?
---
SELECT f.id, s.name
FROM flights AS f, ships AS s; <-
> Нет условия связи, и каждый рейс встал в пару с каждым кораблём. Это **декартово произведение**. Слово `JOIN … ON` не даёт про условие забыть.
```

```fill sql-q-073
Рейсы только грузовых кораблей.
---
SELECT f.port
FROM flights AS f
JOIN ships AS s ON s.id = f.ship_id
[[WHERE|WITH|HAVING]] s.kind = 'грузовой';
> `ON` связывает таблицы, `WHERE` отбирает готовые пары.
```

```compare sql
SELECT s.name, f.port FROM flights f JOIN ships s ON s.id = f.ship_id;
=== csharp
flights.Join(ships, f => f.ShipId, s => s.Id, (f, s) => new { s.Name, f.Port });
> Те же четыре части: две таблицы, два ключа. В Entity Framework чаще пишут `f.Ship.Name`.
=== python
[(ship_by_id[f.ship_id].name, f.port) for f in flights]
> Словарь по номеру и есть то, что база строит сама, когда соединяет таблицы.
=== javascript typescript
flights.map(f => ({ name: shipById.get(f.shipId).name, port: f.port }));
> `Map` по номеру и есть то, что база строит сама.
=== java
flights.stream().map(f -> new Row(shipById.get(f.shipId()).name(), f.port())).toList();
> `Map` по номеру база строит сама и сама решает, для какой таблицы.
=== kotlin
flights.map { Row(shipById.getValue(it.shipId).name, it.port) }
> `associateBy { it.id }` за тебя делает база.
=== swift
flights.map { (shipById[$0.shipId]!.name, $0.port) }
> Словарь по номеру база строит сама.
=== php
foreach ($flights as $f) { $rows[] = [$shipById[$f->shipId]->name, $f->port]; }
> Массив по номеру база строит сама.
=== go
for _, f := range flights { rows = append(rows, Row{shipByID[f.ShipID].Name, f.Port}) }
> Карту по номеру база строит сама.
=== rust
flights.iter().map(|f| (&ship_by_id[&f.ship_id].name, &f.port));
> `HashMap` по номеру база строит сама.
=== cpp c
for (auto& f : flights) rows.push_back({ship_by_id[f.ship_id].name, f.port});
> Таблицу по номеру база строит сама. Это называют hash join.
```

```work
Не соединяй в цикле
Программа берёт сто рейсов, а потом для каждого отдельным запросом спрашивает корабль. Сто один запрос вместо одного. Это знаменитая **проблема N+1**: на тестовых данных незаметно, на настоящих страница грузится минуту. Лечится одним `JOIN`. Подробнее в уроке про SQL из программы.
```

## Что запомнить

- Внешний ключ хранит номер строки из другой таблицы.
- `JOIN … ON` ставит рядом подходящие строки.
- У кого нет пары, тот из обычного `JOIN` выпадает.
