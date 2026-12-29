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

```compare csharp
var seen = new HashSet<int> { 7, 7, 9 };
int distinct = seen.Count;
=== python
seen = {7, 7, 9}
distinct = len(seen)
> В C# `HashSet<int>` хранит одно вхождение каждого числа. Здесь `Count` равен двум.
=== javascript
const seen = new Set([7, 7, 9]);
const distinct = seen.size;
> В C# `HashSet<int>` хранит одно вхождение каждого числа. Здесь `Count` равен двум.
=== typescript
const seen = new Set<number>([7, 7, 9]);
const distinct = seen.size;
> В C# `HashSet<int>` хранит одно вхождение каждого числа. Здесь `Count` равен двум.
=== java
var seen = new java.util.HashSet<>(java.util.List.of(7, 7, 9));
int distinct = seen.size();
> В C# `HashSet<int>` хранит одно вхождение каждого числа. Здесь `Count` равен двум.
=== cpp
std::unordered_set<int> seen{7, 7, 9};
auto distinct = seen.size();
> В C# `HashSet<int>` хранит одно вхождение каждого числа. Здесь `Count` равен двум.
=== c
int seen[10] = {0};
seen[7] = seen[9] = 1;
int distinct = seen[7] + seen[9];
> C может отмечать ключи в массиве для заранее известного диапазона. C# `HashSet<int>` не требует такого диапазона.
=== php
$seen = [7 => true, 9 => true];
$seen[7] = true;
$distinct = count($seen);
> В C# `HashSet<int>` хранит одно вхождение каждого числа. Здесь `Count` равен двум.
=== go
seen := map[int]bool{7: true, 9: true}
seen[7] = true
distinct := len(seen)
> В C# `HashSet<int>` хранит одно вхождение каждого числа. Здесь `Count` равен двум.
=== kotlin
val seen = hashSetOf(7, 7, 9)
val distinct = seen.size
> В C# `HashSet<int>` хранит одно вхождение каждого числа. Здесь `Count` равен двум.
=== swift
let seen: Set<Int> = [7, 7, 9]
let distinct = seen.count
> В C# `HashSet<int>` хранит одно вхождение каждого числа. Здесь `Count` равен двум.
=== rust
let seen = std::collections::HashSet::from([7, 7, 9]);
let distinct = seen.len();
> В C# `HashSet<int>` хранит одно вхождение каждого числа. Здесь `Count` равен двум.
```

```work
Очередь спасает сервер в час пик
Тысяча человек одновременно нажали «оплатить». Обрабатывать всех разом сервер не станет: заказы складывают в очередь, и несколько обработчиков разбирают её по порядку. Для этого есть отдельные программы, например RabbitMQ, но идея та же, что у `Queue`.

`HashSet` в это время следит, чтобы один заказ не обработали дважды.
```

## Что запомнить

- `HashSet` хранит только уникальные значения.
- `Queue` отдаёт в порядке прихода, `Stack` — в обратном.
- Перед извлечением проверяй, что коллекция не пуста.
