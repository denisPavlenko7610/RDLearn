# Список List

Веди очередь, которая меняется во время работы: добавляй в неё роботов, убирай уехавших и проверяй, сколько осталось.

Список подходит для корзины покупок или очереди задач, когда число элементов меняется.

## Архив Горизонта

К Рену выстроилась очередь на ремонт. Вагоны и дроны приходят и уходят, а массив не умеет ни расти, ни сжиматься. Для поисков Дельты нужны все.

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

## Создать список

В угловых скобках пишут, **что** лежит в списке: `List<int>`, `List<string>`, `List<bool>`. Одни скобки пустые, другие с начальными значениями.

```csharp run
using System.Collections.Generic;

List<int> empty = new List<int>();
List<int> numbers = new List<int> { 4, 8 };
List<string> robots = ["A7", "B2"];

Console.WriteLine(empty.Count);
Console.WriteLine(numbers.Count);
Console.WriteLine(robots.Count);
```

```text output
0
2
2
```

Последняя запись самая короткая, она появилась в C# 12. Ещё можно написать `List<int> x = new();`: тип уже назван слева.

```csharp run broken
using System.Collections.Generic;

List<int> numbers = new List<int>();
numbers.Add("five");
Console.WriteLine(numbers.Count);
```

Список помнит, что в нём лежат числа, и текст не примет. Этим он похож на массив.

```pairs
Соедини массив и список по смыслу.
a.Length = list.Count
new int[5] = new List<int>()
a[0] = list[0]
Array.Sort(a) = list.Sort()
> Длина называется по-разному: у массива `Length`, у списка `Count`. Путают все.
```

```quiz cs-q-385
Сколько элементов в `new List<int>()`?
- [x] Ноль, список пустой
- [ ] Один
- [ ] Четыре
> Место появится, когда начнёшь добавлять.
```

```csharp run crash
using System.Collections.Generic;

List<int> numbers = new List<int>();
numbers[0] = 5;
Console.WriteLine(numbers[0]);
```

Записать в ячейку, которой ещё нет, нельзя. Сначала `Add`, потом можно менять по номеру.

```order
Собери программу: пустой список, два имени, показать количество.
1. List<string> crew = new();
2. crew.Add("Mira");
3. crew.Add("Ren");
4. Console.WriteLine(crew.Count);
> Выведет 2. Каждый `Add` увеличивает `Count` на один.
```

## Добавить и вставить

`Add` ставит в конец. Чтобы встать в середину, есть `Insert(номер, значение)`: остальные подвинутся.

```csharp run
using System.Collections.Generic;

List<string> queue = ["A7", "B2"];
queue.Add("C3");
queue.Insert(0, "VIP");
queue.Insert(2, "X9");
Console.WriteLine(string.Join(" ", queue));
```

```text output
VIP A7 X9 B2 C3
```

```predict cs-q-386
Что выведет программа?
---
using System.Collections.Generic;

List<int> a = [1, 3];
a.Insert(1, 2);
a.Add(4);
Console.WriteLine(string.Join(",", a));
= 1,2,3,4
> Двойка встала под номером 1, тройка подвинулась, четвёрка в конец.
```

Несколько значений добавляют сразу: `AddRange`.

```csharp run
using System.Collections.Generic;

List<int> day = [5, 7];
int[] night = { 1, 2 };
day.AddRange(night);
Console.WriteLine(string.Join(" ", day));
```

```text output
5 7 1 2
```

```quiz cs-q-387
Почему `Insert(0, x)` на длинном списке медленнее, чем `Add(x)`?
- [x] Всех остальных приходится подвинуть на один
- [ ] Он проверяет типы
- [ ] Они одинаковы
> Вставка в начало списка из миллиона — это миллион сдвигов. Если вставлять в начало нужно часто, берут другую коллекцию.
```

```fill cs-q-388
Новый робот срочный, его ставят первым. Что вставить?
---
List<string> q = ["A7", "B2"];
q.[[Insert(0, "FIX")|Add("FIX")|Insert(1, "FIX")]];
Console.WriteLine(q[0]);
> Первое место — номер 0.
```

## Убрать

Способов три. `Remove(значение)` ищет первое такое же, `RemoveAt(номер)` убирает по номеру, `Clear()` — всех.

```csharp run
using System.Collections.Generic;

List<string> queue = ["A7", "B2", "C3", "D4"];
queue.Remove("B2");
queue.RemoveAt(0);
Console.WriteLine(string.Join(" ", queue));
queue.Clear();
Console.WriteLine(queue.Count);
```

```text output
C3 D4
0
```

После удаления номера сдвигаются: `C3` был третьим, а стал первым.

```predict cs-q-389
Что выведет программа?
---
using System.Collections.Generic;

List<int> a = [10, 20, 30, 40];
a.RemoveAt(1);
Console.WriteLine(a[1]);
Console.WriteLine(a.Count);
= 30
= 3
> Двадцать ушло, и под номером 1 теперь 30. Осталось три.
```

`Remove` отвечает, получилось ли: `true`, если нашёл и убрал. Ошибки не будет, даже если такого нет.

```predict cs-q-390
Что выведет программа?
---
using System.Collections.Generic;

List<string> q = ["A7"];
Console.WriteLine(q.Remove("B2"));
Console.WriteLine(q.Remove("A7"));
Console.WriteLine(q.Count);
= False
= True
= 0
> `B2` не нашёлся. `A7` убрали, список опустел.
```

А вот `RemoveAt` с неверным номером уронит программу, как и чтение `a[99]`.

```quiz cs-q-391
Нужно взять первого из очереди и убрать его. Какой порядок верный?
- [x] `string next = q[0]; q.RemoveAt(0);`
- [ ] `q.RemoveAt(0); string next = q[0];`
- [ ] `string next = q.Remove(0);`
> Сначала запомни, потом убирай. Иначе в `next` окажется уже второй.
```

```bug
В списке чисел нужно убрать само число 3, а убирается что-то другое. Где ошибка?
---
List<int> a = [3, 5, 7, 9];
a.RemoveAt(3); <-
Console.WriteLine(string.Join(" ", a));
> `RemoveAt(3)` убрал элемент под номером 3, девятку. Нужно `a.Remove(3)`.
```

```pairs
Соедини метод с тем, что ему передают.
Add = значение
Remove = значение, которое ищем
RemoveAt = номер
Insert = номер и значение
Clear = ничего
> Слово `At` в названии всегда означает «по номеру».
```

## Обойти список

Всё как с массивом: `foreach`, когда номер не нужен, `for` с `Count`, когда нужен.

```csharp run
using System.Collections.Generic;

List<string> queue = ["A7", "B2", "C3"];

foreach (string robot in queue)
{
    Console.WriteLine(robot);
}
for (int i = 0; i < queue.Count; i++)
{
    Console.WriteLine($"{i + 1}. {queue[i]}");
}
```

```text output
A7
B2
C3
1. A7
2. B2
3. C3
```

```predict cs-q-392
Что выведет программа?
---
using System.Collections.Generic;

List<int> even = new();
for (int i = 1; i <= 7; i++)
{
    if (i % 2 == 0) even.Add(i);
}
Console.WriteLine(string.Join(" ", even));
Console.WriteLine(even.Count);
= 2 4 6
= 3
> Заранее неизвестно, сколько будет чётных. Списку это не мешает.
```

```quiz cs-q-393
Почему результат отбора кладут в список, а не в массив?
- [x] Неизвестно, сколько элементов подойдёт
- [ ] Массив не хранит числа
- [ ] Список быстрее
> Массиву размер нужен сразу, список растёт по дороге.
```

```order
Собери отбор имён длиннее трёх букв.
1. List<string> longNames = new();
2. foreach (string name in names)
3. {
4. if (name.Length > 3) longNames.Add(name);
5. }
6. Console.WriteLine(longNames.Count);
> Пустой список, обход, проверка, добавление, ответ.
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
Вместимость списка и число записей
При импорте файла известно, что в нём около тысячи строк. Можно заранее выделить место для них. Сразу после создания `Count` всё равно равен нулю. Попытка записать первую строку через `lines[0]` закончится ошибкой, пока в список ничего не добавили.
+ при чтении файла реже приходится переносить элементы в более просторное хранилище
- если файл короткий, часть выделенного места пустует
--- csharp
List<string> lines = new(capacity: 1000);
lines.Add("Первая строка");
```

## Как убирать правильно

Есть три честных способа. Первый: идти с **конца**. Тогда сдвиг затронет только тех, кого уже проверили.

```csharp run
using System.Collections.Generic;

List<int> charge = [90, 5, 8, 70, 3];
for (int i = charge.Count - 1; i >= 0; i--)
{
    if (charge[i] < 10) charge.RemoveAt(i);
}
Console.WriteLine(string.Join(" ", charge));
```

```text output
90 70
```

А что будет, если идти с начала?

```predict cs-q-394
Что выведет программа?
---
using System.Collections.Generic;

List<int> charge = [90, 5, 8, 70];
for (int i = 0; i < charge.Count; i++)
{
    if (charge[i] < 10) charge.RemoveAt(i);
}
Console.WriteLine(string.Join(" ", charge));
= 90 8 70
> Убрали 5, и восьмёрка сдвинулась на её место. А счётчик уже ушёл дальше и её не заметил.
```

```quiz cs-q-395
Почему обход с начала пропускает элементы?
- [ ] Так работает только с числами
- [x] После удаления следующий занимает освободившийся номер, а `i` уже увеличился
- [ ] `RemoveAt` удаляет сразу два
> Ошибка коварна: если два маленьких числа не стоят рядом, всё выглядит верно.
```

Второй способ — собрать новый список из тех, кто остаётся. Третий — попросить готовый метод `RemoveAll` и передать ему правило.

```csharp run
using System.Collections.Generic;

List<int> charge = [90, 5, 8, 70, 3];
int removed = charge.RemoveAll(c => c < 10);
Console.WriteLine(removed);
Console.WriteLine(string.Join(" ", charge));
```

```text output
3
90 70
```

Запись `c => c < 10` читается так: «для каждого `c` ответь, меньше ли он десяти». Это маленький метод без имени, **лямбда**. Подробно о них позже.

```fill cs-q-396
Из очереди уходят все роботы на букву `X`. Какое правило?
---
List<string> q = ["A7", "X1", "X2", "B2"];
q.RemoveAll([[r => r.StartsWith("X")|r => "X"|r.StartsWith("X")]]);
Console.WriteLine(q.Count);
> Слева от стрелки имя для элемента, справа ответ «да» или «нет».
```

```pairs
Соедини задачу со способом.
убрать по условию = RemoveAll
убрать одного известного = Remove
собрать подходящих отдельно = новый список и Add
убрать во время своего обхода = for с конца
> Через `foreach` не убирает ни один из них.
```

## Найти в списке

`Contains` отвечает «есть ли», `IndexOf` — «под каким номером». Для условий посложнее есть `Find` и `Exists` с правилом.

```csharp run
using System.Collections.Generic;

List<int> charge = [40, 85, 12, 90];
Console.WriteLine(charge.Contains(12));
Console.WriteLine(charge.IndexOf(90));
Console.WriteLine(charge.IndexOf(7));
Console.WriteLine(charge.Exists(c => c > 88));
Console.WriteLine(charge.Find(c => c > 50));
```

```text output
True
3
-1
True
85
```

```predict cs-q-397
Что выведет программа?
---
using System.Collections.Generic;

List<string> crew = ["Mira", "Ren", "Kai", "Sam"];
Console.WriteLine(crew.IndexOf("Kai"));
Console.WriteLine(crew.Find(n => n.Length == 3));
= 2
= Ren
> Кай стоит под номером 2. Первый с тремя буквами — `Ren`.
```

```quiz cs-q-398
`Find` на списке чисел ничего не нашёл. Что он вернёт?
- [ ] Ошибку
- [x] `0`, и его легко принять за настоящее число
- [ ] `-1`
> Для чисел «ничего» — это ноль. Поэтому сначала проверяют `Exists` или ищут номер через `FindIndex`: он честно вернёт −1.
```

## Порядок в списке

`Sort` расставляет по возрастанию, тексты — по алфавиту. `Reverse` разворачивает.

```csharp run
using System.Collections.Generic;

List<int> a = [30, 10, 20];
a.Sort();
Console.WriteLine(string.Join(" ", a));
a.Reverse();
Console.WriteLine(string.Join(" ", a));

List<string> names = ["Ren", "Aravind", "Mira"];
names.Sort();
Console.WriteLine(string.Join(" ", names));
```

```text output
10 20 30
30 20 10
Aravind Mira Ren
```

```csharp run broken
using System.Collections.Generic;

List<int> a = [3, 1, 2];
List<int> sorted = a.Sort();
Console.WriteLine(sorted[0]);
```

`Sort` меняет сам список и ничего не возвращает. Если нужен и старый порядок, сделай копию: `List<int> copy = new(a);`.

```predict cs-q-399
Что выведет программа?
---
using System.Collections.Generic;

List<int> a = [3, 1, 2];
List<int> copy = new(a);
copy.Sort();
Console.WriteLine(a[0]);
Console.WriteLine(copy[0]);
= 3
= 1
> Копия своя, поэтому сортировка не тронула исходный список.
```

```predict cs-q-400
А если копию сделать простым присваиванием?
---
using System.Collections.Generic;

List<int> a = [3, 1, 2];
List<int> b = a;
b.Sort();
Console.WriteLine(a[0]);
= 1
> `b = a` копирует адрес. Список один, и он отсортирован.
```

Чтобы сортировать по своему правилу, методу передают сравнение двух элементов.

```csharp run
using System.Collections.Generic;

List<string> names = ["Aravind", "Ren", "Mira"];
names.Sort((x, y) => x.Length.CompareTo(y.Length));
Console.WriteLine(string.Join(" ", names));
```

```text output
Ren Mira Aravind
```

```quiz cs-q-401
Как получить числа по убыванию?
- [ ] `a.Reverse();`
- [ ] `a.Sort(-1);`
- [x] `a.Sort(); a.Reverse();`
> `Reverse` сам не сортирует: он только разворачивает то, что есть.
```

## Список и массив

Массив превращают в список и обратно, когда метод просит одно, а у тебя другое.

```csharp run
using System.Collections.Generic;

int[] array = { 1, 2, 3 };
List<int> list = new(array);
list.Add(4);
int[] back = list.ToArray();
Console.WriteLine(array.Length);
Console.WriteLine(back.Length);
```

```text output
3
4
```

```pairs
Соедини ситуацию с выбором.
дни недели = массив
очередь на ремонт = список
клетки доски 8 на 8 = таблица int[,]
> Главный вопрос: будет ли меняться количество?
```

```quiz cs-q-402
Метод принимает `List<int>`, добавляет туда число и ничего не возвращает. Увидит ли это тот, кто вызвал?
- [ ] Только если список пустой
- [x] Да: в метод передали адрес того же списка
- [ ] Нет, метод работает с копией
> Как и с массивом. Если портить чужой список не хочешь, работай с копией.
```

## Очередь к Рену

Соберём мастерскую: роботы приходят, срочных ставят вперёд, починенные уходят, тех, у кого не осталось заряда, отправляют на зарядку.

```csharp run
using System.Collections.Generic;

List<string> queue = ["A7", "B2"];
List<int> energy = [40, 5];

Arrive("C3", 60, urgent: false);
Arrive("X9", 15, urgent: true);
Show();

int low = energy.FindIndex(e => e < 10);
if (low >= 0)
{
    Console.WriteLine($"{queue[low]} goes to charge");
    queue.RemoveAt(low);
    energy.RemoveAt(low);
}

while (queue.Count > 0)
{
    Console.WriteLine($"fixed {queue[0]}");
    queue.RemoveAt(0);
    energy.RemoveAt(0);
}

void Arrive(string name, int charge, bool urgent)
{
    int place = urgent ? 0 : queue.Count;
    queue.Insert(place, name);
    energy.Insert(place, charge);
}

void Show() => Console.WriteLine(string.Join(" ", queue));
```

```text output
X9 A7 B2 C3
B2 goes to charge
fixed X9
fixed A7
fixed C3
```

```quiz cs-q-403
Почему из двух списков убирают по одному и тому же номеру?
- [ ] Чтобы списки были короче
- [x] Имя и заряд под одним номером — это один робот
- [ ] Так требует `RemoveAt`
> Забудешь про второй список, и чужой заряд достанется чужому роботу. Классы избавят от этого через два урока.
```

```quiz cs-q-404
Для настоящих очередей в .NET есть отдельный тип `Queue`. Чем он лучше списка?
- [x] Он берёт первого без сдвига остальных
- [ ] Он хранит только текст
- [ ] Он сортирует сам
> О нём и других коллекциях расскажет уровень «Уверенный код».
```

## Что запомнить

- `List<T>` хранит значения по порядку и может менять размер. Длина называется `Count`.
- `Add` ставит в конец, `Insert` — на номер, `Remove` убирает по значению, `RemoveAt` — по номеру.
- Не меняй список внутри `foreach`: иди с конца или бери `RemoveAll`.
- `Contains`, `IndexOf`, `Find` ищут. «Не нашли» — это `-1` или пустое значение.
- `Sort` меняет сам список. Копию делает `new(list)`, а `b = a` копирует только адрес.
