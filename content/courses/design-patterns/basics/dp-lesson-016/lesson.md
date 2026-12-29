# Composite

Ты научишься обращаться с одним объектом и с целой группой одинаково.

## Архив Горизонта

Размер папки считали одним способом, а файла другим, и каждый вложенный уровень требовал новой проверки.

## Проверки на каждом шагу

```csharp
if (item is Folder folder) { /* пройти внутрь */ }
else if (item is File file) { /* взять размер */ }
```

## Общий договор для листа и узла

```csharp run
using System.Collections.Generic;

var root = new Folder("логи", new List<INode>
{
    new FileNode("a", 3),
    new Folder("старые", new List<INode> { new FileNode("b", 5) }),
    new Folder("пустая", new List<INode>())
});
Console.WriteLine(root.Size());

interface INode
{
    int Size();
}

record FileNode(string Name, int Bytes) : INode
{
    public int Size() => Bytes;
}

record Folder(string Name, List<INode> Children) : INode
{
    public int Size()
    {
        int total = 0;
        foreach (var child in Children)
            total += child.Size();
        return total;
    }
}
```

```text output
8
```

Пустая папка сама даёт 0: отдельная проверка не нужна. Вложенность любой глубины обрабатывается тем же кодом.

```quiz dp-q-161
Почему Composite обходится без проверок типа?
- [x] Лист и узел выполняют один договор
- [ ] Папки не бывают пустыми
- [ ] Компилятор вычисляет размер заранее
> Вызывающий не различает их.
```

```text
INode ← FileNode (лист)
INode ← Folder ◇— INode[] (узел)
```

## Компромисс

Общий интерфейс сложно держать честным: операции «добавить ребёнка» у файла нет. Не выноси в договор то, что есть только у узлов. Циклические ссылки в дереве приведут к бесконечной рекурсии.

```quiz dp-q-162
Что вернёт Size пустой папки?
- [x] 0
- [ ] Исключение
- [ ] -1
> Цикл по пустому списку ничего не добавит.
```

## Что запомнить

- Лист и группа имеют общий договор.
- Рекурсия заменяет проверки.
- Специфичные операции не в общий интерфейс.
