# HashSet, Queue и Stack

`List` подходит почти всегда, но не всегда честно говорит о задаче. Есть коллекции, у которых нужное правило встроено.

## Архив Горизонта

Одну карточку занесли трижды, заявки обрабатывают вразброс, а отменить последнее действие нельзя. Иона просит три разных ящика.

## Без повторов: HashSet

```csharp run
using System.Collections.Generic;

HashSet<string> seen = new HashSet<string>();

Console.WriteLine(seen.Add("A7"));
Console.WriteLine(seen.Add("B2"));
Console.WriteLine(seen.Add("A7"));
Console.WriteLine(seen.Count);
```

```text output
True
True
False
2
```

`Add` возвращает `false`, если элемент уже есть. `Contains` у множества быстрый даже на миллионе элементов, а список пришлось бы просматривать целиком.

## Первый пришёл — первый вышел: Queue

```csharp run
using System.Collections.Generic;

Queue<string> requests = new Queue<string>();
requests.Enqueue("gate");
requests.Enqueue("lamp");

Console.WriteLine(requests.Dequeue());
Console.WriteLine(requests.Peek());
Console.WriteLine(requests.Count);
```

```text output
gate
lamp
1
```

`Dequeue` забирает первый элемент, `Peek` только смотрит на него.

## Последний пришёл — первый вышел: Stack

```csharp run
using System.Collections.Generic;

Stack<string> actions = new Stack<string>();
actions.Push("open gate");
actions.Push("turn on lamp");

Console.WriteLine($"Undo: {actions.Pop()}");
Console.WriteLine($"Undo: {actions.Pop()}");
```

```text output
Undo: turn on lamp
Undo: open gate
```

Так работает отмена в редакторах: последнее действие отменяется первым.

```pairs
Подбери коллекцию для задачи.
HashSet = проверить, встречался ли номер раньше
Queue = обслужить заявки в порядке поступления
Stack = отменить последнее действие
Dictionary = найти остаток по названию детали
> Правило задачи подсказывает коллекцию: уникальность, порядок, отмена или поиск по ключу.
```

```predict csj-q-025
Что выведет программа?
---
using System.Collections.Generic;

Stack<int> stack = new Stack<int>();
stack.Push(1);
stack.Push(2);
stack.Pop();
stack.Push(3);
Console.WriteLine(stack.Pop());
Console.WriteLine(stack.Pop());
= 3
= 1
> Двойку уже забрали, поэтому под тройкой осталась единица.
```

```quiz csj-q-026
Очередь пуста, а программа вызывает `Dequeue()`. Что будет?
- [ ] Вернётся `null`
- [x] Исключение
- [ ] Программа подождёт нового элемента
> Перед `Dequeue` проверь `Count > 0` или используй `TryDequeue`.
```

## Что запомнить

- `HashSet` хранит только уникальные значения.
- `Queue` отдаёт в порядке прихода, `Stack` — в обратном.
- Перед извлечением проверяй, что коллекция не пуста.
