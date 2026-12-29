# Pandas: таблицы

Прочитаем таблицу, сгруппируем строки и не потеряем пропуски.

## Архив Горизонта

В журнале продаж часть цен не записали. Итог по отделу вышел меньше настоящего, и никто не заметил, почему.

## Таблица и группировка

Pandas — библиотека для таблиц. Таблица в ней называется DataFrame. Её ставят отдельно, в браузере курса она не запускается:

```python
import io
import pandas as pd

text = "place,item,price\nbar,tea,3\nbar,cake,\ndock,rope,10\n"
table = pd.read_csv(io.StringIO(text))
print(table["price"].isna().sum())
print(table.groupby("place")["price"].sum())
```

```text
1
place
bar      3.0
dock    10.0
Name: price, dtype: float64
```

`isna()` находит пропуски. `groupby` складывает строки с одним значением колонки. Сумма по умолчанию пропуски молча пропускает, поэтому их считают отдельно.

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

## Без библиотеки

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

## Найди ошибку

```python run
prices = [3, None, 10]
filled = [p or 0 for p in prices]
print(sum(filled) / len(filled))
```

```text output
4.333333333333333
```

Неизвестную цену посчитали нулём, и среднее занижено. Среднее считают по известным значениям и сообщают, сколько пропущено.

## Что запомнить

- `groupby` объединяет строки по колонке.
- Пропуски считают и показывают.
- Ноль и неизвестное — разные вещи.
