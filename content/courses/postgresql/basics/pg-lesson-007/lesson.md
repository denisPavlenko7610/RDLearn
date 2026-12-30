# JSONB: документ внутри таблицы

События приходят разные: у заказа есть блюда, у входа есть устройство. Заводить колонку на каждое поле тяжело. **`jsonb`** хранит документ целиком и умеет искать внутри.

## Архив Горизонта

Иона завела коробку «Разное». Через год в ней лежало всё, включая вторую коробку «Разное». Тогда Иона придумала правило: в «Разное» можно класть что угодно, но имя хозяина пишем снаружи.

```postgres database
CREATE TABLE events (
    id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    data jsonb NOT NULL
);
INSERT INTO events (data) VALUES
    ('{"type": "order", "guest": {"name": "Мира", "vip": true}, "items": ["чай", "пирог"], "total": 230}'),
    ('{"type": "order", "guest": {"name": "Рен"}, "items": ["суп"], "total": 210}'),
    ('{"type": "login", "guest": {"name": "Кай"}, "device": "радио"}');
```

## Прочитать поле

```postgres run
SELECT data ->> 'type' AS type,
       data -> 'guest' ->> 'name' AS guest,
       (data ->> 'total')::int AS total
FROM events
ORDER BY id;
```

```text output
type | guest | total
order | Мира | 230
order | Рен | 210
login | Кай | NULL
```

- **`->`** возвращает JSON. По нему можно идти глубже.
- **`->>`** возвращает текст. Чтобы посчитать, переведи его: `(…)::int`.
- Поля нет, значит `NULL`, без ошибки.

```bug pg-q-071
Хотели заказы Миры, пришло пусто.
---
SELECT id FROM events
WHERE data -> 'guest' -> 'name' = 'Мира'; <-
> Слева JSON, а справа не JSON. Последним шагом нужна двойная стрелка: `data -> 'guest' ->> 'name' = 'Мира'`.
```

## Найти по содержимому

```postgres run
SELECT id
FROM events
WHERE data @> '{"guest": {"vip": true}}';

SELECT id
FROM events
WHERE data -> 'items' ? 'суп';
```

```text output
id
1

id
2
```

- **`@>`** значит «содержит такой кусок».
- **`?`** значит «есть такой ключ или строка в массиве».

Оба умеют пользоваться индексом **GIN**, о нём будет в следующем модуле.

## Развернуть массив и изменить поле

```postgres run
SELECT id, item
FROM events, jsonb_array_elements_text(data -> 'items') AS item
ORDER BY id, item;

UPDATE events
SET data = jsonb_set(data, '{guest,vip}', 'true')
WHERE id = 2
RETURNING data -> 'guest' AS guest;
```

```text output
id | item
1 | пирог
1 | чай
2 | суп

guest
{"vip": true, "name": "Рен"}
```

Внутри `jsonb` порядок ключей не сохраняется, повторы убираются. Есть ещё тип `json`, он хранит текст как есть, и для работы его почти не берут.

```compare sql
SELECT data -> 'guest' ->> 'name' FROM events;
=== csharp
var name = doc.RootElement.GetProperty("guest").GetProperty("name").GetString();
> В C# поле без значения даст исключение, в PostgreSQL будет `NULL`. Entity Framework умеет писать такой запрос сам: `e.Data.Guest.Name`.
=== python
name = data.get("guest", {}).get("name")
> `->` это `get`, который не падает. Драйвер psycopg отдаёт `jsonb` сразу как словарь.
=== javascript typescript
const name = data.guest?.name;
> Каждая стрелка работает как `?.`: нет поля, получишь `NULL`. Драйвер `pg` отдаёт `jsonb` сразу как объект.
=== java
String name = data.path("guest").path("name").asText();
> `->` похож на `path` из Jackson: пустоту возвращает без исключения.
=== kotlin
val name = data["guest"]?.get("name")?.asText()
> Стрелка ведёт себя как `?.`: на пустоте вернёт `NULL`.
=== swift
let name = event.guest?.name
> Стрелка это `?.`. Разница: Swift проверил поле при сборке, а база узнает о нём только в запросе.
=== php
$name = $data['guest']['name'] ?? null;
> Стрелки ведут себя как `??`: пропавшее поле станет `NULL`.
=== go
name := event.Guest.Name
> В Go пропавшее поле станет пустой строкой, в PostgreSQL это `NULL`. Не перепутай их при чтении.
=== rust
let name = data["guest"]["name"].as_str();
> В `serde_json` индексация тоже не падает: нет поля, вернётся `Null`, а `as_str` даст `None`.
=== cpp c
auto name = data["guest"].value("name", "");
> Проверять каждый шаг не нужно: `->` на пустоте вернёт `NULL`.
```

```quiz pg-q-072
Когда поле лучше вынести из `jsonb` в обычную колонку?
- [x] По нему часто ищут, соединяют таблицы или оно есть у каждой строки
- [ ] Всегда, `jsonb` это ошибка
- [ ] Когда в документе больше пяти полей
> Колонке можно дать тип, `NOT NULL` и связь с другой таблицей. Документу внутри этого не пообещать.
```

```work
Золотая середина
Обычно таблица выглядит так: `id`, `user_id`, `created_at` и ещё пара важных колонок, а рядом одна `data jsonb` для всего, что меняется от случая к случаю. Так хранят настройки, ответы чужих сервисов, свойства товаров. Целую базу в одной колонке `jsonb` не делают: отдельный документ нельзя обновить частично, он каждый раз переписывается целиком.
```

## Что запомнить

- `->` даёт JSON, `->>` даёт текст.
- `@>` ищет документ, который содержит кусок.
- Важное в колонках, разное в `jsonb`.
