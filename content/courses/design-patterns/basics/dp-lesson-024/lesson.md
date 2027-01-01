# Iterator: обход без раскрытия структуры

Вызывающему нужны элементы, а не то, как они хранятся. Дадим ему `foreach` и оставим внутренности закрытыми.

## Архив Горизонта

Журнал отдал наружу свой список, «только посмотреть». К утру кто-то вызвал у него `Clear`.

## Отдать элементы, а не список

```csharp run
using System.Collections.Generic;

var journal = new Journal();
journal.Add("обход");
journal.Add("связь");
foreach (string line in journal)
    Console.WriteLine(line);

class Journal : IEnumerable<string>
{
    private readonly List<string> lines = new();
    public void Add(string line) => lines.Add(line);

    public IEnumerator<string> GetEnumerator()
    {
        foreach (string line in lines)
            yield return line;
    }

    System.Collections.IEnumerator System.Collections.IEnumerable.GetEnumerator() => GetEnumerator();
}
```

```text output
обход
связь
```

Iterator отделяет обход от хранения. В C# паттерн встроен в язык: `IEnumerable<T>` говорит «меня можно обойти», `IEnumerator<T>` помнит место. Слово `yield return` просит компилятор написать `IEnumerator` за тебя. Вторая строка с `GetEnumerator` — старый интерфейс без типа, его требует `IEnumerable<T>`.

```diagram
foreach <actor> | хочет следующую строку | Client
Journal | журнал смены | Collection
  GetEnumerator()

Обход <data> | помнит место | Iterator
  Current
  MoveNext()
List <data> | спрятан внутри
---
foreach -> Journal: начать обход
Journal ..> Обход: создаёт
Обход -> List: читает
foreach -> Обход: дальше
---
1. foreach > Journal: Цикл просит у журнала обход, а не список.
2. Journal > Обход: Журнал создаёт объект, который помнит своё место.
3. foreach > Обход: Цикл просит следующую строку.
4. Обход > List: Обход берёт её из списка. Сам список наружу не выходит.
> У каждого `foreach` свой обход, поэтому два цикла по одному журналу не мешают друг другу.
```

## Обход выполняется по шагам

```predict dp-q-243
В каком порядке появятся строки?
---
using System.Collections.Generic;

foreach (int n in Numbers())
{
    Console.WriteLine($"взял {n}");
    if (n == 2) break;
}

static IEnumerable<int> Numbers()
{
    for (int i = 1; i <= 100; i++)
    {
        Console.WriteLine($"готовлю {i}");
        yield return i;
    }
}
= готовлю 1
= взял 1
= готовлю 2
= взял 2
> Метод останавливается на каждом `yield return` и продолжает, когда попросят следующий элемент. До 100 дело не дошло: чисел взяли два.
```

Это отложенное выполнение. Оно экономит работу, но у него есть обратная сторона.

```csharp run
using System.Collections.Generic;
using System.Linq;

int calls = 0;
IEnumerable<int> query = Load();
Console.WriteLine($"после создания: {calls}");
Console.WriteLine(query.Sum());
Console.WriteLine(query.Max());
Console.WriteLine($"загрузок: {calls}");

IEnumerable<int> Load()
{
    calls++;
    yield return 3;
    yield return 8;
}
```

```text output
после создания: 0
11
8
загрузок: 2
```

Создание последовательности ничего не выполнило, а каждый обход начал всё заново. Если загрузка дорогая, результат сохраняют: `var data = Load().ToList();`.

```quiz dp-q-244
Метод с `yield return` проверяет аргумент и бросает исключение в первой строке. Когда вызывающий его увидит?
- [x] При первом шаге обхода, а не при вызове метода
- [ ] Сразу при вызове метода
- [ ] Никогда: `yield` поглощает исключения
> Тело не начинает работать, пока не попросят первый элемент. Поэтому проверку выносят в обычный метод, а он возвращает результат второго, с `yield`.
```

## Дерево в одну строку

Рекурсивный обход тоже умещается в итератор:

```csharp run
using System.Collections.Generic;

var root = new Node("док", new Node("шлюз"), new Node("склад", new Node("ящик")));
Console.WriteLine(string.Join(" ", root.All()));

class Node(string name, params Node[] children)
{
    public IEnumerable<string> All()
    {
        yield return name;
        foreach (var child in children)
            foreach (string inner in child.All())
                yield return inner;
    }
}
```

```text output
док шлюз склад ящик
```

Клиент не знает, что внутри дерево. Для глубоких деревьев выгоднее обход со стеком: здесь каждый элемент проходит через все уровни вложенных итераторов.

```csharp run crash
using System.Collections.Generic;

var tasks = new List<string> { "обход", "связь" };
foreach (string task in tasks)
    if (task == "обход")
        tasks.Remove(task);
```

Менять список во время обхода нельзя: итератор замечает это и бросает `InvalidOperationException`. Обойди копию, `tasks.ToList()`, или вызови `RemoveAll`.

## Первые две записи журнала

В журнал по порядку добавили «док», «шлюз» и «склад». Экрану нужны только первые две строки. Проверь, какой способ обходит все три записи перед тем, как отбросить последнюю.

```compare aspnet
return Results.Ok(journal.Take(2).ToArray());
=== express
return res.json(Array.from(journal).slice(0, 2));
> Array.from сначала исчерпает итератор. Для длинного журнала выгоднее остановить цикл for…of после второй записи.
=== fastapi
return list(islice(journal, 2))
> Импортируй islice из itertools. Функция берёт элементы по очереди, поэтому ей подойдёт даже генератор без индексов.
=== django
return JsonResponse({"value": list(islice(journal, 2))})
> Здесь тоже нужен from itertools import islice. В список попадут только две строки, а ключ value позволит вернуть их внутри объекта.
=== spring
return ResponseEntity.ok(journal.stream().limit(2).toList());
> Здесь журнал предоставляет последовательный поток. Операция limit ограничивает обход до сбора списка.
```

```work
Два прохода вместо одного
Метод вернул `IEnumerable`, вызывающий посчитал `Count()`, а потом прошёл циклом. Запрос к базе выполнился дважды, и данные между проходами успели поменяться. Для этого есть правило анализатора CA1851, но включить его нужно самим. Если нужен готовый набор, метод возвращает список и говорит об этом типом.
```

## Что запомнить

- Итератор отдаёт элементы и скрывает хранение.
- `yield return` выполняется по шагам и заново при каждом обходе.
- Коллекцию не меняют, пока её обходят.
