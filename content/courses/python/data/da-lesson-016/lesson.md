# Две таблицы в одну

В поездках записан код линии `A`, а её название и длина лежат в другом файле. **`merge`** соединяет таблицы по общему столбцу, он называется **ключом**.

## Архив Горизонта

Даша сводила две картотеки: кто потерял зонт и кто нашёл. Свела по цвету. Чёрных зонтов оказалось сорок, и каждый владелец получил по сорок зонтов. Дождя в тот месяц не было.

## Соединить по ключу

```pandas run
import pandas as pd

rides = pd.read_csv("rides.csv")
lines = pd.read_csv("lines.csv")
full = rides.merge(lines, on="line")
print(full[["date", "line", "name", "passengers", "length_km"]].head(3))
print(len(rides), len(full))
```

```text output
         date line          name  passengers  length_km
0  2032-03-01    A        Кольцо         958       14.5
1  2032-03-01    B          Порт         622        8.2
2  2032-03-01    C  Обсерватория         297       12.0
276 276
```

К каждой поездке приехало название её линии. Строк столько же, сколько было: у каждой поездки ровно одна линия.

## Кого взять, если пары нет

```pandas run
import pandas as pd

lines = pd.read_csv("lines.csv")
total = pd.read_csv("rides.csv").groupby("line", as_index=False)["passengers"].sum()

print(lines.merge(total, on="line")["name"].tolist())
print(lines.merge(total, on="line", how="left")[["name", "passengers"]])
```

```text output
['Кольцо', 'Порт', 'Обсерватория']
           name  passengers
0        Кольцо     81131.0
1          Порт     57520.0
2  Обсерватория     34721.0
3     Космодром         NaN
```

- **`how="inner"`** стоит по умолчанию: остаются только те, кто нашёл пару.
- **`how="left"`** берёт все строки левой таблицы. Кому пары не досталось, получает `NaN`.
- Линия «Космодром» ещё не ездит. Внутреннее соединение молча её потеряло.

```quiz da-q-161
Нужен отчёт обо **всех** товарах, даже о тех, что ни разу не продались. Слева товары, справа продажи. Что выбрать?
- [x] `how="left"`
- [ ] `how="inner"`
- [ ] Порядок и `how` не важны
> Внутреннее соединение выбросит непроданные, а они в таком отчёте самое интересное.
```

## Строк стало больше

```pandas run
import pandas as pd

owners = pd.DataFrame({"color": ["чёрный", "чёрный", "жёлтый"], "owner": ["Рен", "Кай", "Мира"]})
found = pd.DataFrame({"color": ["чёрный", "чёрный", "жёлтый"], "place": ["парк", "порт", "кафе"]})
print(owners.merge(found, on="color"))
```

```text output
    color owner place
0  чёрный   Рен  парк
1  чёрный   Рен  порт
2  чёрный   Кай  парк
3  чёрный   Кай  порт
4  жёлтый  Мира  кафе
```

Ключ повторился с обеих сторон, и получились все пары: два на два. Суммы после такого соединения **удваиваются**, а программа молчит.

```pandas run crash
import pandas as pd

rides = pd.read_csv("rides.csv")
lines = pd.DataFrame({"line": ["A", "A", "B"], "name": ["Кольцо", "Круг", "Порт"]})
rides.merge(lines, on="line", validate="many_to_one")
```

**`validate="many_to_one"`** обещает, что справа ключи не повторяются. Обещание нарушено, и pandas останавливается вместо тихой ошибки.

```pandas run
import pandas as pd

robots = pd.read_csv("robots.csv")
repairs = pd.read_csv("repairs.csv").query("part == 'рука'")
check = robots.merge(repairs, on="robot", how="left", indicator=True, validate="one_to_many")
print(check["_merge"].value_counts())
```

```text output
_merge
both          10
left_only      3
right_only     0
Name: count, dtype: int64
```

**`indicator=True`** дописывает, откуда строка: `both` нашла пару, `left_only` осталась одна. Здесь видно, сколько роботов ни разу не чинили руку.

```fill da-q-162
В одной таблице столбец называется `robot`, в другой `code`.
---
robots.merge(log, [[left_on="robot", right_on="code"|on="robot", with="code"|key=["robot", "code"]]])
> Когда имена ключей разные, их называют отдельно: `left_on` и `right_on`.
```

```work
Три проверки после merge
Сколько строк было и стало. Сколько пропусков появилось в новых столбцах. Сошлась ли главная сумма. Половина неверных отчётов рождается здесь: код товара записан как `7` в одной таблице и как `"007"` в другой, и пары просто не нашлись. Если таблицы одинаковые по столбцам и их нужно сложить стопкой, это `pd.concat`, а не `merge`.
```

## Что запомнить

- `merge` соединяет по ключу, `how` решает судьбу тех, кто без пары.
- Повторы ключа с обеих сторон размножают строки.
- `validate` и `indicator` ловят тихие ошибки.
