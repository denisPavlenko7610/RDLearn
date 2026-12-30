# Nullable-ссылки и проверка null

Для строк и объектов `null` был возможен всегда. Современный C# позволяет записать это в типе, и тогда компилятор сам ищет опасные места.

## Архив Горизонта

Программа связи упала среди ночи: у новой станции не заполнили имя дежурного. Кай спрашивает, почему об этом узнали от упавшей программы, а не заранее.

## Обещание в типе

`#nullable enable` включает проверку. После этого `string` означает «строка есть всегда», а `string?` — «может не быть».

```csharp run
#nullable enable
string station = "North";
string? operatorName = null;

Console.WriteLine(station.Length);
Console.WriteLine(operatorName?.Length ?? 0);
Console.WriteLine(operatorName ?? "nobody on duty");
```

```text output
5
0
nobody on duty
```

Напиши здесь `operatorName.Length` без `?`, и Visual Studio или Rider подчеркнут строку предупреждением. Это именно предупреждение: программа всё равно соберётся. В новых проектах .NET проверка включена сразу.

## Компилятор помнит проверку

```csharp run
#nullable enable
Print("Mira");
Print(null);

static void Print(string? name)
{
    if (string.IsNullOrWhiteSpace(name))
    {
        Console.WriteLine("empty");
        return;
    }
    Console.WriteLine(name.ToUpper());
}
```

```text output
MIRA
empty
```

После раннего `return` компилятор знает, что `name` не пуст, и больше не спорит.

```quiz csi-q-013
Что делает знак `!` в `name!.Length`?
- [ ] Проверяет `name` и бросает понятную ошибку
- [ ] Заменяет `null` пустой строкой
- [x] Только убирает предупреждение: при `null` программа упадёт
> `!` — обещание программиста, а не проверка. Его оставляют для редких случаев, когда компилятор не может увидеть очевидное.
```

## Остановить null на входе

Чужой код может не читать предупреждений. На границе класса нужна проверка во время работы.

```csharp run
#nullable enable
string? input = null;
try
{
    var card = new Card(input!);
    Console.WriteLine(card.Name);
}
catch (ArgumentNullException error)
{
    Console.WriteLine($"Missing: {error.ParamName}");
}

class Card
{
    public string Name { get; }
    public Card(string name) => Name = name ?? throw new ArgumentNullException(nameof(name));
}
```

```text output
Missing: name
```

`?? throw` читается так: возьми значение, а если его нет, остановись здесь. Ошибка указывает на причину, а не на случайное место в середине программы.

```predict csi-q-014
Что выведет программа?
---
string text = null;
Console.WriteLine(text?.Trim().Length ?? -1);
Console.WriteLine($"[{text}]");
= -1
= []
> `?.` отменяет всю цепочку после себя, а подстановка превращает `null` в пустую строку.
```

```work
Старый проект включают по частям
Включил `Nullable` в проекте на пять лет, получил три тысячи предупреждений. Поэтому включают по файлам: `#nullable enable` сверху, и так с самых важных. А восклицательный знак, который затыкает предупреждение, на ревью просят объяснить.
```

## Что запомнить

- `string?` говорит, что значения может не быть. `string` обещает, что оно есть.
- Предупреждения помогают при написании, а проверка на входе — при работе.
- `!` ничего не проверяет.
