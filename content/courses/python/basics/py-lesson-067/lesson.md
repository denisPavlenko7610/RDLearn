# Pandas: таблицы

Таблица в тысячу строк, у каждой место, товар и цена. Посчитать по каждому месту, найти пропуски, соединить с другой таблицей — это всё делает **pandas**. Здесь первое знакомство, и примеры запускаются прямо на странице.

## Архив Горизонта

В журнале продаж часть цен не записали. Итог по отделу вышел меньше настоящего, и никто не заметил, почему.

## Таблица из текста

Таблица в pandas называется **DataFrame**. Чаще всего её читают из CSV.

```pandas run
import io
import pandas as pd

text = "place,item,price\nbar,tea,3\nbar,cake,\ndock,rope,10\n"
sales = pd.read_csv(io.StringIO(text))
print(sales)
print(sales.shape)
```

```text output
  place  item  price
0   bar   tea    3.0
1   bar  cake    NaN
2  dock  rope   10.0
(3, 3)
```

Слева появились номера строк, это **индекс**. А там, где цены не было, стоит `NaN`, то есть пропуск.

```pairs
Соедини вопрос к таблице с командой.
сколько строк и столбцов? = sales.shape
какие типы и где пропуски? = sales.info()
как выглядит начало? = sales.head()
какие средние и границы? = sales.describe()
> С этих четырёх команд начинают знакомство с любой таблицей.
```

Столбец берут по имени, а действие идёт сразу по всему столбцу.

```pandas run
import pandas as pd

sales = pd.DataFrame({
    "item": ["чай", "торт", "суп"],
    "price": [3.0, 7.0, 12.0],
    "count": [10, 2, 4],
})
sales["total"] = sales["price"] * sales["count"]
print(sales)
print(sales["total"].sum())
```

```text output
   item  price  count  total
0   чай    3.0     10   30.0
1  торт    7.0      2   14.0
2   суп   12.0      4   48.0
92.0
```

```walk
sales["total"] = sales["price"] * sales["count"]
---
Взяли два столбца целиком
> 1
Перемножили строка к строке, без цикла
> 1
Записали новым столбцом
> 1
```

## Отобрать строки

```pandas run
import pandas as pd

sales = pd.DataFrame({
    "item": ["чай", "торт", "суп"],
    "price": [3.0, 7.0, 12.0],
    "count": [10, 2, 4],
})
print(sales[sales["price"] > 5])
print(sales.loc[sales["count"] >= 4, ["item", "count"]])
print(sales.sort_values("price", ascending=False)["item"].tolist())
```

```text output
   item  price  count
1  торт    7.0      2
2   суп   12.0      4
  item  count
0  чай     10
2  суп      4
['суп', 'торт', 'чай']
```

Внутри скобок — условие, как у массива. `loc` выбирает и строки, и столбцы сразу.

```quiz py-q-897
Нужны товары дороже пяти, которых продали меньше трёх. Как записать?
- [ ] `sales[sales["price"] > 5 and sales["count"] < 3]`
- [ ] `sales["price"] > 5, sales["count"] < 3`
- [x] `sales[(sales["price"] > 5) & (sales["count"] < 3)]`
> Те же `&` и скобки, что и в NumPy.
```

```bug
Программа падает с KeyError. Какая строка виновата?
---
sales = pd.read_csv("sales.csv")
print(sales.columns.tolist())
print(sales["Price"].sum())  <-
> В таблице столбец `price` с маленькой буквы. Поэтому `columns` и печатают первым делом.
```

## Посчитать по группам

`groupby` раскладывает строки на кучки, а потом считает каждую.

```pandas run
import pandas as pd

sales = pd.DataFrame({
    "place": ["bar", "bar", "dock", "bar"],
    "price": [3.0, 7.0, 10.0, 5.0],
})
print(sales.groupby("place")["price"].sum())
print(sales.groupby("place")["price"].agg(["count", "mean", "max"]))
```

```text output
place
bar     15.0
dock    10.0
Name: price, dtype: float64
       count  mean   max
place                   
bar        3   5.0   7.0
dock       1  10.0  10.0
```

```diagram
Таблица <data> | четыре строки

bar <data> | 3, 7, 5
dock <data> | 10

Ответ <data> | bar 15, dock 10

---
Таблица -> bar: разложить
Таблица -> dock: разложить
bar -> Ответ: сложить
dock -> Ответ: сложить
> Разложить, посчитать, собрать. Эти три шага есть в каждой группировке.
```

```fill py-q-898
Средняя цена по каждому месту. Что вставить?
---
import pandas as pd
sales = pd.DataFrame({"place": ["a", "a"], "price": [2, 4]})
print(sales.[[groupby|sort_values|loc]]("place")["price"].mean())
> Сначала разложить по месту, потом считать.
```

## Пропуски

Сумма молча пропускает `NaN`. Итог выглядит обычным, а на деле он неполный.

```pandas run
import io
import pandas as pd

text = "place,item,price\nbar,tea,3\nbar,cake,\ndock,rope,10\n"
sales = pd.read_csv(io.StringIO(text))
print("сумма", sales["price"].sum())
print("без цены", sales["price"].isna().sum())
print(sales[sales["price"].isna()])
```

```text output
сумма 13.0
без цены 1
  place  item  price
1   bar  cake    NaN
```

```quiz py-q-255
Почему перед группировкой стоит посчитать пропуски?
- [x] Иначе сумма тихо получится неполной
- [ ] Pandas не читает таблицу с пропусками
- [ ] Пропуски всегда равны нулю
> Молчаливый пропуск искажает итог.
```

```pairs py-q-256
Соедини действие и метод.
прочитать CSV = read_csv
найти пропуски = isna
заполнить пропуски = fillna
сгруппировать = groupby
> Заполнять чем-то стоит только осознанно.
```

```python run
prices = [3, None, 10]
filled = [p or 0 for p in prices]
print(sum(filled) / len(filled))
known = [p for p in prices if p is not None]
print(sum(known) / len(known), "по", len(known), "из", len(prices))
```

```text output
4.333333333333333
6.5 по 2 из 3
```

В первом случае неизвестную цену посчитали нулём, и среднее съехало вниз. Второй ответ честнее: по скольким он посчитан, видно сразу.

```pairs
Соедини пропуск с тем, что с ним сделать.
забыли записать цену = найти в другой таблице или спросить
датчик молчал минуту = взять соседние значения
никто не покупал = поставить ноль, это правда ноль
нет главного поля, например кода = строку отбросить и посчитать, сколько таких
> Одного правильного способа нет. Есть вопрос: почему здесь пусто?
```

## То же без библиотеки

Чтобы понимать, что делает `groupby`, полезно один раз написать его самому.

```python run
rows = [("bar", 3), ("bar", None), ("dock", 10)]
totals, missing = {}, 0
for place, price in rows:
    if price is None:
        missing += 1
        continue
    totals[place] = totals.get(place, 0) + price
print(totals, "пропусков:", missing)
```

```text output
{'bar': 3, 'dock': 10} пропусков: 1
```

```quiz py-q-899
Когда pandas не нужен?
- [ ] Когда строк больше тысячи
- [ ] Когда есть пропуски
- [x] Когда нужно прочитать десяток строк и сложить одно число
> Библиотека большая, и ради трёх строк её не ставят.
```

## Соединить таблицы

В одной таблице продажи, в другой отделы. Соединяет их общий столбец.

```pandas run
import pandas as pd

sales = pd.DataFrame({"item": ["чай", "верёвка", "лампа"], "price": [3, 10, 25]})
kinds = pd.DataFrame({"item": ["чай", "верёвка"], "kind": ["еда", "снасти"]})

table = sales.merge(kinds, on="item", how="left")
print(table)
print("без отдела:", table["kind"].isna().sum())
```

```text output
      item  price    kind
0      чай      3     еда
1  верёвка     10  снасти
2    лампа     25     NaN
без отдела: 1
```

```quiz py-q-900
Что сделает `how="inner"`?
- [x] Оставит только товары, которые есть в обеих таблицах, и лампа пропадёт
- [ ] То же самое
- [ ] Добавит пустые строки
> Молчаливая потеря строк — главная ловушка соединения. После `merge` сверяй число строк.
```

## Нарисовать

```pandas run
import matplotlib.pyplot as plt
import pandas as pd

sales = pd.DataFrame({"place": ["бар", "док", "рынок"], "total": [15, 10, 32]})
sales.sort_values("total").plot.barh(x="place", y="total", legend=False)
plt.xlabel("выручка")
plt.show()
print("готово")
```

```text output
готово
```

```quiz py-q-901
Что видно на графике быстрее, чем в таблице?
- [ ] Имена столбцов
- [x] Во сколько раз один больше другого
- [ ] Точные значения
> Числа — в таблицу, сравнение — на график.
```

## Журнал, который не занижает

Читаем продажи, узнаём, где цены нет, берём её из прайса, и только потом считаем.

```pandas run
import io
import pandas as pd

journal = pd.read_csv(io.StringIO("""place,item,price,count
bar,tea,3,10
bar,cake,,2
dock,rope,10,1
dock,lamp,,3
bar,cake,7,1
"""))
prices = pd.DataFrame({"item": ["tea", "cake", "rope"], "list_price": [3, 7, 10]})

table = journal.merge(prices, on="item", how="left")
table["known"] = table["price"].fillna(table["list_price"])
table["total"] = table["known"] * table["count"]

print("было пропусков", journal["price"].isna().sum(), "осталось", table["known"].isna().sum())
print(table.groupby("place")["total"].sum())
print("нужно узнать цену:", table.loc[table["known"].isna(), "item"].tolist())
print("строк не потеряли:", len(table) == len(journal))
```

```text output
было пропусков 2 осталось 1
place
bar     51.0
dock    10.0
Name: total, dtype: float64
нужно узнать цену: ['lamp']
строк не потеряли: True
```

```quiz py-q-902
Почему лампу не посчитали нулём?
- [ ] Забыли
- [ ] Она бесплатная
- [x] Её цену никто не знает, и об этом сказано прямо
> Отчёт говорит и итог, и чего в нём не хватает.
```

Подробно таблицы, графики и ловушки разобраны в курсе «Анализ данных: pandas и NumPy».

```work
Сначала посмотри глазами
Первые команды с новой таблицей: `head`, `info`, `describe`, `isna().sum()`. Десять минут здесь экономят день потом. Для больших файлов рядом всё чаще стоит Polars: он быстрее, а мысли те же.
```

## Что запомнить

- `read_csv`, потом `shape`, `info()`, `head()`: сначала познакомься с таблицей.
- Столбцы считаются целиком, строки отбирают условием: `t[(…) & (…)]`.
- `groupby` раскладывает, считает и собирает.
- Сумма молча пропускает `NaN`. Считай пропуски до итога.
- После `merge` сверь число строк.
