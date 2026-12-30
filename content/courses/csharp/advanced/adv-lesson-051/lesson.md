# Дерево выражений своими руками

Условие, записанное объектами, можно не только вычислить, но и показать оператору словами.

## Архив Горизонта

Фильтры тревог задавались кодом, и оператор не мог посмотреть, почему сработала тревога.

## Узлы вместо кода

Дерево выражений описывает условие как объекты: сравнение, константа, «и». Его можно вычислить, напечатать или перевести в другой язык. В .NET это делает `System.Linq.Expressions`, но на сайте эта сборка не подключена, поэтому соберём маленькое дерево сами.

```csharp run
var rule = new And(new Greater(5), new Less(10));
Console.WriteLine(Eval(rule, 7));
Console.WriteLine(Print(rule));

static bool Eval(Node node, int x) => node switch
{
    Greater g => x > g.Value,
    Less l => x < l.Value,
    And a => Eval(a.Left, x) && Eval(a.Right, x),
    _ => throw new NotSupportedException()
};

static string Print(Node node) => node switch
{
    Greater g => $"x > {g.Value}",
    Less l => $"x < {l.Value}",
    And a => $"({Print(a.Left)}) и ({Print(a.Right)})",
    _ => "?"
};

abstract record Node;
record Greater(int Value) : Node;
record Less(int Value) : Node;
record And(Node Left, Node Right) : Node;
```

```text output
True
(x > 5) и (x < 10)
```

Один и тот же узел обходят разные функции: вычисление и печать. Так провайдеры переводят дерево в SQL.

```quiz csa-q-511
Что даёт дерево выражений по сравнению с делегатом?
- [x] Его можно прочитать и перевести
- [ ] Оно выполняется быстрее всего
- [ ] Оно не требует памяти
> Делегат можно только вызвать.
```

```predict csa-q-513
Правило составлено из трёх узлов. Что напечатает программа?
---
Node rule = new And(new Greater(5), new Greater(8));
Console.WriteLine($"{Count(rule)} {Eval(rule, 7)}");

static int Count(Node node) => node is And a ? 1 + Count(a.Left) + Count(a.Right) : 1;
static bool Eval(Node node, int x) => node switch
{
    Greater g => x > g.Value,
    And a => Eval(a.Left, x) && Eval(a.Right, x),
    _ => false
};

abstract record Node;
record Greater(int Value) : Node;
record And(Node Left, Node Right) : Node;
= 3 False
> Третья функция — подсчёт узлов — появилась без правки самих узлов. А 7 больше пяти, но не больше восьми.
```

## В .NET

```csharp
ParameterExpression x = Expression.Parameter(typeof(int), "x");
var body = Expression.GreaterThan(x, Expression.Constant(5));
Func<int, bool> rule = Expression.Lambda<Func<int, bool>>(body, x).Compile();
```

`Compile` превращает дерево в делегат. Это недёшево, результат сохраняют.

```quiz csa-q-512
Зачем сохранять результат Compile?
- [x] Компиляция дерева стоит времени
- [ ] Иначе дерево удалится
- [ ] Делегат можно вызвать только раз
> Компилируют один раз, вызывают много.
```

## Ограничения

Не каждое выражение C# можно записать деревом: есть конструкции, которые лямбда-дерево не поддерживает. Для Native AOT `Compile` работает через интерпретатор и медленнее.

```work
Фильтр, который собирает человек
Экран с десятью фильтрами: город, цена, дата. Условия складывают через несколько `Where` подряд, и деревья руками строить не нужно. Свои узлы пишут, когда имя колонки приходит из настроек. И имя обязательно сверяют со списком разрешённых.
```

## Что запомнить

- Дерево — это данные об условии.
- Разные обходы дают разные действия.
- Скомпилированный делегат кэшируют.
