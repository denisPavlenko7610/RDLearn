# Flyweight

Ты научишься делить неизменные данные между множеством объектов.

## Архив Горизонта

Тысяча деревьев на карте, и у каждого своя копия одной и той же текстуры.

## Что общее, а что своё

**Внутреннее состояние** одинаковое и неизменное: вид, картинка. **Внешнее** у каждого своё: координаты.

```csharp run
using System.Collections.Generic;

var factory = new TreeFactory();
var trees = new List<Tree>();
for (int i = 0; i < 1000; i++)
    trees.Add(new Tree(i, factory.Get(i % 2 == 0 ? "дуб" : "ель")));
Console.WriteLine($"деревьев {trees.Count}, видов {factory.Count}");
Console.WriteLine(ReferenceEquals(trees[0].Kind, trees[2].Kind));

record TreeKind(string Name, string Texture);

record Tree(int X, TreeKind Kind);

class TreeFactory
{
    private readonly Dictionary<string, TreeKind> kinds = new();
    public int Count => kinds.Count;

    public TreeKind Get(string name)
    {
        if (!kinds.TryGetValue(name, out var kind))
            kinds[name] = kind = new TreeKind(name, $"{name}.png");
        return kind;
    }
}
```

```text output
деревьев 1000, видов 2
True
```

Тысяча деревьев, а описаний только два.

```quiz dp-q-191
Что в этом примере внешнее состояние?
- [x] Координата дерева
- [ ] Название вида
- [ ] Имя файла текстуры
> Оно у каждого своё.
```

```text
Tree → TreeKind (общий)
TreeFactory хранит по одному TreeKind на вид
```

## Компромисс

Окупается при большом числе объектов с повторяющимися тяжёлыми данными. Общие данные обязаны быть неизменными: правка у одного изменила бы всех. Сначала измерь, что память действительно проблема.

```quiz dp-q-192
Почему общее состояние делают неизменяемым?
- [x] Им пользуются сразу многие объекты
- [ ] Так быстрее компилируется
- [ ] Иначе словарь не работает
> Изменение затронуло бы всех.
```

## Что запомнить

- Общее храни один раз.
- Своё передавай объекту.
- Общее не меняется.
