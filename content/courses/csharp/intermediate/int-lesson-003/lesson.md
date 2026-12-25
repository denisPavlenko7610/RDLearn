# Равенство

Ты научишься отличать «тот же объект» от «такие же данные».

## Архив Горизонта

Шлюз не пускает сотрудника: пропуск совпадает буква в букву, а система твердит «не тот». Кай хочет знать, что именно она сравнивает.

## Два объекта с одинаковыми данными

```csharp run
Pass a = new Pass("A7");
Pass b = new Pass("A7");
Console.WriteLine(a == b);
Console.WriteLine(a.Code == b.Code);

class Pass
{
    public string Code { get; }
    public Pass(string code) { Code = code; }
}
```

```text output
False
True
```

Для класса `==` по умолчанию спрашивает: это один и тот же объект? Строки сравниваются по содержимому, потому что так устроен `string`.

## Record сравнивает данные

Строка `record Pass(string Code);` объявляет ссылочный тип со свойством `Code` и сравнением по значениям.

```csharp run
var a = new Pass("A7");
var b = new Pass("A7");
Console.WriteLine(a == b);
Console.WriteLine(ReferenceEquals(a, b));

record Pass(string Code);
```

```text output
True
False
```

```quiz csi-q-005
Два объекта `class Pass` с одинаковым `Code`. Что даст `a.Equals(b)` без своей реализации?
- [x] False
- [ ] True
- [ ] Ошибку компиляции
> Базовый `Equals` тоже сравнивает ссылки.
```

```predict csi-q-006
Что выведет программа?
---
string x = "ok";
string y = "o" + "k";
Console.WriteLine(x == y);
= True
> Строки сравниваются по содержимому.
```

## Сломай и почини

Списку нужно найти пропуск по коду, а `Contains` отвечает `False`. Замени `class Pass` на `record Pass`, сохранив свойство.

```csharp run
var list = new System.Collections.Generic.List<Pass> { new Pass("B2") };
Console.WriteLine(list.Contains(new Pass("B2")));

class Pass
{
    public string Code { get; }
    public Pass(string code) { Code = code; }
}
```

```text output
False
```

## Что запомнить

- У классов `==` и `Equals` по умолчанию сравнивают ссылки.
- `record` сравнивает значения свойств.
- `ReferenceEquals` всегда спрашивает про сам объект.

Подробнее: [равенство в C#](https://learn.microsoft.com/dotnet/csharp/fundamentals/expressions/equality).
