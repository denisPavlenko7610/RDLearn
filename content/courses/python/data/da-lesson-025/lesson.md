# Повезло или правда лучше

Половине пассажиров показали старую кнопку «купить билет», половине новую. У новой покупок больше. Это кнопка хороша или просто так легли карты?

## Архив Горизонта

Аравинд сравнил два лифта: левый приезжает быстрее. Весь дом пересел на левый. Теперь быстрее приезжает правый. Аравинд попросил больше ничего не сравнивать вслух.

## Что получилось

```pandas run
import pandas as pd

test = pd.read_csv("experiment.csv")
report = test.groupby("group")["bought"].agg(["count", "sum", "mean"])
print(report)
print(round(report["mean"].diff().iloc[-1], 3))
```

```text output
       count  sum      mean
group                      
A        300   35  0.116667
B        300   48  0.160000
0.043
```

- Группа A видела старую кнопку, B новую, по 300 человек. Кому что досталось, решил случай.
- **Конверсия** это доля купивших. У B она выше на 4 с лишним процентных пункта.

## Мир, где кнопка ни при чём

Представим, что кнопка не влияет вовсе. Тогда буквы A и B это просто наклейки, и их можно **перемешать**: разница после этого возникнет только случайно.

```pandas run
import numpy as np
import pandas as pd

test = pd.read_csv("experiment.csv")
bought = test["bought"].to_numpy()
is_b = (test["group"] == "B").to_numpy()
real = bought[is_b].mean() - bought[~is_b].mean()

rng = np.random.default_rng(1)
fake = []
for _ in range(2000):
    mixed = rng.permutation(is_b)
    fake.append(bought[mixed].mean() - bought[~mixed].mean())
fake = np.array(fake)

print(round(real, 3))
print((np.abs(fake) >= abs(real)).mean().round(3))
```

```text output
0.043
0.152
```

- **`permutation`** перемешивает наклейки, покупки остаются на месте.
- Последнее число это **p-значение**: как часто чистый случай даёт разницу не меньше нашей.
- Вышло больше 0.05, то есть чаще одного раза из двадцати. Уверенно сказать «новая лучше» пока нельзя.

```pandas run
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

test = pd.read_csv("experiment.csv")
bought = test["bought"].to_numpy()
is_b = (test["group"] == "B").to_numpy()
real = bought[is_b].mean() - bought[~is_b].mean()
rng = np.random.default_rng(1)
mixes = [rng.permutation(is_b) for _ in range(2000)]
fake = [bought[mixed].mean() - bought[~mixed].mean() for mixed in mixes]

fig, ax = plt.subplots(figsize=(8, 4))
ax.hist(fake, bins=25, color="lightgray", edgecolor="white")
ax.axvline(real, color="tab:red", label="наш результат")
ax.set_title("Случай редко, но забирается так далеко")
ax.set_xlabel("разница в покупках, если кнопка не влияет")
ax.legend()
plt.show()
```

```quiz da-q-251
p-значение 0.17. Что писать в отчёте?
- [x] Разница может быть случайной, данных пока мало
- [ ] Новая кнопка хуже
- [ ] Новая кнопка лучше с вероятностью 83 %
> p-значение говорит о мире без разницы, а не о вероятности успеха. «Не доказано» не значит «доказано обратное».
```

## Сколько людей нужно

```pandas run
import numpy as np

rng = np.random.default_rng(2)
for people in [300, 1000, 3000]:
    a = rng.binomial(people, 0.12, size=5000) / people
    b = rng.binomial(people, 0.16, size=5000) / people
    print(people, (b > a).mean().round(2), (b - a).std().round(3))
```

```text output
300 0.91 0.028
1000 1.0 0.015
3000 1.0 0.009
```

Кнопка здесь точно лучше, 16 против 12 процентов. Чем больше людей, тем меньше **разброс** разницы и тем реже случай обманет. Маленькое улучшение требует больших групп.

```bug da-q-252
Опыт останавливают в тот день, когда p впервые стало меньше 0.05.
---
for day in range(1, 60):
    p = check(data[:day])
    if p < 0.05: <-
        print("победа")
        break
> За 60 проверок случай почти наверняка хоть раз даст «победу». Число людей решают заранее и смотрят один раз, в конце.
```

```work
Как это делают в компаниях
Делит людей сервер: по номеру пользователя, чтобы человек каждый день видел одну и ту же кнопку. До запуска записывают главный показатель, размер групп и срок, обычно целые недели. Для доли есть и готовая формула, в `scipy` и `statsmodels`. Перемешивание хорошо тем, что понятно без формул и годится для любого показателя, даже для медианы.
```

## Что запомнить

- Перемешай наклейки, и увидишь, на что способен случай.
- p-значение это доля таких же больших разниц в мире без эффекта.
- Размер групп и срок решают до опыта, а не по ходу.
