# Список List

Веди очередь, которая меняется во время работы: добавляй в неё роботов, убирай уехавших и проверяй, сколько осталось.

Список подходит для корзины покупок или очереди задач, когда число элементов меняется.

## Архив Горизонта

К Рену выстроилась очередь на ремонт. Роботы приходят и уходят, а массив не умеет ни расти, ни сжиматься. Для поисков Дельты нужны все.

## Очередь меняется

Массив после создания остаётся прежнего размера. Для очереди возьмём список, который умеет расти и сжиматься:

```csharp run
using System.Collections.Generic;

List<string> queue = new List<string>();
queue.Add("A7");
queue.Add("B2");
queue.Add("C3");
queue.Remove("A7");

Console.WriteLine($"Waiting: {queue.Count}");
Console.WriteLine($"Next: {queue[0]}");
```

```text output
Waiting: 2
Next: B2
```

Строка `using System.Collections.Generic;` подключает набор инструментов со списками. `Add` ставит робота в конец, `Remove` убирает первое совпадение, а свойство `Count` показывает текущую длину.

```quiz cs-q-112
В списке лежат `"A7", "B2", "A7"`. Сколько элементов останется после `queue.Remove("A7")`?
- [ ] `1`
- [x] `2`
- [ ] `3`
> `Remove` убирает только первое совпадение.
```

Если имя робота известно, его можно проверить через `Contains`:

```csharp run
using System.Collections.Generic;

List<string> queue = new List<string> { "A7", "B2" };

Console.WriteLine(queue.Contains("B2"));
Console.WriteLine(queue.Contains("D4"));
```

```text output
True
False
```

## Не меняй список во время обхода

В этом примере список меняется прямо внутри `foreach`, который его перебирает. Запусти код, посмотри на ошибку и замени цикл одной командой `Remove`:

```csharp run crash
using System.Collections.Generic;

List<string> queue = new List<string> { "A7", "B2", "C3" };

foreach (string robot in queue)
{
    if (robot == "A7")
    {
        queue.Remove(robot);
    }
}

Console.WriteLine(queue.Count);
```

```compare csharp
var queue = new List<string> { "A" };
queue.Add("B");
=== python
queue = ["A"]
queue.append("B")
> В C# элемент добавляется через `Add`. Тип `List<string>` задаёт тип элементов.
=== javascript
const queue = ["A"];
queue.push("B");
> В C# элемент добавляется через `Add`. Тип `List<string>` задаёт тип элементов.
=== typescript
const queue: string[] = ["A"];
queue.push("B");
> В C# элемент добавляется через `Add`. Тип `List<string>` задаёт тип элементов.
=== java
var queue = new java.util.ArrayList<String>();
queue.add("A");
queue.add("B");
> В C# элемент добавляется через `Add`. Тип `List<string>` задаёт тип элементов.
=== cpp
std::vector<std::string> queue{"A"};
queue.push_back("B");
> В C# элемент добавляется через `Add`. Тип `List<string>` задаёт тип элементов.
=== c
const char *queue[2] = {"A"};
queue[1] = "B";
> В C место для второй строки выделено заранее. Список C# увеличивает вместимость при добавлении.
=== php
$queue = ["A"];
$queue[] = "B";
> В C# элемент добавляется через `Add`. Тип `List<string>` задаёт тип элементов.
=== go
queue := []string{"A"}
queue = append(queue, "B")
> В C# элемент добавляется через `Add`. Тип `List<string>` задаёт тип элементов.
=== kotlin
val queue = mutableListOf("A")
queue.add("B")
> В C# элемент добавляется через `Add`. Тип `List<string>` задаёт тип элементов.
=== swift
var queue = ["A"]
queue.append("B")
> В C# элемент добавляется через `Add`. Тип `List<string>` задаёт тип элементов.
=== rust
let mut queue = vec!["A"];
queue.push("B");
> В C# элемент добавляется через `Add`. Тип `List<string>` задаёт тип элементов.
```

```work
Списку заранее говорят размер
`List` растёт сам: когда место кончается, он заводит хранилище побольше и переносит всё туда. На ста элементах этого не заметить, а на миллионе заметно. Если размер примерно известен, его называют при создании.
--- csharp
List<string> names = new(capacity: 10_000);
```

## Что запомнить

- `List<T>` хранит значения в порядке добавления и может менять размер.
- `Add`, `Remove`, `Contains` — методы; `Count` — свойство.
- Не добавляй и не удаляй элементы списка, пока обходишь его через `foreach`.
