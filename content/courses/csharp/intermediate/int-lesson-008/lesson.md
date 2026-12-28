# Образцы свойств и списков

Условие из шести `&&` трудно читать. Образец описывает, как должен выглядеть подходящий объект, целиком.

## Архив Горизонта

Рен отбирает роботов для Восточного района: включён, заряд выше 60, база на севере. Условие расползлось на полэкрана, и одну проверку на `null` уже потеряли.

## Образец свойств

```csharp run
var robot = new Robot("A7", 80, new Base("North", 2));

if (robot is { Charge: > 60, Home: { Name: "North" } })
    Console.WriteLine("fits");

if (robot is { Home.Floor: >= 2 and < 5, Name: var name })
    Console.WriteLine($"{name} is upstairs");

record Base(string Name, int Floor);
record Robot(string Name, int Charge, Base Home);
```

```text output
fits
A7 is upstairs
```

Внутри скобок перечисляют нужные свойства. `Home.Floor` заглядывает глубже, `var name` забирает значение в переменную.

## Null проверяется сам

```csharp run
Robot lost = null;
Robot homeless = new Robot("B2", null);

Console.WriteLine(lost is { Home.Name: "North" });
Console.WriteLine(homeless is { Home.Name: "North" });
Console.WriteLine(homeless is { Home: null });
Console.WriteLine(lost is { });

record Base(string Name);
record Robot(string Name, Base Home);
```

```text output
False
False
True
False
```

Образец `{ }` значит «любой объект, лишь бы он был». Поэтому `null` не подходит ни под один образец свойств, а программа не падает.

```quiz csi-q-015
Чем `robot is { Charge: > 60 }` отличается от `robot.Charge > 60`, если `robot` равен `null`?
- [x] Образец ответит `false`, обычная запись бросит исключение
- [ ] Ничем
- [ ] Образец бросит исключение раньше
> Образец сначала убеждается, что объект есть.
```

## Образец списка

Массивы и `List<T>` сравнивают по форме: сколько элементов, что в начале, что в конце.

```csharp run
string[] commands = { "move north 5", "stop", "scan a b c", "" };

foreach (string command in commands)
{
    string answer = command.Split(' ') switch
    {
        ["stop"] => "stopping",
        ["move", var side, var steps] => $"{steps} steps to {side}",
        ["scan", .. var targets] => $"{targets.Length} targets",
        _ => "unknown"
    };
    Console.WriteLine(answer);
}
```

```text output
5 steps to north
stopping
3 targets
unknown
```

`..` означает «сколько угодно элементов, даже ноль». После него можно забрать остаток в переменную.

```predict csi-q-016
Что выведет программа?
---
int[] data = { 1, 5, 9 };
Console.WriteLine(data is [1, ..]);
Console.WriteLine(data is [1, 9]);
Console.WriteLine(data is [.., > 8]);
= True
= False
= True
> `[1, 9]` требует ровно двух элементов.
```

## Что запомнить

- `{ Свойство: образец }` описывает нужную форму объекта и сам проверяет `null`.
- `var name` внутри образца достаёт значение.
- `[первый, .., последний]` сравнивает форму списка.
