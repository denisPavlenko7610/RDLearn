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

## Что запомнить

- `import` выполняет модуль один раз и запоминает его.
- Запуск прячут под `if __name__ == "__main__":`.
- Циклический импорт убирают, вынося общее в отдельный файл.
