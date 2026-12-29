# Interpreter

Ты научишься описывать маленький язык как дерево объектов.

## Архив Горизонта

Правила сигнализации писали кодом, и каждое новое требовало пересборки.

## Грамматика из узлов

Выражение `2 + 3 - 1` — это дерево: числа в листьях, операции в узлах.

```csharp run
var expression = new Minus(new Plus(new Number(2), new Number(3)), new Number(1));
Console.WriteLine(expression.Value());

interface IExpression
{
    int Value();
}

record Number(int Amount) : IExpression
{
    public int Value() => Amount;
}

record Plus(IExpression Left, IExpression Right) : IExpression
{
    public int Value() => Left.Value() + Right.Value();
}

record Minus(IExpression Left, IExpression Right) : IExpression
{
    public int Value() => Left.Value() - Right.Value();
}
```

```text output
4
```

## Разбор строки

Простые выражения без приоритетов читаются по порядку.

```csharp run
var parts = "2 + 3 - 1".Split(' ');
int result = int.Parse(parts[0]);
for (int i = 1; i < parts.Length; i += 2)
{
    int next = int.Parse(parts[i + 1]);
    result = parts[i] == "+" ? result + next : result - next;
}
Console.WriteLine(result);
```

```text output
4
```

Если язык растёт, появляются приоритеты и скобки, и самодельный разбор становится хрупким. Тогда берут библиотеку разбора.

```quiz dp-q-231
Что в дереве выражения является листом?
- [x] Число
- [ ] Операция сложения
- [ ] Скобка
> Узел-операция состоит из других выражений.
```

```text
Minus(Plus(Number 2, Number 3), Number 1)
```

## Компромисс

Паттерн хорош для крошечной грамматики. Не выполняй пользовательский ввод как код: это дыра в безопасности.

```quiz dp-q-232
Когда Interpreter не подходит?
- [x] Когда язык большой и быстро растёт
- [ ] Когда правил три
- [ ] Когда выражения — дерево
> Классов и разбора становится слишком много.
```

## Что запомнить

- Выражение — дерево объектов.
- Значение считается рекурсивно.
- Большой язык требует настоящего парсера.
