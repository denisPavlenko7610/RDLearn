# Делегаты: Action, Func и свой тип

Методы можно хранить в переменных, как числа. Тогда программа выбирает, что сделать, без длинного `switch`.

## Архив Горизонта

Пульт сети понимает двенадцать команд, и каждая новая удлиняет один и тот же `switch`. Две смены правили его одновременно, и команда «свет» пропала.

## Действие как значение

```csharp run
Func<int, int, int> plan = Math.Max;
Console.WriteLine(plan(3, 8));

plan = Add;
Console.WriteLine(plan(3, 8));

Action<string> report = Console.WriteLine;
report("done");

static int Add(int a, int b) => a + b;
```

```text output
8
11
done
```

Тип, который хранит метод, называют делегатом. У `Func` последний тип в скобках — результат. `Action` ничего не возвращает. После имени метода скобок нет: он передан, а не вызван.

## Таблица команд

```csharp run
using System.Collections.Generic;

var commands = new Dictionary<string, Func<int, int>>
{
    ["double"] = value => value * 2,
    ["half"] = value => value / 2,
    ["reset"] = _ => 0
};

int charge = 30;
foreach (string name in new[] { "double", "half", "half", "sing" })
{
    if (commands.TryGetValue(name, out var command)) charge = command(charge);
    else Console.WriteLine($"unknown: {name}");
}
Console.WriteLine(charge);
```

```text output
unknown: sing
15
```

Чтобы добавить команду, достаточно строки в словаре.

```quiz csi-q-041
В чём разница между `Run(Check)` и `Run(Check())`?
- [ ] Её нет
- [x] Первый передаёт сам метод, второй вызывает его сразу и передаёт результат
- [ ] Второй быстрее
> Круглые скобки — это вызов. Без них имя метода становится значением.
```

## Свой тип делегата и несколько действий

```csharp run
Alert alert = (station, level) => Console.WriteLine($"{station}: {level}");
alert += (station, level) => Console.WriteLine($"log {station}");

alert("North", 3);

delegate void Alert(string station, int level);
```

```text output
North: 3
log North
```

`delegate` даёт сигнатуре имя, когда `Action<string, int>` непонятен. `+=` складывает действия: вызов выполнит их по очереди.

```predict csi-q-042
Что выведет программа?
---
Func<int> get = () => 1;
get += () => 2;
Console.WriteLine(get());
= 2
> Выполнились оба, но результат возвращает только последний. Поэтому складывают обычно `Action`.
```

## Что запомнить

- Имя метода без скобок — значение, со скобками — вызов.
- `Func` возвращает результат, `Action` нет.
- Словарь делегатов заменяет растущий `switch`.
