# Массив NumPy

Внутри каждого столбца pandas лежит **массив NumPy**: числа одного типа стоят в памяти вплотную, без пустот. Поэтому считать их быстро.

## Архив Горизонта

Кай возил по городу температуру: каждое число отдельным рейсом. На семисотом рейсе диспетчер спросил, нельзя ли сразу мешком. Кай обиделся, но мешок взял. Теперь мешок называется массив.

## Список и массив

```pandas run
import numpy as np

temps = [18.0, 21.5, 19.0]
print(temps * 2)

array = np.array(temps)
print(array * 2)
print(array * 1.8 + 32)
```

```text output
[18.0, 21.5, 19.0, 18.0, 21.5, 19.0]
[36. 43. 38.]
[64.4 70.7 66.2]
```

Список на умножение отвечает повторением, а массив считает каждый элемент. Действие с массивом целиком называют **векторной операцией**.

```quiz da-q-061
Что даст `np.array([1, 2, 3]) + np.array([10, 20, 30])`?
- [x] Массив из 11, 22, 33
- [ ] Массив из шести чисел
- [ ] Ошибку: массивы не складывают
> Элементы складываются попарно. Списки от плюса склеились бы.
```

## Один тип на всех

```pandas run
import numpy as np

print(np.array([1, 2, 3]).dtype)
print(np.array([1, 2.5, 3]).dtype)

small = np.array([250, 5], dtype=np.uint8)
print(small + small)
```

```text output
int32
float64
[244  10]
```

- **`dtype`** это тип всех элементов сразу. Одно дробное число делает дробными всех. Целые в браузере занимают 32 бита, на твоём компьютере будет `int64`.
- `uint8` хранит числа от 0 до 255, как яркость точки на картинке. Сумма 500 в него не влезла и пошла по кругу: осталось 244. Ошибки при этом нет.

```predict da-q-062
Что напечатает программа?
---
import numpy as np

a = np.array([1, 2, 3, 4])
print(a[1:3] * 10)
print((a ** 2).sum())
= [20 30]
= 30
> Срез работает как у списка: индексы 1 и 2. Квадраты 1, 4, 9 и 16 дают 30.
```

## Заготовки

```pandas run
import numpy as np

print(np.zeros(4))
print(np.arange(0, 10, 3))
print(np.linspace(0, 1, 5))
```

```text output
[0. 0. 0. 0.]
[0 3 6 9]
[0.   0.25 0.5  0.75 1.  ]
```

- `arange` шагает с заданным шагом и не берёт правую границу.
- **`linspace`** делит отрезок на равные части и берёт обе границы. Второе удобно для графиков.

## Насколько быстрее

```pandas run
import time
import numpy as np

numbers = list(range(1_000_000))
array = np.arange(1_000_000, dtype=float)

start = time.perf_counter()
sum(x * x for x in numbers)
slow = time.perf_counter() - start

start = time.perf_counter()
(array * array).sum()
fast = time.perf_counter() - start

print("Массив быстрее хотя бы впятеро:", slow > fast * 5)
```

```text output
Массив быстрее хотя бы впятеро: True
```

Цикл Python на каждом шаге спрашивает «а что это за объект?». Массив спрашивает один раз на миллион.

```compare python
total = sum(x * x for x in numbers)
=== csharp
double total = TensorPrimitives.SumOfSquares<double>(numbers);
> `System.Numerics.Tensors` считает пачками, как NumPy. Обычный цикл в C# тоже быстрый.
=== cpp
double total = std::transform_reduce(v.begin(), v.end(), v.begin(), 0.0);
> Компилятор сам соберёт числа в пачки по четыре или восемь.
=== rust
let total: f64 = numbers.iter().map(|x| x * x).sum();
> Итераторы превращаются в плотный цикл. Массивы как в NumPy даёт библиотека `ndarray`.
=== java
double total = Arrays.stream(numbers).map(x -> x * x).sum();
> `DoubleStream` работает без упаковки в объекты.
=== kotlin
val total = numbers.sumOf { it * it }
> `DoubleArray` хранит числа вплотную, `List<Double>` нет.
=== swift
let total = vDSP.sumOfSquares(numbers)
> Accelerate это свой NumPy от Apple.
=== go
for _, x := range numbers { total += x * x }
> Библиотека `gonum` добавляет матрицы и статистику.
=== javascript
const total = Float64Array.from(numbers).reduce((sum, x) => sum + x * x, 0);
> `Float64Array` тоже хранит один тип вплотную.
=== typescript
const total = new Float64Array(numbers).reduce((sum, x) => sum + x * x, 0);
> Как в JavaScript.
=== php
$total = array_sum(array_map(fn($x) => $x * $x, $numbers));
> Массив PHP это словарь, плотной памяти нет.
=== c
for (size_t i = 0; i < n; i++) total += numbers[i] * numbers[i];
> Почти такой цикл и лежит внутри NumPy, только он ещё берёт числа пачками.
```

```work
Скорость приходит из C
NumPy это тонкая обёртка над кодом на C и Fortran. Правило простое: если внутри цикла Python работают с массивом по одному элементу, код будет даже медленнее, чем со списком. Массиву отдают всю работу целиком. На NumPy стоят pandas, scikit-learn, OpenCV и половина научных статей.
```

## Что запомнить

- Массив хранит числа одного типа вплотную.
- Арифметика идёт сразу по всем элементам.
- Маленькие целые типы переполняются молча.
