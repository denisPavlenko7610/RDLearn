# Копии, скорость и память

Часть старых привычек в pandas 3 перестала работать, и это к лучшему. Разберём, когда меняется оригинал, почему `apply` медленный и как уместить большой файл.

## Архив Горизонта

Дельте выдали копию ключа от города. Она заточила её под свой замок. Город открывался по-прежнему. Но у Дельты теперь есть замок, который открывает город. Комиссия думает, как это записать.

## Каждый кусок это своя копия

```pandas run
import pandas as pd

robots = pd.read_csv("robots.csv")
port = robots[robots["district"] == "Порт"]
port.loc[:, "battery"] = 100
print(port["battery"].max(), robots["battery"].max())
```

```text output
100 89
```

В pandas 3 действует правило **Copy-on-Write**: любой кусок таблицы ведёт себя как отдельная копия. Память при этом не тратится зря: настоящая копия появляется только в момент изменения. Хочешь поменять оригинал, меняй его самого.

```bug da-q-261
Роботам из порта ставят заряд 100, а таблица не меняется.
---
import pandas as pd
robots = pd.read_csv("robots.csv")
robots[robots["district"] == "Порт"]["battery"] = 100 <-
print(robots["battery"].max())
> Первые скобки создали временный кусок, поменялся он и сразу пропал. Одним шагом: `robots.loc[robots["district"] == "Порт", "battery"] = 100`.
```

```fill da-q-262
Обнули заряд у роботов старше 2027 года в исходной таблице.
---
robots[[.loc[robots["year"] < 2027, "battery"]|[robots["year"] < 2027]["battery"]|.where(robots["year"] < 2027)]] = 0
> Условие и столбец в одном `loc`. Любая запись из двух пар скобок меняет временный кусок.
```

## Почему apply медленный

```pandas run
import time
import numpy as np
import pandas as pd

table = pd.DataFrame({"price": np.arange(20_000.0), "quantity": 2})

start = time.perf_counter()
slow = table.apply(lambda row: row["price"] * row["quantity"], axis=1)
slow_time = time.perf_counter() - start

start = time.perf_counter()
fast = table["price"] * table["quantity"]
fast_time = time.perf_counter() - start

print("Ответ одинаковый:", slow.equals(fast))
print("Столбцами быстрее в 20 раз и больше:", slow_time > fast_time * 20)
```

```text output
Ответ одинаковый: True
Столбцами быстрее в 20 раз и больше: True
```

**`apply(axis=1)`** это цикл в красивой обёртке: на каждую строку создаётся маленькая Series и зовётся функция Python. Сначала ищи готовое действие со столбцами: арифметику, `np.where`, `.str`, `.dt`, `map` по словарю.

```pandas run
import pandas as pd

robots = pd.read_csv("robots.csv")
bonus = {"грузчик": 10, "курьер": 5}
robots["bonus"] = robots["kind"].map(bonus).fillna(0).astype(int)
print(robots[["robot", "kind", "bonus"]].head(3))
```

```text output
  robot     kind  bonus
0  Р-01  грузчик     10
1  Р-02  уборщик      0
2  Р-03   курьер      5
```

**`map`** со словарём заменяет длинный `if` для каждой строки.

```quiz da-q-263
Что из этого работает со столбцом целиком, без цикла Python?
- [x] `np.where(t["a"] > 0, "да", "нет")`
- [ ] `t.apply(lambda row: "да" if row["a"] > 0 else "нет", axis=1)`
- [ ] `[("да" if a > 0 else "нет") for a in t["a"]]`
> Два последних способа дают тот же ответ, но на миллионе строк ждать придётся куда дольше.
```

## Файл больше памяти

```pandas run
import pandas as pd

total = 0
for part in pd.read_csv("orders.csv", usecols=["price", "quantity"], chunksize=100):
    total += (part["price"] * part["quantity"]).sum()
print(total)
```

```text output
42540
```

- **`usecols`** читает только нужные столбцы.
- **`chunksize`** отдаёт файл кусками, и в памяти лежит один кусок.
- Складывать по кускам можно сумму и количество. Медиану так не собрать.

```work
Когда pandas уже мало
До нескольких миллионов строк pandas справляется на обычном ноутбуке. Дальше берут **Polars** или **DuckDB**: они считают на всех ядрах и сами решают, какие столбцы читать. А ещё CSV меняют на **Parquet**: файл в несколько раз меньше, хранит типы и открывается гораздо быстрее. Мысли при этом те же: столбцы, группы, соединения.
```

## Что запомнить

- Кусок таблицы живёт отдельно. Оригинал меняют одним `loc`.
- `apply(axis=1)` это цикл, сначала ищи действие со столбцами.
- `usecols`, `category` и `chunksize` экономят память.
