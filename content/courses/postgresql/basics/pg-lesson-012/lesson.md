# Особые индексы: частичный, по выражению, GIN

Обычный индекс хранит колонку целиком. Но иногда нужна одна сотая таблицы, иногда не сама колонка, а результат функции, а иногда то, что лежит внутри массива.

## Архив Горизонта

Сэм подписал все коробки на складе. Потом понял, что ищет всегда одну: «не открывать». Остальные девятьсот девяносто девять подписей он теперь читает, когда грустно.

```postgres database
CREATE TABLE products (
    id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name text NOT NULL,
    tags text[] NOT NULL,
    data jsonb NOT NULL
);
INSERT INTO products (name, tags, data)
SELECT 'товар ' || n,
       ARRAY['полка' || n % 200, CASE WHEN n % 2 = 0 THEN 'новое' ELSE 'старое' END],
       jsonb_build_object('color', 'цвет' || n % 300, 'weight', n % 50)
FROM generate_series(1, 20000) AS n;
ANALYZE products;
```

## GIN: много значений в одной клетке

```postgres run
CREATE INDEX products_tags ON products USING gin (tags);
CREATE INDEX products_data ON products USING gin (data jsonb_path_ops);

EXPLAIN (COSTS OFF)
SELECT id FROM products WHERE tags @> '{полка7}';

EXPLAIN (COSTS OFF)
SELECT id FROM products WHERE data @> '{"color": "цвет7"}';
```

```text output
QUERY PLAN
Bitmap Heap Scan on products
  Recheck Cond: (tags @> '{полка7}'::text[])
  ->  Bitmap Index Scan on products_tags
        Index Cond: (tags @> '{полка7}'::text[])

QUERY PLAN
Bitmap Heap Scan on products
  Recheck Cond: (data @> '{"color": "цвет7"}'::jsonb)
  ->  Bitmap Index Scan on products_data
        Index Cond: (data @> '{"color": "цвет7"}'::jsonb)
```

`jsonb_path_ops` делает индекс меньше: он умеет только `@>`, зато быстрее.

**GIN** устроен как указатель в конце книги: для каждого слова список страниц. Он подходит массивам, `jsonb` и поиску по тексту. Оператор тоже важен: `@>` индекс понимает, а `'полка7' = ANY (tags)` нет.

## По выражению

```postgres run
CREATE INDEX products_weight ON products (((data ->> 'weight')::int));
ANALYZE products;

EXPLAIN (COSTS OFF)
SELECT id FROM products WHERE (data ->> 'weight')::int = 49;
```

```text output
QUERY PLAN
Bitmap Heap Scan on products
  Recheck Cond: (((data ->> 'weight'::text))::integer = 49)
  ->  Bitmap Index Scan on products_weight
        Index Cond: (((data ->> 'weight'::text))::integer = 49)
```

Индекс хранит результат выражения. Условие в запросе должно повторять его точно.

## Частичный

```postgres run
CREATE INDEX products_heavy ON products (name) WHERE (data ->> 'weight')::int = 49;

SELECT pg_relation_size('products_pkey') / pg_relation_size('products_heavy') AS times_smaller;
```

```text output
times_smaller
14
```

**Частичный индекс** хранит только строки под условием. Заказов в статусе «ждёт» всегда мало, а ищут их постоянно, и такой индекс помещается в памяти целиком.

```pairs pg-q-121
Какой индекс поставить?
поиск почты без учёта регистра = по выражению lower(email)
необработанные заказы среди миллиона готовых = частичный с WHERE
метки в массиве = GIN
последние заказы гостя = обычный на две колонки
> Сначала смотри на условие запроса, потом выбирай индекс. Не наоборот.
```

```bug pg-q-122
Индекс на почту есть, а план всё равно Seq Scan.
---
CREATE INDEX users_email ON users (email);

SELECT id FROM users
WHERE lower(email) = 'ren@horizon.city'; <-
> Индекс хранит `email`, а ищут `lower(email)`. Нужен индекс `ON users (lower(email))`.
```

```quiz pg-q-123
`WHERE name LIKE '%лампа%'` и обычный индекс на `name`. Поможет?
- [ ] Да, индекс ускоряет любой поиск
- [x] Нет: слово может стоять где угодно, начала для поиска нет
- [ ] Только если имён мало
> Начало `'лампа%'` обычный индекс ещё умеет, при нужной настройке. Для середины слова берут `pg_trgm` с GIN.
```

```work
Индекс на внешний ключ не появится сам
Первичный ключ и `UNIQUE` создают индекс автоматически. А `REFERENCES` нет. Удаляешь гостя, и база проверяет все заказы: не осталось ли его строк. Без индекса это чтение всей таблицы на каждое удаление. Поэтому внешнему ключу почти всегда дают индекс, и это частый вопрос на собеседовании.
```

## Что запомнить

- GIN для массивов, `jsonb` и слов.
- Индекс по выражению работает, если условие то же самое.
- Частичный индекс маленький, потому что хранит только нужное.
