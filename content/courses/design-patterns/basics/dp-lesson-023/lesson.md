# Interpreter: маленький язык внутри программы

Дизайнер хочет писать формулы урона сам, без программиста. Дадим ему крошечный язык и не дадим сломать программу.

## Архив Горизонта

Формулу мощности меняли в коде и пересобирали станцию. Потом позволили вводить её текстом, и кто-то ввёл «100 +».

## Выражение как дерево

`2 + 3 * 4` — это сумма, у которой справа произведение. Каждый узел дерева умеет вычислить себя:

```csharp run
IExpression formula = new Add(new Number(2), new Multiply(new Number(3), new Number(4)));
Console.WriteLine($"{formula} = {formula.Evaluate()}");

interface IExpression
{
    int Evaluate();
}

record Number(int Value) : IExpression
{
    public int Evaluate() => Value;
    public override string ToString() => Value.ToString();
}

record Add(IExpression Left, IExpression Right) : IExpression
{
    public int Evaluate() => Left.Evaluate() + Right.Evaluate();
    public override string ToString() => $"({Left} + {Right})";
}

record Multiply(IExpression Left, IExpression Right) : IExpression
{
    public int Evaluate() => Left.Evaluate() * Right.Evaluate();
    public override string ToString() => $"({Left} * {Right})";
}
```

```text output
(2 + (3 * 4)) = 14
```

```diagram
Add <record> | плюс | Expression

2 <data> | число
Multiply <record> | умножить | Expression

3 <data> | число
4 <data> | число
---
Add -> 2: Left
Add -> Multiply: Right
Multiply -> 3: Left
Multiply -> 4: Right
---
1. Add > 2: Сложение спрашивает левую часть: 2.
2. Add > Multiply: Потом правую. Там не число, а целое выражение.
3. Multiply > 3: Умножение спрашивает свои части: 3…
4. Multiply > 4: …и 4. Получается 12.
5. Add: Теперь есть обе части: 2 + 12 = 14.
> `2 + 3 * 4` как дерево: каждый узел умеет вычислить только себя.
```

Interpreter: у каждого правила языка свой класс узла, а вычисление — рекурсивный обход. Дерево узнаётся: это тот же Composite.

## От текста к дереву

Разбор текста в каталог паттерна не входит, но без него узлы пришлось бы создавать руками. Для выражений вида `5 + 7 - 2`, где всё считается слева направо, хватает цикла:

```csharp run
Console.WriteLine(Evaluate("5 + 7 - 2"));

static int Evaluate(string text)
{
    string[] parts = text.Split(' ', StringSplitOptions.RemoveEmptyEntries);
    int result = int.Parse(parts[0]);
    for (int i = 1; i < parts.Length; i += 2)
    {
        int right = int.Parse(parts[i + 1]);
        result = parts[i] switch
        {
            "+" => result + right,
            "-" => result - right,
            _ => throw new FormatException($"неизвестный знак {parts[i]}")
        };
    }
    return result;
}
```

```text output
10
```

```predict dp-q-233
Этот цикл встретил умножение, и знак `*` добавили в `switch`. Что напечатает программа?
---
int result = 2;
foreach (var (sign, value) in new[] { ('+', 3), ('*', 4) })
    result = sign == '+' ? result + value : result * value;
Console.WriteLine(result);
= 20
> Вышло `(2 + 3) * 4`. Чтобы умножение выполнялось раньше, разбор делят на уровни: сумма состоит из произведений, а произведения — из чисел.
```

## Ввод может быть любым

```csharp run crash
string[] parts = "100 +".Split(' ');
int right = int.Parse(parts[2]);
```

Пользователь ошибётся, это нормально. Программа должна ответить понятным сообщением: что не так и где. И важно, чего она не делает: текст не превращается в код C#, а складывается из заранее известных узлов. Удалить файл такой формулой нельзя.

```quiz dp-q-234
Почему опасно передать формулу пользователя компилятору C# или `eval` другого языка?
- [x] Вместо формулы можно прислать любой код, и он выполнится
- [ ] Компилятор не понимает арифметику
- [ ] Формулы станут считаться слишком быстро
> В своём языке можно ровно то, для чего есть узлы. Это и есть граница безопасности.
```

```pairs
Соедини задачу и решение.
5 постоянных правил скидок = обычный код
простые формулы от пользователя = Interpreter
полноценный язык с функциями = готовая библиотека или встроенный Lua
> Паттерн хорош для маленьких грамматик. С ростом языка классов становится слишком много.
```

## Одни числа, два дерева

Обработчик получает дерево для выражения (2 + 3) × 4. Перенеси умножение внутрь правой ветви сложения. Почему вместо 20 получится 14, хотя обработчик останется прежним?

```compare aspnet
return Results.Ok(expression.Evaluate());
=== express
return res.json(expression.evaluate());
> Метод evaluate принадлежит корню дерева. Узел сложения сам запрашивает значения у дочерних узлов.
=== fastapi
return expression.evaluate()
> В тесте передай два готовых дерева. Так можно проверить порядок действий отдельно от разбора текста запроса.
=== django
return JsonResponse({"value": expression.evaluate()})
> Ключ value остаётся прежним при любой глубине дерева. Для входных данных задай предел глубины до вычисления.
=== spring
return ResponseEntity.ok(expression.evaluate());
> Контроллеру достаточно интерфейса выражения. Новый вид операции можно проверить на таком же вызове evaluate.
```

```work
Свой язык это надолго
Маленький язык для скидок начинается с двух операторов. Через год от него просят переменные, функции и подсветку ошибок. Поэтому сначала пробуют готовое: выражения из библиотеки, JSON с правилами, Lua для модов. И никогда не выполняют чужую строку как код программы.
```

## Что запомнить

- Узел дерева соответствует правилу языка и умеет вычислить себя.
- Неверный ввод получает понятный отказ, а не падение.
- Для большого языка берут готовый инструмент.
