# Первый график

Глаз находит скачок на картинке мгновенно, а в столбце чисел не находит вовсе. Рисует графики библиотека **Matplotlib**, и pandas умеет с ней разговаривать.

## Архив Горизонта

Зоя показала начальству таблицу дождей на девяносто строк. Начальство уснуло на второй. Тогда она провела пальцем кривую по запотевшему окну. Проснулись все, даже те, кто не спал.

## Рисунок и оси

```pandas run
import matplotlib.pyplot as plt

days = [1, 2, 3, 4, 5]
rain = [2, 0, 7, 11, 4]

fig, ax = plt.subplots()
ax.plot(days, rain, marker="o")
ax.set_title("Дождь на этой неделе")
ax.set_xlabel("день")
ax.set_ylabel("мм")
plt.show()
```

- **`plt.subplots()`** создаёт лист `fig` и на нём оси `ax`. Рисуют всегда на осях.
- **`plot`** соединяет точки линией, `marker="o"` ставит кружки.
- **`plt.show()`** показывает рисунок. Здесь он появится под примером, а в обычной программе откроется окно.
- На телефоне нажми на график, и он откроется крупно.

```order da-q-191
Собери график от чистого листа до показа.
1. Подключить `matplotlib.pyplot`
2. Создать лист и оси через `subplots`
3. Провести линию методом `plot`
4. Подписать заголовок и оси
5. Показать рисунок
> Подписи не украшение: без них через неделю никто не вспомнит, что нарисовано.
```

## Из таблицы

```pandas run
import matplotlib.pyplot as plt
import pandas as pd

rides = pd.read_csv("rides.csv", parse_dates=["date"])
table = rides.pivot_table(index="date", columns="line", values="passengers")

fig, ax = plt.subplots(figsize=(9, 4))
table.plot(ax=ax)
ax.set_title("Пассажиры трамвая по дням")
ax.set_ylabel("человек")
ax.legend(title="линия")
plt.show()
```

У таблицы есть свой **`plot`**: индекс ложится вниз, каждый столбец становится линией, а даты подписываются сами. Параметр `ax=ax` просит рисовать на твоём листе. **Легенда** объясняет цвета.

```quiz da-q-192
Для чего нужен `ax=ax` в `table.plot(ax=ax)`?
- [x] Чтобы pandas рисовал на уже созданных осях
- [ ] Чтобы подписать ось X
- [ ] Чтобы график сохранился в файл
> Без него pandas создаст свой лист, и твои подписи останутся на пустом.
```

## Шум и линия

```pandas run
import matplotlib.pyplot as plt
import pandas as pd

rides = pd.read_csv("rides.csv", parse_dates=["date"])
port = rides[rides["line"] == "B"].set_index("date")["passengers"]

fig, ax = plt.subplots(figsize=(9, 4))
ax.plot(port, color="lightgray", label="каждый день")
ax.plot(port.rolling(7).mean(), color="tab:blue", linewidth=2.5, label="среднее за неделю")
ax.set_title("Линия «Порт» растёт, хотя по выходным пустеет")
ax.legend()
plt.show()
```

Серое показывает правду, синее показывает смысл. А заголовок здесь **говорит вывод**, а не тему: читателю не нужно догадываться, на что смотреть.

```compare python
import matplotlib.pyplot as plt

plt.plot(days, rain)
plt.title("Дождь")
=== javascript
new Chart(canvas, { type: 'line', data: { labels: days, datasets: [{ data: rain }] } });
> Chart.js описывает график объектом и рисует его на странице.
=== typescript
<LineChart data={rows}><Line dataKey="rain" /></LineChart>
> В React часто берут Recharts: график собирают из компонентов.
=== swift
Chart(rows) { LineMark(x: .value("День", $0.day), y: .value("Дождь", $0.rain)) }
> Swift Charts: оси и легенда появляются сами.
=== kotlin
plot { line { x(days); y(rain) } }
> Библиотека Kandy, живёт в блокнотах Kotlin.
=== csharp
var plot = new ScottPlot.Plot();
plot.Add.Scatter(days, rain);
> ScottPlot похож на Matplotlib: лист, потом линии.
=== java
var chart = ChartFactory.createLineChart("Дождь", "день", "мм", dataset);
> JFreeChart, старый и надёжный.
=== cpp
matplot::plot(days, rain);
> Matplot++ нарочно повторяет Matplotlib.
=== go
line, _ := plotter.NewLine(points)
p.Add(line)
> Пакет `gonum/plot` сохраняет картинку в файл.
=== rust
chart.draw_series(LineSeries::new(points, &BLUE))?;
> Библиотека `plotters` просит задать оси руками.
=== php
$graph->Add(new LinePlot($rain));
> JpGraph рисует картинку на сервере, но чаще данные отдают странице.
=== c
fprintf(gnuplot, "plot 'rain.txt' with lines\n");
> Свой график в C рисуют редко: данные отдают программе gnuplot.
```

```work
Сохранить в файл
В отчёт график вставляют файлом: `fig.savefig("rain.png", dpi=200, bbox_inches="tight")`. Для сайта берут `rain.svg`: он не размывается при увеличении. `savefig` пишут до `show`, потому что после показа лист закрывается и сохраняется пустота.
```

## Что запомнить

- `fig, ax = plt.subplots()`, а дальше всё рисуют на `ax`.
- Таблица рисует себя сама: `table.plot(ax=ax)`.
- Заголовок говорит вывод, оси подписаны, единицы названы.
