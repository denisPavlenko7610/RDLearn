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

## Что запомнить

- Запрос выполняется при чтении, и каждый раз заново.
- `ToList()` сохраняет результат.
- `yield return` отдаёт значения по одному и не создаёт лишнего.
