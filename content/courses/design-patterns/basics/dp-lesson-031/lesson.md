# Visitor: новая операция для готовых типов

Типы узлов давно устоялись, а операции над ними всё прибывают: посчитать, напечатать, проверить. Научимся добавлять операции, не трогая узлы.

## Архив Горизонта

В классы чертежа дописали печать, экспорт, проверку и смету. Класс `Pipe` на двадцать строк вырос до четырёхсот, и о трубах в нём осталось мало.

## Операция отдельно от узлов

```csharp run
INode[] plan = { new Pipe(12), new Valve("главный"), new Pipe(8) };
var cost = new CostVisitor();
foreach (var node in plan)
    node.Accept(cost);
Console.WriteLine($"смета {cost.Total}");

interface INode
{
    void Accept(IVisitor visitor);
}

interface IVisitor
{
    void Visit(Pipe pipe);
    void Visit(Valve valve);
}

record Pipe(int Length) : INode
{
    public void Accept(IVisitor visitor) => visitor.Visit(this);
}

record Valve(string Name) : INode
{
    public void Accept(IVisitor visitor) => visitor.Visit(this);
}

class CostVisitor : IVisitor
{
    public int Total { get; private set; }
    public void Visit(Pipe pipe) => Total += pipe.Length * 10;
    public void Visit(Valve valve) => Total += 500;
}
```

```text output
смета 700
```

```diagram
INode <interface> | деталь плана | Element
  Accept(visitor)
IVisitor <interface> | операция над планом | Visitor
  Visit(Pipe)
  Visit(Valve)

Pipe <record> | труба
Valve <record> | клапан
CostVisitor | считает смету
  Total
---
INode -> IVisitor: Visit(this)
Pipe => INode
Valve => INode
CostVisitor => IVisitor
---
1. Pipe > INode: Труба принимает посетителя: `Accept(visitor)`.
2. INode > IVisitor: И вызывает `Visit(this)`. Компилятор уже знает, что это `Pipe`.
3. IVisitor > CostVisitor: Смета прибавляет длину × 10.
4. Valve > INode: Клапан приведёт в другой метод: `Visit(Valve)`, плюс 500.
> Новая операция добавляется новым посетителем, трубы и клапаны не меняются.
```

Visitor выносит операцию в отдельный объект. Узел в `Accept` вызывает `visitor.Visit(this)`, и компилятор уже знает точный тип `this`, поэтому выбирает нужную перегрузку. Это называют **двойной диспетчеризацией**: метод выбирается и по узлу, и по посетителю.

```quiz dp-q-313
Почему нельзя просто вызвать `visitor.Visit(node)`, где `node` имеет тип `INode`?
- [x] Перегрузку выбирает компилятор по типу переменной, а не по настоящему типу объекта
- [ ] Интерфейсы нельзя передавать в методы
- [ ] `Visit` доступен только внутри узла
> Для `INode` подходящей перегрузки нет. Внутри `Pipe` слово `this` имеет тип `Pipe`, и всё сходится.
```

## Современный способ

Сопоставление с образцом в C# делает то же без `Accept`:

```csharp run
using System.Linq;

INode[] plan = { new Pipe(12), new Valve("главный") };
Console.WriteLine(plan.Sum(Cost));
Console.WriteLine(string.Join(", ", plan.Select(Describe)));

static int Cost(INode node) => node switch
{
    Pipe pipe => pipe.Length * 10,
    Valve => 500,
    _ => throw new NotSupportedException(node.GetType().Name)
};

static string Describe(INode node) => node switch
{
    Pipe { Length: > 10 } => "длинная труба",
    Pipe => "труба",
    Valve valve => $"клапан {valve.Name}",
    _ => throw new NotSupportedException(node.GetType().Name)
};

interface INode;
record Pipe(int Length) : INode;
record Valve(string Name) : INode;
```

```text output
620
длинная труба, клапан главный
```

Коротко и понятно. Но если добавить `Pump` и забыть о нём в одной из операций, ошибка появится только при запуске.

```csharp run broken
new CostVisitor().Visit(new Pipe(12));

interface IVisitor
{
    void Visit(Pipe pipe);
    void Visit(Pump pump);
}

record Pipe(int Length);
record Pump(int Power);

class CostVisitor : IVisitor
{
    public void Visit(Pipe pipe) { }
}
```

С Visitor компилятор называет каждую операцию, где новый тип не обработан. Допиши `Visit(Pump pump)`.

## Что меняется чаще

```pairs
Соедини то, что меняется, и удобное решение.
часто новые операции, типы постоянны = Visitor или switch
часто новые типы, операции постоянны = метод в интерфейсе узла
и то и другое редко = как короче
> Эту развилку называют проблемой выражения: удобно расширять либо типы, либо операции.
```

```quiz dp-q-314
В игре постоянно добавляют предметы, а действий с ними два. Подойдёт ли Visitor?
- [x] Нет: каждый новый предмет заставит менять всех посетителей
- [ ] Да: предметы — это дерево
- [ ] Да: действий мало, значит, посетителей мало
> Здесь лучше обычный интерфейс с двумя методами, который реализует каждый предмет.
```

## Как посетитель накапливает стоимость

Маршрут обходит трубу длиной 3 и один клапан. Стоимость должна составить 530. Выполни запрос дважды. Откуда во втором ответе могло бы появиться 1060?

```compare aspnet
var cost = new CostVisitor();
pipe.Accept(cost);
valve.Accept(cost);
return Results.Ok(cost.Total);
=== express
const cost = new CostVisitor();
pipe.accept(cost);
valve.accept(cost);
return res.json(cost.total);
> Оба элемента получают один экземпляр cost. Если создать нового посетителя перед клапаном, потеряется стоимость трубы.
=== fastapi
cost = CostVisitor()
pipe.accept(cost)
valve.accept(cost)
return cost.total
> В Python для разных типов часто используют методы visit_pipe и visit_valve. Выбор делает сам элемент внутри accept.
=== django
cost = CostVisitor()
pipe.accept(cost)
valve.accept(cost)
return JsonResponse({"value": cost.total})
> Создавай накопитель внутри представления. Общий экземпляр в модуле мог бы сохранить сумму от прошлого запроса.
=== spring
var cost = new CostVisitor();
pipe.accept(cost);
valve.accept(cost);
return ResponseEntity.ok(cost.total());
> Внутри accept конкретный элемент вызывает подходящую перегрузку visit. Сам контроллер типы элементов не проверяет.
```

```work
Живёт там, где есть дерево кода
Анализаторы C# написаны на Visitor: Roslyn даёт `CSharpSyntaxWalker`, а ты отвечаешь только за интересные узлы. В обычных проектах вместо него пишут `switch` по типам. Он короче, а для закрытых иерархий и `union` из C# 15 компилятор сам напомнит о забытом варианте.
```

## Что запомнить

- Visitor добавляет операции, не меняя классы узлов.
- `Accept` нужен, чтобы выбрать метод по настоящему типу.
- Для небольшого набора типов в C# обычно хватает `switch`.
