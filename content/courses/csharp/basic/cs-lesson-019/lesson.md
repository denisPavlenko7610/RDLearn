# LINQ: Where и Select

Собери сводку по роботам короче: выбери подходящие заряды, преобразуй значения и отсортируй результат.

LINQ помогает выбрать и отсортировать нужные записи, например показать незавершённые заказы по дате.

## Архив Горизонта

Иона каждое утро собирает сводку по роботам, и каждый вопрос — новый цикл на десять строк. До рассвета нужны ответы сразу на все.

## Сначала знакомый цикл

Оставим в отдельном списке только роботов с зарядом не меньше 50 и посчитаем их:

```csharp run
using System.Collections.Generic;

int[] charges = { 15, 80, 5, 60 };
List<int> ready = new List<int>();

foreach (int charge in charges)
{
    if (charge >= 50)
    {
        ready.Add(charge);
    }
}

Console.WriteLine(ready.Count);
```

```text output
2
```

## Выбери и преобразуй

LINQ — набор методов C# для отбора и преобразования данных. `using System.Linq;` подключает эти методы:

```csharp run
using System.Collections.Generic;
using System.Linq;

int[] charges = { 15, 80, 5, 60 };
List<int> ready = charges.Where(charge => charge >= 50).ToList();

Console.WriteLine(charges.Count(charge => charge >= 50));
Console.WriteLine(charges.Max());

foreach (int charge in ready.OrderBy(charge => charge))
{
    Console.WriteLine(charge);
}

foreach (string label in charges.Select(charge => $"{charge}%"))
{
    Console.WriteLine(label);
}
```

```text output
2
80
60
80
15%
80%
5%
60%
```

Лямбда `charge => charge >= 50` можно прочитать так: «для каждого заряда проверь, не меньше ли он 50». `Where` выбирает, `Select` преобразует, `OrderBy` сортирует, `Max` находит наибольшее число, `Count` считает элементы, подходящие под условие, а `ToList` собирает новый список.

```quiz cs-q-119
Что станет с массивом `charges` после `charges.Where(charge => charge >= 50)`?
- [ ] В массиве останутся два числа
- [x] Ничего не изменится
- [ ] Массив опустеет
> `Where` возвращает результат отбора, а исходный массив не меняет.
```

## Подключи инструменты

Если забыть `using System.Linq;`, компилятор не найдёт методы LINQ. Запусти пример и добавь нужную строку:

```csharp run broken
int[] charges = { 15, 80, 5, 60 };

Console.WriteLine(charges.Where(charge => charge >= 50).Count());
```

```compare csharp
int[] readings = { 2, 5, 8 };
int[] doubled = readings.Where(n => n >= 5).Select(n => n * 2).ToArray();
=== python
readings = [2, 5, 8]
doubled = [n * 2 for n in readings if n >= 5]
> В C# условие записывается в `Where`, преобразование в `Select`, а `ToArray` собирает результат.
=== javascript
const doubled = [2, 5, 8].filter(n => n >= 5).map(n => n * 2);
> В C# аналогами `filter` и `map` здесь служат `Where` и `Select`. `ToArray` собирает результат.
=== typescript
const doubled = [2, 5, 8].filter(n => n >= 5).map(n => n * 2);
> В C# тип `n` тоже выводится из исходных данных. `ToArray` запускает перечисление и собирает массив.
=== java
int[] doubled = java.util.stream.IntStream.of(2, 5, 8)
    .filter(n -> n >= 5).map(n -> n * 2).toArray();
> В C# стрелка записывается как `=>`, этапы называются `Where` и `Select`.
=== cpp
std::vector<int> readings{2, 5, 8};
auto doubled = readings
    | std::views::filter([](int n) { return n >= 5; })
    | std::views::transform([](int n) { return n * 2; });
> В C# этапы соединяются цепочкой методов, а `ToArray` собирает результат.
=== c
int readings[] = {2, 5, 8};
int doubled[3];
int count = 0;
for (int i = 0; i < 3; i++) {
    if (readings[i] >= 5) doubled[count++] = readings[i] * 2;
}
> В C позиции результата отслеживает счётчик. В C# отбор и преобразование можно записать цепочкой LINQ.
=== php
$doubled = array_map(fn($n) => $n * 2,
    array_filter([2, 5, 8], fn($n) => $n >= 5));
> В C# этапы читаются слева направо, а итоговый массив индексируется с нуля.
=== go
readings := []int{2, 5, 8}
doubled := []int{}
for _, n := range readings {
    if n >= 5 { doubled = append(doubled, n * 2) }
}
> В C# `Where` задаёт условие, `Select` вычисляет новые значения, а `ToArray` собирает их.
=== kotlin
val doubled = listOf(2, 5, 8).filter { it >= 5 }.map { it * 2 }
> В C# эти этапы называются `Where` и `Select`, а параметр лямбды указан явно.
=== swift
let doubled = [2, 5, 8].filter { $0 >= 5 }.map { $0 * 2 }
> В C# вместо `$0` здесь используется явно объявленный параметр `n`.
=== rust
let doubled: Vec<i32> = [2, 5, 8].into_iter()
    .filter(|&n| n >= 5).map(|n| n * 2).collect();
> В C# `ToArray` играет роль операции сборки, а отбор и преобразование выполняют `Where` и `Select`.
```

```work
Тот же Where умеет ходить в базу
В веб-проектах этими же методами достают данные из базы. Библиотека Entity Framework превращает `Where` и `Select` в запрос SQL. Отсюда правило: сначала отфильтровать, потом `ToList`. Наоборот на сервер приедет вся таблица, чтобы выбрать из неё три строки.
```

## Что запомнить

- `Where` отбирает элементы по условию, а `Select` создаёт из каждого новое значение.
- `OrderBy`, `Max` и `Count` отвечают на вопросы о результате; `ToList` сохраняет его в списке.
- LINQ не изменяет исходный массив.
