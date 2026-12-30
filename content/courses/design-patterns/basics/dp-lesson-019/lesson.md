# Flyweight: общее хранить один раз

Десять тысяч деревьев на карте выглядят одинаково. Хранить их внешний вид десять тысяч раз незачем.

## Архив Горизонта

Карта леса заняла всю память планшета. Каждое дерево носило с собой собственную копию текстуры.

## Два вида данных

Разложим поля дерева на две кучки:

- общее: вид, текстура, высота — одинаково у всех берёз;
- своё: координаты и здоровье — у каждого дерева отдельно.

Flyweight, «легковес», хранит общее в одном неизменяемом объекте, а отдельные объекты держат на него ссылку.

```csharp run
using System.Collections.Generic;

var kinds = new TreeKinds();
var forest = new List<Tree>();
for (int i = 0; i < 1000; i++)
    forest.Add(new Tree(i, i * 2, kinds.Get(i % 3 == 0 ? "ель" : "берёза")));

Console.WriteLine($"деревьев {forest.Count}, видов в памяти {kinds.Count}");
Console.WriteLine(ReferenceEquals(forest[0].Kind, forest[3].Kind));

record TreeKind(string Name, string Texture);
record Tree(int X, int Y, TreeKind Kind);

class TreeKinds
{
    private readonly Dictionary<string, TreeKind> known = new();
    public int Count => known.Count;

    public TreeKind Get(string name)
    {
        if (!known.TryGetValue(name, out var kind))
            known[name] = kind = new TreeKind(name, $"{name}.png");
        return kind;
    }
}
```

```text output
деревьев 1000, видов в памяти 2
True
```

```diagram
Tree 1 | x = 0, y = 0 | Context
Tree 2 | x = 3, y = 6 | Context
Tree 3 | x = 6, y = 12 | Context

TreeKinds | выдаёт готовые виды | Factory
  Get(name)
TreeKind «ель» <data> | один объект | Flyweight
  Texture = "ель.png"
---
Tree 1 -> TreeKind «ель»
Tree 2 -> TreeKind «ель»
Tree 3 -> TreeKind «ель»
TreeKinds ..> TreeKind «ель»: хранит
---
1. TreeKinds > TreeKind «ель»: Первый запрос «ель» создаёт вид с тяжёлой картинкой.
2. Tree 1 > TreeKind «ель»: Дерево хранит только своё место и ссылку на вид.
3. Tree 2 > TreeKind «ель»: Второе дерево получает ту же ссылку, картинка не копируется.
4. Tree 3 > TreeKind «ель»: Так тысяча деревьев обходится двумя видами в памяти.
> Своё у дерева только место, а общий вид хранится один раз.
```

Фабрика `TreeKinds` следит, чтобы каждый вид создавался один раз. `ReferenceEquals` проверяет, что две ссылки ведут к одному объекту.

```csharp run
long trees = 10_000, texture = 4_000, own = 16, reference = 8;
Console.WriteLine($"копии: {trees * (texture + own):N0} байт");
Console.WriteLine($"общий вид: {trees * (own + reference) + texture:N0} байт");
```

```text output
копии: 40,160,000 байт
общий вид: 244,000 байт
```

## Почему общее нельзя менять

```predict dp-q-193
Общий объект сделали изменяемым. Что напечатает программа?
---
var kind = new Kind { Color = "зелёная" };
var first = new Tree(kind);
var second = new Tree(kind);
first.Kind.Color = "жёлтая";
Console.WriteLine(second.Kind.Color);

class Kind { public string Color { get; set; } = ""; }
class Tree(Kind kind) { public Kind Kind => kind; }
= жёлтая
> Осень наступила для всего леса сразу. Поэтому общая часть неизменяема: запись без `set`. Если цвет у деревьев разный, это уже «своё» состояние.
```

```pairs
Для пули в игре определи, куда отнести данные.
модель и звук выстрела = общее: одинаковы у всех
урон этого типа пуль = общее, пока не зависит от выстрела
позиция и скорость = своё: разные в каждый миг
сколько пробила препятствий = своё: счётчик отдельной пули
> Проверка простая: если у двух пуль одного типа значение может отличаться, оно своё.
```

## Знакомые примеры

Строковые литералы в C# — готовый легковес: одинаковые литералы в программе ссылаются на один объект. В Unity ту же роль играют общие материалы и `ScriptableObject` с параметрами врага.

```quiz dp-q-194
Объектов сорок, данных у каждого немного. Стоит ли вводить Flyweight?
- [x] Нет: экономия незаметна, а код сложнее
- [ ] Да: память экономят всегда
- [ ] Да: без общего объекта нельзя сравнить два дерева
> Паттерн платит сложностью за память. Сначала измеряют, занимает ли повторяющееся хоть сколько-нибудь заметное место.
```

```compare unity
renderer.sharedMaterial = stone;
=== unreal
Mesh->SetMaterial(0, StoneMaterial);
> Свой вариант создают явно: `CreateDynamicMaterialInstance`.
=== godot
$Mesh.material_override = STONE
> Ресурсы общие сами по себе, отдельный делают через `duplicate()`.
=== roblox
stonePart:Clone().Parent = workspace
> У всех копий одна сетка в памяти: они ссылаются на общий `MeshId`.
```

```work
Тысяча материалов вместо одного
В Unity обращение к `renderer.material` создаёт копию, а `sharedMaterial` даёт общий. Перепутали, и у леса из тысячи деревьев тысяча материалов, телефон греется. Находят это профайлером памяти: одинаковых объектов слишком много. Сначала замер, потом Flyweight.
```

## Что запомнить

- Общее и своё состояние хранят отдельно.
- Общее неизменяемо и создаётся через фабрику один раз.
- Нужен, когда объектов много и память действительно мешает.
