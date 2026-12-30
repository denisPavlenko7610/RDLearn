# Ограничения: база сторожит сама

Проверка в программе работает, пока все ходят через программу. Потом приходит скрипт, второй сервис или человек с `psql`. Ограничение в базе встречает всех одинаково.

## Архив Горизонта

Дельта проверяла брони на входе. Кто-то вошёл через кухню. Дельта поставила охрану на кухне. Кто-то вошёл через окно. Тогда Дельта написала правило на самом столе: «Занят». Стол сработал лучше трёх охранников.

```postgres database
CREATE TABLE rooms (
    id int PRIMARY KEY,
    name text NOT NULL UNIQUE,
    seats int NOT NULL CHECK (seats > 0)
);
CREATE TABLE bookings (
    id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    room_id int NOT NULL REFERENCES rooms (id),
    guest text NOT NULL,
    day date NOT NULL,
    cancelled boolean NOT NULL DEFAULT false
);
INSERT INTO rooms VALUES (1, 'Сад', 12), (2, 'Кафе', 30);
INSERT INTO bookings (room_id, guest, day) VALUES (1, 'Мира', '2092-04-10'), (2, 'Рен', '2092-04-10');
```

## Правила на колонке и на строке

```postgres crash
INSERT INTO rooms VALUES (3, 'Чердак', -5);
```

У ограничения есть имя, и оно видно в ошибке. Своё имя понятнее автоматического.

```postgres run
ALTER TABLE bookings
    ADD CONSTRAINT day_is_after_opening CHECK (day >= '2090-01-01');

SELECT conname
FROM pg_constraint
WHERE conrelid = 'bookings'::regclass AND contype = 'c';
```

```text output
conname
day_is_after_opening
```

- **`NOT NULL`**, **`UNIQUE`**, **`CHECK`**: пустота, повтор, условие.
- **`REFERENCES`**: строка обязана на кого-то указывать.

## Уникальность с условием

Одну комнату нельзя занять дважды в один день. Но отменённая бронь не мешает. Обычный `UNIQUE` так не умеет, а **частичный уникальный индекс** умеет:

```postgres crash
CREATE UNIQUE INDEX one_booking_per_day
    ON bookings (room_id, day)
    WHERE NOT cancelled;

UPDATE bookings SET cancelled = true WHERE guest = 'Мира';
INSERT INTO bookings (room_id, guest, day) VALUES (1, 'Кай', '2092-04-10');
INSERT INTO bookings (room_id, guest, day) VALUES (1, 'Иона', '2092-04-10');
```

Кай занял освободившийся сад, а Ионе база отказала.

```quiz pg-q-031
Программа перед записью делает `SELECT`: свободно ли место. Зачем тогда уникальный индекс?
- [x] Двое могут спросить одновременно, оба увидят «свободно» и оба запишут
- [ ] Чтобы `SELECT` работал быстрее
- [ ] Незачем, проверки хватит
> Между «проверил» и «записал» есть щель. Закрыть её может только сама база.
```

## Что делать с сиротами

```pairs pg-q-032
Удаляем комнату. Что станет с её бронями?
REFERENCES rooms = удалить комнату не дадут
ON DELETE CASCADE = брони исчезнут вместе с комнатой
ON DELETE SET NULL = брони останутся, но без комнаты
> `CASCADE` хорош для частей целого: строки заказа без заказа не нужны. Для заказов покупателя он опасен.
```

```fill pg-q-033
Гость не должен занять больше одной строки на день.
---
ALTER TABLE bookings
    ADD CONSTRAINT one_visit [[UNIQUE|CHECK]] (guest, day);
> `CHECK` смотрит на одну строку и не знает о соседях. Про повторы знает только `UNIQUE`.
```

```work
Ошибку базы превращают в слова
Пользователю нельзя показывать `duplicate key value violates unique constraint`. Программа ловит ошибку, смотрит на имя ограничения и отвечает по-человечески: «Этот день уже занят». Поэтому именам ограничений уделяют внимание: `one_booking_per_day` сразу понятно и в журнале, и в коде. А код ошибки `23505` у PostgreSQL не меняется много лет.
```

## Что запомнить

- Правило, которое нельзя нарушать, живёт в базе.
- Частичный уникальный индекс: `UNIQUE … WHERE условие`.
- Давай ограничениям понятные имена.
