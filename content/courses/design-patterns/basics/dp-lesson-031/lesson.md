# Visitor

Ты научишься добавлять новые операции над деревом, не меняя классы узлов.

## Архив Горизонта

Дерево выражений печатали и считали, а потом захотели ещё проверку. Каждая операция правила все узлы.

## Операция отдельно от узлов

```csharp run
var tree = new Plus(new Number(2), new Number(5));
Console.WriteLine(tree.Accept(new Evaluate()));
Console.WriteLine(tree.Accept(new Print()));

interface IVisitor<T>
{
    T Number(Number node);
    T Plus(Plus node);
}

interface INode
{
    T Accept<T>(IVisitor<T> visitor);
}

record Number(int Value) : INode
{
    public T Accept<T>(IVisitor<T> visitor) => visitor.Number(this);
}

record Plus(INode Left, INode Right) : INode
{
    public T Accept<T>(IVisitor<T> visitor) => visitor.Plus(this);
}

class Evaluate : IVisitor<int>
{
    public int Number(Number node) => node.Value;
    public int Plus(Plus node) => node.Left.Accept(this) + node.Right.Accept(this);
}

class Print : IVisitor<string>
{
    public string Number(Number node) => node.Value.ToString();
    public string Plus(Plus node) => $"({node.Left.Accept(this)} + {node.Right.Accept(this)})";
}
```

```text output
7
(2 + 5)
```

Новая операция — новый класс-посетитель. Узлы не меняются.

## Простой способ в C#

Сопоставление с образцом часто заменяет весь механизм.

```csharp run
object tree = new Plus(new Number(2), new Number(5));
Console.WriteLine(Evaluate(tree));

static int Evaluate(object node) => node switch
{
    Number number => number.Value,
    Plus plus => Evaluate(plus.Left) + Evaluate(plus.Right),
    _ => throw new ArgumentException("неизвестный узел")
};

record Number(int Value);
record Plus(object Left, object Right);
```

```text output
7
```

## Компромисс

Visitor удобен, когда операций много, а виды узлов стабильны. Новый вид узла заставит менять всех посетителей.

```quiz dp-q-311
Что дёшево добавить в Visitor?
- [x] Новую операцию
- [ ] Новый вид узла
- [ ] Новый язык
> Узлы при этом не трогают.
```

```quiz dp-q-312
Чем в простых случаях заменяют Visitor в C#?
- [x] switch по типам
- [ ] Наследованием от object
- [ ] Статическими полями
> Сопоставление с образцом читается проще.
```

## Что запомнить

- Операция вынесена из узлов.
- Виды узлов должны быть стабильными.
- Часто хватает `switch`.
