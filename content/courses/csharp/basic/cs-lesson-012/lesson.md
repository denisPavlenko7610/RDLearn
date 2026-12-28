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

## Что запомнить

- `List<T>` хранит значения в порядке добавления и может менять размер.
- `Add`, `Remove`, `Contains` — методы; `Count` — свойство.
- Не добавляй и не удаляй элементы списка, пока обходишь его через `foreach`.
