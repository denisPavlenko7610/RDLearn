# List: поиск, сортировка и удаление

У списка есть готовые методы для обычных задач. Они короче цикла и не ломаются от удаления во время обхода.

## Архив Горизонта

Очередь на ремонт выросла. Рену нужно пропустить вперёд самых разряженных и вычеркнуть тех, кто уже починился сам.

## Найти по условию

Условие передают лямбдой, как в LINQ.

```csharp run
using System.Collections.Generic;

List<int> charges = new List<int> { 60, 15, 80, 5 };

Console.WriteLine(charges.Find(charge => charge < 20));
Console.WriteLine(charges.FindIndex(charge => charge < 20));
Console.WriteLine(charges.Exists(charge => charge > 90));
```

```text output
15
1
False
```

`Find` возвращает первый подходящий элемент. Если такого нет, вернётся значение по умолчанию: для `int` это `0`. Поэтому при сомнениях используй `FindIndex` и проверяй `-1`.

```quiz csj-q-023
`numbers.Find(x => x > 100)` вернул `0`. Что это значит?
- [ ] В списке точно есть ноль
- [x] Скорее всего, ничего не нашлось
- [ ] Произошла ошибка
> Ноль — значение по умолчанию для `int`. Он не больше ста, значит, найден не был.
```

## Удалить всё лишнее

```csharp run
using System.Collections.Generic;

List<string> queue = new List<string> { "A7", "B2", "A9" };
int removed = queue.RemoveAll(robot => robot.StartsWith("A"));

Console.WriteLine(removed);
Console.WriteLine(string.Join(" ", queue));
```

```text output
2
B2
```

`RemoveAll` сам обходит список и возвращает число удалённых.

## Упорядочить

`Sort()` меняет сам список. Чтобы задать порядок, передай сравнение двух элементов: отрицательный ответ ставит первый элемент раньше.

```csharp run
using System.Collections.Generic;

List<string> parts = new List<string> { "wire", "nut", "bracket" };

parts.Sort();
Console.WriteLine(string.Join(" ", parts));

parts.Sort((a, b) => a.Length.CompareTo(b.Length));
Console.WriteLine(string.Join(" ", parts));
```

```text output
bracket nut wire
nut wire bracket
```

```predict csj-q-024
Что выведет программа?
---
using System.Collections.Generic;

List<int> numbers = new List<int> { 3, 1, 2 };
numbers.Sort((a, b) => b.CompareTo(a));
Console.WriteLine(numbers[0]);
= 3
> `b` и `a` поменялись местами, поэтому порядок обратный: от большего к меньшему.
```

## Что запомнить

- `Find`, `FindIndex`, `Exists` ищут по условию.
- `RemoveAll` безопасно удаляет все подходящие элементы.
- `Sort` меняет исходный список, а `OrderBy` из LINQ создаёт новый порядок.
