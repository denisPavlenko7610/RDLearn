# Даты без путаницы

Пока дата лежит текстом, её нельзя ни вычесть, ни спросить день недели. **`pd.to_datetime`** превращает текст в настоящие моменты времени.

## Архив Горизонта

Тимур назначил сбор на 04.06. Половина пришла четвёртого июня, половина ждала с шестого апреля. Вторые уже построили на площади шалаш и завели огород.

## Текст стал датой

```pandas run
import pandas as pd

orders = pd.read_csv("orders.csv", parse_dates=["time"])
print(orders["time"].dtype)
first = orders.loc[0, "time"]
print(first)
print(first.hour, first.day_name())
print(orders["time"].max() - orders["time"].min())
```

```text output
datetime64[us]
2032-05-03 08:33:00
8 Monday
13 days 11:36:00
```

- **`parse_dates`** просит `read_csv` сразу разобрать столбец.
- Разность двух дат это **`Timedelta`**, промежуток времени.

## Части даты

```pandas run
import pandas as pd

orders = pd.read_csv("orders.csv", parse_dates=["time"])
print(orders["time"].dt.hour.value_counts().head(3))
weekend = orders["time"].dt.dayofweek >= 5
print(f"{weekend.mean():.0%}")
```

```text output
time
12    52
8     43
18    39
Name: count, dtype: int64
36%
```

**`.dt`** это то же, что `.str`, только для дат: `dt.hour`, `dt.month`, `dt.date`, `dt.dayofweek`. Понедельник считается нулём, суббота это 5.

```quiz da-q-131
Как узнать заказы, сделанные вечером, после 18:00?
- [x] `orders[orders["time"].dt.hour >= 18]`
- [ ] `orders[orders["time"].hour >= 18]`
- [ ] `orders[orders["time"] >= "18:00"]`
> У столбца части даты лежат за `.dt`. Без него ищут метод у самого столбца и не находят.
```

## Два формата в одном файле

```pandas run
import pandas as pd

visits = pd.read_csv("visits.csv")
print(visits["date"].iloc[[0, 7]].tolist())

iso = pd.to_datetime(visits["date"], format="%Y-%m-%d", errors="coerce")
dotted = pd.to_datetime(visits["date"], format="%d.%m.%Y", errors="coerce")
date = iso.fillna(dotted)
print(date.isna().sum())
print(date.min(), date.max())
```

```text output
['2032-06-07', '01.06.2032']
0
2032-06-01 00:00:00 2032-06-21 00:00:00
```

- **`format`** говорит точно, где день, а где месяц. Угадывать `04.06` pandas не должен.
- Каждый формат разобрал свои строки, а `fillna` сложил две половинки.

```bug da-q-132
Даты посещений вида `04.06.2032` это июнь, а в отчёте оказался апрель.
---
import pandas as pd
text = pd.Series(["04.06.2032", "05.06.2032"])
date = pd.to_datetime(text) <-
print(date.dt.month.tolist())
> Без подсказки первым считается месяц, как принято в США. Нужен `format="%d.%m.%Y"` или `dayfirst=True`.
```

## Сдвиги

```pandas run
import pandas as pd

repairs = pd.read_csv("repairs.csv", parse_dates=["date"])
last = repairs["date"].max()
month_ago = last - pd.Timedelta(days=30)
print((repairs["date"] > month_ago).sum())
print(last + pd.DateOffset(months=1))
```

```text output
11
2032-07-02 00:00:00
```

`Timedelta` это точное число дней и часов. **`DateOffset`** шагает по календарю: месяц бывает разным.

```work
Время хранят в UTC
Осенью, в ночь перевода часов, время 03:30 случается дважды, а весной ни разу. Поэтому серверы пишут время в UTC, а в местное переводят только для показа: `time.dt.tz_localize("UTC").dt.tz_convert("Europe/Kyiv")`. А формат `2032-06-04`, где год впереди, спасает от споров о дне и месяце: его понимают все одинаково.
```

## Что запомнить

- Дату разбирают через `parse_dates` или `to_datetime` с точным `format`.
- Части даты лежат за `.dt`.
- `Timedelta` это часы и дни, `DateOffset` это календарь.
