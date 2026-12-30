# Отчёты по времени без дыр

График по часам выглядит честно, пока не заметишь: часов, когда ничего не случилось, на нём нет. `GROUP BY` не создаёт строк из пустоты. Создадим их сами.

## Архив Горизонта

Кай показал отчёт: «Маяк говорит каждый час». Иона посчитала пальцы на картинке. Одного часа не хватало. Час нашёлся: он просто ничего не сказал, и его не позвали.

```postgres database
CREATE TABLE signals (
    id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    source text NOT NULL,
    at timestamp NOT NULL,
    power int NOT NULL
);
INSERT INTO signals (source, at, power) VALUES
    ('маяк', '2092-04-01 08:05', 40),
    ('маяк', '2092-04-01 08:50', 60),
    ('чайник', '2092-04-01 10:15', 5),
    ('маяк', '2092-04-01 11:30', 70);
```

## Округлить время: date_trunc

```postgres run
SELECT date_trunc('hour', at) AS hour, count(*) AS n
FROM signals
GROUP BY hour
ORDER BY hour;
```

```text output
hour | n
2092-04-01 08:00:00 | 2
2092-04-01 10:00:00 | 1
2092-04-01 11:00:00 | 1
```

**`date_trunc('hour', …)`** отрезает минуты. Так же работают `day`, `week`, `month`. Девяти часов в ответе нет: сигналов не было.

## Ряд значений: generate_series

```postgres run
SELECT h::time AS hour
FROM generate_series(
    timestamp '2092-04-01 08:00',
    '2092-04-01 11:00',
    interval '1 hour'
) AS h;
```

```text output
hour
08:00:00
09:00:00
10:00:00
11:00:00
```

**`generate_series`** выдаёт строки от начала до конца с шагом. **`interval`** это промежуток времени: `'1 hour'`, `'2 days'`, `'1 month'`.

```walk #1
SELECT h::time AS hour, count(s.id) AS n
FROM generate_series(
    timestamp '2092-04-01 08:00', '2092-04-01 11:00', interval '1 hour'
) AS h
LEFT JOIN signals AS s
    ON s.at >= h AND s.at < h + interval '1 hour'
GROUP BY h
ORDER BY h;
---
Сначала сетка: все часы, хоть с сигналами, хоть без.
> 2-4
К каждому часу цепляем его сигналы. Левое соединение оставит и пустой час.
> 5-6
Начало входит, конец нет. Иначе сигнал ровно в 9:00 посчитают дважды.
> 6
Считаем `s.id`, а не звёздочку: для пустого часа `count(*)` дал бы 1.
> 1
```

```postgres run
SELECT h::time AS hour, count(s.id) AS n
FROM generate_series(
    timestamp '2092-04-01 08:00', '2092-04-01 11:00', interval '1 hour'
) AS h
LEFT JOIN signals AS s
    ON s.at >= h AND s.at < h + interval '1 hour'
GROUP BY h
ORDER BY h;
```

```text output
hour | n
08:00:00 | 2
09:00:00 | 0
10:00:00 | 1
11:00:00 | 1
```

```quiz pg-q-062
Нужны сигналы за 1 апреля. Какое условие верное?
- [ ] `at BETWEEN '2092-04-01' AND '2092-04-01 23:59:59'`
- [x] `at >= '2092-04-01' AND at < '2092-04-02'`
- [ ] `at = '2092-04-01'`
> `BETWEEN` потеряет последнюю секунду с дробью. Полуоткрытый промежуток не теряет ничего и дружит с индексом.
```

```order pg-q-063
Как строят отчёт без дыр.
1. Создать сетку промежутков через generate_series
2. Присоединить данные через LEFT JOIN
3. Сгруппировать по промежутку
4. Посчитать колонку из данных, а не звёздочку
> Сначала сетка, потом данные. Наоборот пустые часы уже не вернуть.
```

```work
Месяц это не тридцать дней
`'2092-01-31'::date + interval '1 month'` даст 29 февраля: базе известен високосный год, а умножению на 30 нет. Поэтому подписку продлевают через `interval '1 month'` от первой даты оплаты, а не от прошлой. Иначе платёж 31 числа навсегда уползёт на 28.
```

## Что запомнить

- `date_trunc` округляет время до промежутка.
- `generate_series` + `LEFT JOIN` показывают и пустые часы.
- Границы промежутка: начало `>=`, конец `<`.
