# Число, которое оказалось словом

Файлы заполняют люди, поэтому рядом с `150` стоит `150 кр.`, а вместо возраста написано «нет». Один такой гость превращает весь столбец чисел в текст.

## Архив Горизонта

Даша раздала посетителям оранжереи анкеты. В графе «возраст» нашлись «нет», «много» и 430. Последнего гостя искали два дня: вдруг правда. Оказалось, кактус.

## Как узнать беду

```pandas run
import pandas as pd

visits = pd.read_csv("visits.csv")
print(visits[["ticket", "age"]].dtypes)
print(visits["ticket"].unique())
print(visits["ticket"].head(2) * 2)
```

```text output
ticket    str
age       str
dtype: object
<StringArray>
['150', nan, '90 кр.', '120', '90', '150 кр.', '90,0', '120 кр.']
Length: 8, dtype: str
0    150150
1    150150
Name: ticket, dtype: str
```

Билеты читаются как `str`, и умножение на два повторило текст. **Программа не упала**, а просто посчитала ерунду. Поэтому `dtypes` смотрят первым делом.

## Почистить и превратить

```pandas run
import pandas as pd

visits = pd.read_csv("visits.csv")
ticket = (
    visits["ticket"]
    .str.replace(" кр.", "", regex=False)
    .str.replace(",", ".", regex=False)
    .astype(float)
)
print(ticket.dtype)
print(ticket.sum())
```

```text output
float64
4680.0
```

- **`.str`** открывает методы строк сразу для всего столбца.
- **`astype`** переводит в другой тип. Если хоть одно значение не число, он остановится с ошибкой, и это хорошо: беда видна сразу.

## Когда мусор разный

```pandas run
import pandas as pd

visits = pd.read_csv("visits.csv")
age = pd.to_numeric(visits["age"], errors="coerce")
print(age.isna().sum())
print(age.max())
```

```text output
1
430.0
```

**`pd.to_numeric`** с `errors="coerce"` превращает всё непонятное в **`NaN`**, то есть в пропуск. Сначала посчитай, сколько пропусков появилось: если половина столбца, ты потерял данные, а не мусор.

```bug da-q-101
Сумма билетов получается бессмысленной длинной строкой.
---
import pandas as pd
prices = pd.Series(["120", "150", "90"])
total = prices.sum() <-
print(total)
> Тип столбца `str`, а сумма строк это склейка: `12015090`. Сначала `prices.astype(int)`, потом `sum()`.
```

```quiz da-q-102
Когда `errors="coerce"` вреден?
- [x] Когда не посмотреть, сколько значений пропало
- [ ] Когда в столбце есть дробные числа
- [ ] Всегда: лучше чистить вручную
> Он молча стирает всё, что не понял. Одна строка `isna().sum()` до и после делает его честным.
```

## Повторяющиеся слова

```pandas run
import pandas as pd

orders = pd.read_csv("orders.csv")
before = orders["item"].memory_usage(deep=True, index=False)
orders["item"] = orders["item"].astype("category")
after = orders["item"].memory_usage(deep=True, index=False)
print(orders["item"].dtype)
print(list(orders["item"].cat.categories))
print("Памяти меньше в 10 раз и больше:", before > after * 10)
```

```text output
category
['какао', 'кофе', 'пирог', 'рагу', 'суп', 'сырники', 'чай']
Памяти меньше в 10 раз и больше: True
```

**`category`** хранит каждое слово один раз, а в строках держит короткие номера. На миллионе заказов это разница между «открылось» и «кончилась память».

```work
Тип лучше объявить при чтении
Код товара `00417` при чтении станет числом 417, и нули пропадут навсегда. Поэтому типы важных столбцов говорят сразу: `pd.read_csv("goods.csv", dtype={"code": "str"})`. Почтовые индексы, телефоны и номера договоров это тексты, хотя и состоят из цифр. Складывать их никто не будет.
```

## Что запомнить

- `str` там, где ждёшь число, значит мусор внутри.
- `astype` строгий, `to_numeric(errors="coerce")` превращает мусор в пропуск.
- После превращения посчитай пропуски.
