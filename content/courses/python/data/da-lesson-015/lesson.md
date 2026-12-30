# Сравнить с группой

Бывает, строки схлопывать нельзя: нужно у каждой узнать, какая она внутри своей группы. Для этого есть **`transform`**: он считает итог группы и раздаёт его обратно всем её строкам.

## Архив Горизонта

Арсен хвалился, что бегает быстрее среднего. Уточнили, среднего кого. Оказалось, среднего по оранжерее. Фикус сошёл с дистанции на первом круге.

## agg и transform

```pandas run
import pandas as pd

robots = pd.read_csv("robots.csv")
print(robots.groupby("kind")["battery"].mean())

robots["kind_average"] = robots.groupby("kind")["battery"].transform("mean")
robots["better"] = robots["battery"] > robots["kind_average"]
print(robots[["robot", "kind", "battery", "kind_average", "better"]].head(5))
```

```text output
kind
грузчик     73.333333
курьер      81.333333
садовник    59.000000
уборщик     51.000000
Name: battery, dtype: float64
  robot      kind  battery  kind_average  better
0  Р-01   грузчик       89     73.333333    True
1  Р-02   уборщик       43     51.000000   False
2  Р-03    курьер       85     81.333333    True
3  Р-04   грузчик       81     73.333333    True
4  Р-05  садовник       77     59.000000    True
```

`mean()` дал четыре строки, по одной на вид. **`transform("mean")`** дал десять, по одной на робота, и индекс совпал с таблицей. Поэтому ответ сразу ложится новым столбцом.

```quiz da-q-151
Нужно найти заказы дороже среднего **своего** канала. Что взять?
- [x] `transform("mean")`, потом сравнить столбцы
- [ ] `agg("mean")`, потом сравнить столбцы
- [ ] `orders["total"].mean()`
> После `agg` строк три, и сравнить их с 323 заказами построчно нельзя. Общее среднее не знает про каналы.
```

## Доля внутри группы

```pandas run
import pandas as pd

repairs = pd.read_csv("repairs.csv")
costs = repairs.groupby(["robot", "part"], as_index=False)["cost"].sum()
costs["share"] = costs["cost"] / costs.groupby("robot")["cost"].transform("sum")
print(costs[costs["share"] > 0.6].round(2))
```

```text output
   robot    part  cost  share
13  Р-04    рука  1310   0.60
19  Р-06    рука  1680   0.68
33  Р-10  датчик   520   1.00
```

Получились роботы, у которых одна деталь съела больше шестидесяти процентов ремонта.

## Место в группе

```pandas run
import pandas as pd

robots = pd.read_csv("robots.csv")
robots["place"] = robots.groupby("kind")["hours"].rank(ascending=False).astype(int)
print(robots[robots["place"] == 1][["kind", "robot", "hours"]])
```

```text output
       kind robot  hours
0   грузчик  Р-01   7379
2    курьер  Р-03   7765
6   уборщик  Р-07   8380
8  садовник  Р-09   4536
```

**`rank`** раздаёт места внутри группы. Ещё три полезных жителя: `cumcount()` нумерует строки группы, `cumsum()` копит сумму, `head(2)` после `groupby` берёт первые две строки каждой группы.

```pairs da-q-152
Что ответит каждая запись, если роботов 10, а видов 4?
groupby("kind")["hours"].sum() = Четыре числа
groupby("kind")["hours"].transform("sum") = Десять чисел, внутри группы одинаковые
groupby("kind")["hours"].rank() = Десять чисел, места внутри группы
groupby("kind").head(1) = Четыре строки исходной таблицы
> Спроси себя, сколько строк нужно в ответе. Это сразу выбирает метод.
```

```predict da-q-153
Что напечатает программа?
---
import pandas as pd

t = pd.DataFrame({"team": ["а", "а", "б"], "points": [10, 30, 5]})
t["share"] = t["points"] / t.groupby("team")["points"].transform("sum")
print(t["share"].tolist())
= [0.25, 0.75, 1.0]
> У команды «а» сумма 40, у «б» 5. Каждая строка поделилась на сумму своей команды.
```

```work
В SQL это окна
Тот же приём в базах данных называется **оконной функцией**: `avg(battery) OVER (PARTITION BY kind)`. Его очень любят на собеседованиях. Вопрос «найди три самых дорогих товара в каждой категории» решается через `rank` в обоих мирах, меняется только запись.
```

## Что запомнить

- `agg` схлопывает группу, `transform` раздаёт итог её строкам.
- Доля в группе это значение, делённое на `transform("sum")`.
- `rank` даёт место внутри группы.
