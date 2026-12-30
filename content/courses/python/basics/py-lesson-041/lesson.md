# Импорты

Разделим программу на файлы и разберёмся, что выполняется при импорте.

## Архив Горизонта

Вера импортировала из отчёта одну функцию расчёта, а вместе с ней запустилась вся ночная рассылка.

## import и имя модуля

```python run
import math
from math import sqrt
import statistics as stats

print(math.floor(2.7), sqrt(16), stats.median([3, 1, 2]))
print(__name__)
```

```text output
2 4.0 2
__main__
```

**Модуль** — это файл с кодом Python. `import math` даёт доступ к нему через имя `math`, `from math import sqrt` берёт одно имя, `as` задаёт короткое.

У каждого модуля есть переменная `__name__`. У запущенного файла она равна `"__main__"`, у импортированного — имени модуля.

```quiz py-q-203
Чему равна __name__ в файле report.py, который импортировали из другого файла?
- [x] "report"
- [ ] "__main__"
- [ ] "report.py"
> "__main__" получает только тот файл, который запустили.
```

```pairs
Соедини строку импорта с тем, как потом обращаться.
import math = math.sqrt(9)
from math import sqrt = sqrt(9)
import math as m = m.sqrt(9)
from math import sqrt as root = root(9)
> Выбирай так, чтобы в коде было понятно, откуда имя. `random.choice` яснее, чем просто `choice`.
```

```python run
import random
import string

random.seed(4)
print(random.randint(1, 6) in range(1, 7))
print(string.ascii_uppercase[:5])
print([name for name in dir(string) if name.startswith("digits")])
```

```text output
True
ABCDE
['digits']
```

`dir` показывает, какие имена есть в модуле, а `help(random.choice)` — описание.

```python run crash
import maths
```

Модуля с таким именем нет. То же сообщение будет, если пакет не установлен или файл лежит в другой папке.

```quiz py-q-687
Чем плох `from math import *`?
- [ ] Не работает
- [x] Приходят десятки имён и могут затереть твои
- [ ] Медленно
> Читатель не поймёт, откуда взялось имя. Называй то, что берёшь.
```

```bug
После этой программы `max` перестал работать. Какая строка виновата?
---
from statistics import mean
max = 100  <-
print(mean([1, 2]))
print(max([3, 5]))
> Имя `max` теперь — число. Так же ломают программу файлы с названиями `random.py` или `json.py`: Python находит твой файл раньше настоящего.
```

## Расчёт отдельно, запуск отдельно

```python run
def total(prices):
    return sum(prices)

def main():
    print(total([3, 4]))

if __name__ == "__main__":
    main()
```

```text output
7
```

Код на верхнем уровне модуля выполняется при первом импорте. Всё, что должно происходить только при запуске файла, прячут под условие `if __name__ == "__main__":`. Тогда функцию `total` можно импортировать без побочных действий.

Модуль выполняется один раз: Python запоминает его в `sys.modules`, и следующий `import` берёт готовый.

Проверим на настоящих файлах. Запишем модуль, импортируем его дважды и посмотрим, что выполнится.

```python run
import sys
from pathlib import Path

Path("report.py").write_text('''
print("меня выполняют, имя:", __name__)

def total(prices):
    return sum(prices)

if __name__ == "__main__":
    print("рассылка пошла")
''', encoding="utf-8")
sys.path.insert(0, ".")

import report
import report
print(report.total([3, 4]))
```

```text output
меня выполняют, имя: report
7
```

Верхний код сработал один раз, рассылка не запустилась, функция доступна.

```walk
import report
report.py: print("меня выполняют")
report.py: def total(prices)
report.py: if __name__ == "__main__"
import report
---
Python ищет файл `report.py` и начинает его выполнять
> 1
Всё, что на верхнем уровне, срабатывает прямо сейчас
> 2
Функция создана, но не вызвана
> 3
Имя модуля `report`, а не `__main__`: блок пропущен
> 4
Второй раз файл не выполняется, берётся готовый модуль
> 5
```

```quiz py-q-688
Что можно оставить на верхнем уровне модуля?
- [x] Функции, классы и постоянные значения
- [ ] Печать и отправку писем
- [ ] Чтение большого файла
> Импорт должен быть тихим и быстрым.
```

```fill py-q-689
Запуск должен случиться, только если файл запустили напрямую. Что вставить?
---
def main():
    print("старт")
if __name__ == [["__main__"|"main"|"main.py"]]:
    main()
> С двумя подчёркиваниями с каждой стороны, в кавычках.
```

## Циклический импорт

Если `a.py` импортирует из `b.py`, а `b.py` — из `a.py`, один из них получает ещё не готовый модуль и падает с `ImportError`.

```text
# a.py
from b import helper
def shared(): ...

# b.py
from a import shared   # a ещё не успел объявить shared
def helper(): ...
```

Обычно лечат так: общее выносят в третий файл, от которого зависят оба.

```order py-q-204
Расставь, что происходит при первом import utils.
1. Python ищет файл utils.py
2. выполняет его код сверху вниз
3. запоминает модуль в sys.modules
4. даёт имя utils в текущем файле
> Повторный импорт пропускает первые шаги и берёт готовый модуль.
```

```compare python
from math import sqrt
=== javascript typescript
import { sqrt } from "./math.js";
> Путь к файлу пишут явно, подключают через import.
=== java
import java.util.List;
> Импортируют классы из пакетов, код при импорте не выполняется.
=== csharp
using static System.Math;
> using открывает пространство имён, а не запускает файл.
=== c cpp
#include <cmath>
> #include вставляет текст заголовка при сборке.
=== php
require_once "math.php";
> require_once выполняет файл один раз.
=== go
import "math"
> Импортируют пакеты, цикл импортов запрещён при сборке.
=== kotlin
import kotlin.math.sqrt
> Импорт только даёт короткое имя.
=== swift
import Foundation
> Импортируют модуль целиком.
=== rust
use std::f64::consts::PI;
> use подключает имя, модули объявляют через mod.
```

## Найди ошибку

```python run crash
import math

print(sqrt(9))
```

После `import math` имя `sqrt` живёт внутри модуля. Пиши `math.sqrt(9)` или `from math import sqrt`.

```work
Кто на кого смотрит
Если два файла импортируют друг друга, это не поломка Python, а подсказка: общее пора вынести в третий. Звёздочку в `from x import *` не пишут: через месяц никто не найдёт, откуда взялось имя.
```

## Папка с модулями

Несколько модулей складывают в папку. Она становится **пакетом**, а точка в импорте значит «внутри».

```python run
import sys
from pathlib import Path

station = Path("station")
station.mkdir()
(station / "__init__.py").write_text("", encoding="utf-8")
(station / "money.py").write_text("RATE = 15\n\ndef cost(hours):\n    return hours * RATE\n", encoding="utf-8")
(station / "report.py").write_text(
    "from station.money import cost\n\ndef line(name, hours):\n    return f'{name}: {cost(hours)}'\n",
    encoding="utf-8",
)
sys.path.insert(0, ".")

from station.report import line
import station.money

print(line("Рен", 2))
print(station.money.RATE)
```

```text output
Рен: 30
15
```

```pairs
Соедини строку с местом, откуда она берёт имя.
from station.money import cost = файл station/money.py
from station import money = весь файл money.py как модуль
import json = стандартная библиотека
from rich.table import Table = установленный пакет rich
> Порядок импортов в файле такой же: сначала стандартные, потом установленные, потом свои.
```

```quiz py-q-690
В пакете встретилось `from .money import cost`. Что значит точка?
- [ ] Опечатка
- [x] «Из этой же папки»
- [ ] «Из любой папки»
> Это относительный импорт. Работает только внутри пакета, а не в файле, который запускают напрямую.
```

## Где Python ищет

По порядку: уже загруженные модули, папка запускаемого файла, стандартная библиотека, установленные пакеты. Список папок лежит в `sys.path`.

```quiz py-q-691
Свой файл назвали `random.py`. Что сломается?
- [ ] Python не запустится
- [x] `import random` возьмёт твой файл вместо стандартного
- [ ] Ничего
> Сообщение будет странным: «у модуля random нет choice». Переименуй файл.
```

```predict py-q-692
Что выведет программа?
---
import sys
import json

print("json" in sys.modules, "нет_такого" in sys.modules)
import json as j
print(j is json)
= True False
= True
> Второй импорт не загружает модуль заново, а даёт то же самое под другим именем.
```

## Как развязать круг

Круг появляется, когда два файла знают друг о друге. Посмотрим, как общее уходит в третий.

```diagram
robots.py | знает о заказах
orders.py | знает о роботах

---
robots.py -> orders.py: import
> Если `orders.py` в ответ импортирует `robots.py`, получится круг.
```

```diagram
robots.py | логика роботов
orders.py | логика заказов

models.py | общие классы

---
robots.py -> models.py: import
orders.py -> models.py: import
> Оба файла зависят от третьего, а он — ни от кого.
```

```quiz py-q-693
Какой файл легче всего использовать повторно и проверять?
- [ ] Главный
- [x] Тот, который никого не импортирует из проекта
- [ ] Тот, который импортирует всех
> Стрелки должны идти в одну сторону: от запуска к расчётам, от расчётов к данным.
```

## Отчёт без рассылки

Разделим скрипт Веры на расчёт и запуск. Теперь расчёт можно взять отдельно.

```python run
import sys
from pathlib import Path

Path("night.py").write_text('''
"""Ночной отчёт станции."""

def average(values):
    """Среднее без пустых замеров."""
    values = [v for v in values if v is not None]
    return sum(values) / len(values) if values else None

def build_report(values):
    result = average(values)
    return "нет данных" if result is None else f"среднее {result:.1f}"

def main():
    report = build_report([21, None, 23])
    print("отправляю письмо:", report)

if __name__ == "__main__":
    main()
''', encoding="utf-8")
sys.path.insert(0, ".")

from night import average, build_report

print(average([20, 30]))
print(build_report([]))
```

```text output
25.0
нет данных
```

```quiz py-q-694
Ни одного письма не ушло. Почему?
- [x] `main` вызывается только при прямом запуске файла
- [ ] Письма сломались
- [ ] `average` отключил рассылку
> И заодно расчёт стало легко проверить тестом.
```

```order
Собери файл, который можно и запускать, и импортировать.
1. import json
2. RATE = 15
3. def cost(hours):
4.     return hours * RATE
5. if __name__ == "__main__":
6.     print(cost(2))
> Импорты, постоянные, функции, запуск.
```

## Что запомнить

- Модуль выполняется при первом импорте, один раз. Держи верх файла тихим.
- Не называй свои файлы как стандартные модули и не импортируй через `*`.
- Папка с модулями — пакет: `from station.money import cost`.
- Круг импортов разрывают третьим файлом.
