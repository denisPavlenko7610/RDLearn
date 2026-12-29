# Подсчёты: COUNT, SUM, AVG

Сколько заказов? На какую сумму? Какой самый дорогой? Такие вопросы превращают много строк в **одну**.

## Архив Горизонта

Сэм считает выручку в уме, пока режет лук. Сумма каждый раз новая, слёзы каждый раз настоящие.

```sql database
CREATE TABLE orders (id INTEGER PRIMARY KEY, guest TEXT NOT NULL, dish TEXT NOT NULL, price INTEGER NOT NULL, day TEXT NOT NULL);
INSERT INTO orders VALUES
  (1, 'Кай', 'уха', 8, '2291-03-01'),
  (2, 'Рен', 'пирог', 5, '2291-03-01'),
  (3, 'Кай', 'пирог', 5, '2291-03-02'),
  (4, 'Мира', 'чай', 2, '2291-03-02'),
  (5, 'Рен', 'уха', 8, '2291-03-02'),
  (6, 'Кай', 'чай', 2, '2291-03-03'),
  (7, 'Рен', 'пирог', 5, '2291-03-04');
```

## Одна строка вместо многих

```sql run
SELECT count(*) AS orders, sum(price) AS total, avg(price) AS average, min(price) AS cheapest, max(price) AS dearest
FROM orders;
```

```text output
orders | total | average | cheapest | dearest
7 | 35 | 5 | 2 | 8
```

**Агрегатная функция** берёт все отобранные строки и отдаёт одно значение. `WHERE` срабатывает раньше: сначала отобрали, потом посчитали.

```sql run
SELECT count(*) AS pies, round(avg(price), 1) AS average
FROM orders
WHERE dish = 'пирог';
```

```text output
pies | average
3 | 5
```

```pairs
Что посчитает?
count(*) = Все строки
count(place) = Строки, где place не NULL
count(DISTINCT guest) = Сколько разных гостей
sum(price) = Сумму по колонке
> Агрегаты пропускают `NULL`. Поэтому `avg` делит на число **известных** значений, а не на все строки.
```

```predict sql-q-051
Сколько заказов и сколько гостей?
---
SELECT count(guest) AS orders, count(DISTINCT guest) AS guests
FROM orders;
= orders | guests
= 7 | 3
> Заказов много, а людей трое.
```

## Когда считать нечего

```sql run
SELECT count(*) AS n, sum(price) AS total, coalesce(sum(price), 0) AS safe
FROM orders
WHERE dish = 'борщ';
```

```text output
n | total | safe
0 | NULL | 0
```

Строк нет, но ответ есть: одна строка. `count` честно говорит 0, а `sum` отвечает `NULL`. Хочешь ноль, оберни в `coalesce`.

```bug
SQLite что-то ответит, а PostgreSQL откажется. Какая строка сомнительна?
---
SELECT guest, sum(price) <-
FROM orders;
> Сумма одна, а гостей много: чьё имя показать? Нужна группировка из следующего урока.
```

```quiz sql-q-052
Нужен самый дорогой заказ целиком: гость и блюдо. Что напишешь?
- [x] `ORDER BY price DESC LIMIT 1`
- [ ] `SELECT guest, dish, max(price) FROM orders`
- [ ] `WHERE price = max(price)`
> `max` отдаёт число, а не строку. В `WHERE` агрегат нельзя: там строки ещё отбирают.
```

```work
count(*) не бесплатный
На таблице в сто миллионов строк PostgreSQL прочитает их все, чтобы посчитать. Поэтому счётчики на страницах показывают приблизительно («больше 10 000») или хранят отдельно. А спор «count(1) быстрее count(*)» давно закрыт: разницы нет.
```

## Что запомнить

- Агрегат превращает много строк в одно значение.
- `count(*)` считает строки, `count(колонка)` только непустые.
- Сумма пустоты это `NULL`, а не ноль.
