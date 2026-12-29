# WITH: запрос по шагам

Подзапрос в подзапросе читают изнутри наружу, с карандашом. **`WITH`** даёт каждому шагу имя, и читать можно сверху вниз.

## Архив Горизонта

Инструкция Миры по запуску реактора раньше была одним предложением на две страницы. Рен дошёл до середины и забыл, кто он. Теперь там пункты.

```sql database
CREATE TABLE crew (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  job TEXT NOT NULL,
  pay INTEGER NOT NULL,
  chief_id INTEGER REFERENCES crew (id)
);
INSERT INTO crew VALUES
  (1, 'Мира', 'смотритель', 900, NULL),
  (2, 'Рен', 'механик', 700, 1),
  (3, 'Дельта', 'механик', 720, 2),
  (4, 'Кай', 'диспетчер', 650, 1),
  (5, 'Вера', 'архивариус', 620, 1),
  (6, 'Иона', 'архивариус', 640, 5);
```

## Шаги с именами

```sql run
WITH job_average AS (
    SELECT job, avg(pay) AS average
    FROM crew
    GROUP BY job
)
SELECT c.name, c.pay, a.average
FROM crew AS c
JOIN job_average AS a ON a.job = c.job
WHERE c.pay > a.average;
```

```text output
name | pay | average
Дельта | 720 | 710
Иона | 640 | 630
```

`job_average` ведёт себя как таблица, но живёт только внутри этого запроса. Такой шаг называют **CTE** (common table expression). Шагов может быть несколько, через запятую, и каждый видит предыдущие.

```order
Прочитай запрос по шагам.
1. Посчитать среднюю зарплату для каждой профессии
2. Дать этому ответу имя job_average
3. Соединить людей со средним по их профессии
4. Оставить тех, кто получает больше
> Каждый шаг можно запустить отдельно и проверить глазами.
```

## Рекурсия: идти по цепочке

Кому подчиняется Дельта? Рену, а Рен Мире. Сколько в цепочке звеньев, заранее неизвестно, и `JOIN` столько раз не напишешь.

```sql run
WITH RECURSIVE bosses AS (
    SELECT id, name, chief_id, 0 AS step
    FROM crew
    WHERE name = 'Дельта'
    UNION ALL
    SELECT c.id, c.name, c.chief_id, b.step + 1
    FROM bosses AS b
    JOIN crew AS c ON c.id = b.chief_id
)
SELECT step, name FROM bosses ORDER BY step;
```

```text output
step | name
0 | Дельта
1 | Рен
2 | Мира
```

Первая часть это начало. Вторая берёт найденное и ищет следующих. Кончились следующие, кончилась и рекурсия.

```predict sql-q-151
Сколько строк построит рекурсия?
---
WITH RECURSIVE days(n) AS (
    SELECT 1
    UNION ALL
    SELECT n + 1 FROM days WHERE n < 4
)
SELECT n FROM days;
= n
= 1
= 2
= 3
= 4
> Так строят календарь: ряд чисел или дат, к которому потом через `LEFT JOIN` приставляют данные. Тогда и пустые дни видны.
```

```bug
Запрос работает вечно. Какой строки не хватает рядом с отмеченной?
---
WITH RECURSIVE n(x) AS (
    SELECT 1
    UNION ALL
    SELECT x + 1 FROM n <-
)
SELECT x FROM n;
> Нет условия остановки: `WHERE x < 10`. А в данных с кольцом (А начальник Б, Б начальник А) спасает `UNION` вместо `UNION ALL`.
```

```quiz sql-q-152
`WITH` ускоряет запрос?
- [x] Обычно нет, он помогает читать
- [ ] Да, всегда
- [ ] Да, результат сохраняется до следующего запроса
> База чаще всего разворачивает шаги обратно в один запрос. PostgreSQL можно попросить посчитать шаг отдельно: `AS MATERIALIZED`.
```

```work
Имя шага это документация
Длинные отчёты в компаниях почти целиком состоят из `WITH`: `active_users`, `paid_orders`, `monthly`. По именам видно, что считают, и спорят не о коде, а о смысле: «почему возвраты попали в paid_orders?» Шаг, который нужен многим запросам, превращают в представление: `CREATE VIEW paid_orders AS …`.
```

## Что запомнить

- `WITH имя AS (…)` даёт имя шагу запроса.
- Шаги читают и проверяют сверху вниз.
- `WITH RECURSIVE` идёт по цепочке неизвестной длины.
