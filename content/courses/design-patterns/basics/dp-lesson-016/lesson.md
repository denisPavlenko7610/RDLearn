# Composite: дерево как один объект

Папка внутри папки внутри папки. Считать размер можно одинаково на любой глубине, если узел и лист отвечают на один вопрос.

## Архив Горизонта

Размер архива считали двумя циклами: по папкам и по файлам в них. Третий уровень вложенности цикл не увидел, и диск переполнился.

## Проверки на каждом шагу

```csharp run
object[] archive = { 100, new object[] { 20, new object[] { 5 } } };
int total = 0;
foreach (object item in archive)
{
    if (item is int size) total += size;
    else if (item is object[] folder)
        foreach (object inner in folder)
            if (inner is int innerSize) total += innerSize;
}
Console.WriteLine(total);
```

```text output
120
```

Правильный ответ — 125, а вышло 120. Чтобы спуститься глубже, понадобился бы ещё один цикл, и ещё один.

## Общий вопрос для узла и листа

Composite даёт листу и контейнеру один интерфейс. Контейнер хранит список таких же элементов и отвечает, опросив их.

```csharp run
using System.Collections.Generic;
using System.Linq;

var archive = new Folder("архив")
{
    new File("карта", 100),
    new Folder("журналы")
    {
        new File("январь", 20),
        new Folder("черновики") { new File("заметка", 5) }
    }
};
Console.WriteLine(archive.Size);

interface INode
{
    int Size { get; }
}

record File(string Name, int Size) : INode;

class Folder(string name) : INode, IEnumerable<INode>
{
    private readonly List<INode> items = new();
    public string Name => name;
    public int Size => items.Sum(item => item.Size);
    public void Add(INode item) => items.Add(item);

    public IEnumerator<INode> GetEnumerator() => items.GetEnumerator();
    System.Collections.IEnumerator System.Collections.IEnumerable.GetEnumerator() => GetEnumerator();
}
```

```text output
125
```

```diagram
Код архива <actor> | сколько места занято? | Client
INode <interface> | файл или папка | Component
  Size

File | хранит свой размер | Leaf
Folder | складывает вложенное | Composite
  Add(item)
---
Код архива -> INode: Size
File => INode
Folder => INode
Folder -> File: внутри
---
1. Код архива > INode: Вопрос один и тот же: какой у тебя размер?
2. INode > File: Файл отвечает сразу: 100.
3. INode > Folder: Папка отвечает суммой.
4. Folder > File: Она задаёт тот же вопрос каждому, кто внутри, даже если это другая папка.
> Одиночный файл и целое дерево отвечают на один вопрос одинаково.
```

Папка не знает, файл перед ней или другая папка: она спрашивает `Size`, и тот сам спускается вниз. Глубина может быть любой. Метод `Add` вместе с `IEnumerable` позволяет писать содержимое в фигурных скобках.

```quiz dp-q-163
Чему равен размер пустой папки в этом решении?
- [x] 0: сумма пустого списка
- [ ] Программа упадёт
- [ ] `null`: файлов нет
> Отдельная проверка не понадобилась. Пустой случай вышел правильным сам.
```

## Куда поставить Add

```quiz dp-q-164
Стоит ли объявить `Add` в интерфейсе `INode`, чтобы не различать узлы?
- [x] Нет: файл не может принять вложенный элемент, и пришлось бы бросать исключение
- [ ] Да: тогда все узлы полностью одинаковы
- [ ] Да: иначе папку нельзя наполнить
> Одинаковость ценой заглушек нарушает LSP. Каталог паттернов допускает оба варианта, но в C# обычно оставляют `Add` только у контейнера.
```

```bug
Подсчёт не заканчивается. Какая строка создала бесконечное дерево?
---
var root = new Folder("root");
var logs = new Folder("logs");
root.Add(logs);
logs.Add(root); <-
Console.WriteLine(root.Size);
> Папка оказалась внутри самой себя. Рекурсия не найдёт листа и переполнит стек. `Add` должен отказывать, если новый элемент уже содержит эту папку.
```

Так устроены сцены в Unity (`Transform` с детьми), элементы страницы и меню. Для плоского списка паттерн не нужен.

```compare unity
foreach (Transform child in transform) child.gameObject.SetActive(false);
=== unreal
Root->SetVisibility(false, true);
> Второй аргумент говорит: и всем детям тоже.
=== godot
for child in get_children(): child.hide()
> Вся игра это дерево узлов, одинаковых снаружи.
=== roblox
for _, item in model:GetDescendants() do print(item.Name) end
> Метод сразу отдаёт всё дерево, без своей рекурсии.
```

```work
Дерево бывает глубже, чем кажется
Папки, комментарии, меню, части сцены: дерево встречается каждую неделю. Две ловушки ловят на ревью. Первая: цикл, когда папку положили в саму себя. Вторая: рекурсия по дереву, которое прислал пользователь. Глубину ограничивают или обходят дерево своим стеком.
```

## Что запомнить

- Лист и контейнер отвечают на один и тот же вопрос.
- Контейнер складывает ответы детей, глубина не важна.
- Дерево не должно содержать само себя.
