# LINQ: отложенное выполнение и yield

Запрос LINQ — это план, а не результат. Он выполняется, когда результат начинают читать, и каждый раз заново.

## Архив Горизонта

Опрос датчиков занимает минуту. Рен написал отчёт на две строки, а станция опрашивает датчики дважды. Запрос в коде один.

## План и его выполнение

```csharp run
using System.Linq;

int[] charges = { 10, 60, 90 };
var strong = charges.Where(charge =>
{
    Console.WriteLine($"check {charge}");
    return charge > 50;
});

Console.WriteLine("query is ready");
charges[0] = 70;
Console.WriteLine(strong.Count());
```

```text output
query is ready
check 70
check 60
check 90
3
```

До слова `ready` не проверено ни одного числа. Проверка началась на `Count()` и увидела уже изменённый массив. Вызови `Count()` второй раз, и всё повторится.

`ToList()` и `ToArray()` выполняют запрос сразу и сохраняют результат. Их ставят, когда результат нужен несколько раз или данные могут измениться.

```quiz csi-q-059
Какой вызов ничего не выполняет, а только дополняет план?
- [x] `OrderBy(x => x)`
- [ ] `Count()`
- [ ] `First()`
> Методы, которые возвращают последовательность, откладывают работу. Методы, которые возвращают ответ, её запускают.
```

## Свой источник: yield return

```csharp run
using System.Collections.Generic;
using System.Linq;

foreach (int value in Numbers().Where(n => n % 2 == 0).Take(2))
    Console.WriteLine($"got {value}");

static IEnumerable<int> Numbers()
{
    int current = 1;
    while (true)
    {
        Console.WriteLine($"make {current}");
        yield return current++;
    }
}
```

```text output
make 1
make 2
got 2
make 3
make 4
got 4
```

`yield return` отдаёт одно значение и приостанавливает метод до следующего запроса. Цикл бесконечный, но создано ровно столько чисел, сколько попросили.

```predict csi-q-060
Что выведет программа?
---
using System.Collections.Generic;
using System.Linq;
var list = new List<int> { 1, 2 };
var query = list.Select(x => x * 10);
var saved = query.ToList();
list.Add(3);
Console.WriteLine(query.Count());
Console.WriteLine(saved.Count);
= 3
= 2
> Запрос прочитал список заново, а сохранённый результат не изменился.
```

```compare csharp
var readings = new List<int> { 1 };
var query = readings.Select(n => n * 2);
readings.Add(2);
int[] values = query.ToArray();
=== python
readings = [1]
query = (n * 2 for n in readings)
readings.append(2)
values = list(query)
> C# `Select` вычисляет значения при перечислении. Здесь `ToArray` видит добавленный элемент, поэтому результат — 2, 4.
=== javascript
const readings = [1];
function* query() { for (const n of readings) yield n * 2; }
readings.push(2);
const values = [...query()];
> C# `Select` вычисляет значения при перечислении. Здесь `ToArray` видит добавленный элемент, поэтому результат — 2, 4.
=== typescript
const readings = [1];
function* query() { for (const n of readings) yield n * 2; }
readings.push(2);
const values: number[] = [...query()];
> C# `Select` вычисляет значения при перечислении. Здесь `ToArray` видит добавленный элемент, поэтому результат — 2, 4.
=== java
var readings = new java.util.ArrayList<>(java.util.List.of(1));
var query = readings.stream().map(n -> n * 2);
readings.add(2);
var values = query.toList();
> C# `Select` вычисляет значения при перечислении. Здесь `ToArray` видит добавленный элемент, поэтому результат — 2, 4.
=== cpp
std::vector<int> readings{1};
auto query = readings | std::views::transform([](int n) { return n * 2; });
readings.push_back(2);
std::vector<int> values(query.begin(), query.end());
> C++ представление вычисляет значения при обходе. C# материализует запрос через `ToArray`.
=== c
int readings[2] = {1};
int length = 1;
readings[length++] = 2;
int values[2];
for (int i = 0; i < length; i++) values[i] = readings[i] * 2;
> В C момент вычисления задаёт сам цикл. C# позволяет сохранить запрос до начала перечисления.
=== php
$readings = [1];
$query = function () use (&$readings) { foreach ($readings as $n) yield $n * 2; };
$readings[] = 2;
$values = iterator_to_array($query());
> C# `Select` вычисляет значения при перечислении. Здесь `ToArray` видит добавленный элемент, поэтому результат — 2, 4.
=== go
readings := []int{1}
query := func() []int {
    var values []int
    for _, n := range readings { values = append(values, n * 2) }
    return values
}
readings = append(readings, 2)
values := query()
> C# `Select` вычисляет значения при перечислении. Здесь `ToArray` видит добавленный элемент, поэтому результат — 2, 4.
=== kotlin
val readings = mutableListOf(1)
val query = readings.asSequence().map { it * 2 }
readings.add(2)
val values = query.toList()
> C# `Select` вычисляет значения при перечислении. Здесь `ToArray` видит добавленный элемент, поэтому результат — 2, 4.
=== swift
var readings = [1]
let query = { readings.lazy.map { $0 * 2 } }
readings.append(2)
let values = Array(query())
> C# `Select` вычисляет значения при перечислении. Здесь `ToArray` видит добавленный элемент, поэтому результат — 2, 4.
=== rust
let mut readings = vec![1];
let query = |source: &[i32]| source.iter().map(|n| *n * 2).collect::<Vec<i32>>();
readings.push(2);
let values = query(&readings);
> В Rust здесь коллекция передаётся при вычислении. C# сохраняет ссылку на источник внутри запроса.
```

```work
Данные закрыли, а запрос ещё нет
Метод вернул запрос, файл или соединение уже закрыты, и ошибка вылезла в чужом коде на `foreach`. Поэтому из метода, который сам открыл ресурс, наружу отдают готовый список. Отложенность оставляют там, где источник живёт дольше запроса.
```

## Что запомнить

- Запрос выполняется при чтении, и каждый раз заново.
- `ToList()` сохраняет результат.
- `yield return` отдаёт значения по одному и не создаёт лишнего.
