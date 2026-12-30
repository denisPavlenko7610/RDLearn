# Ковариантность и контравариантность: in и out

Курьер — это робот. А список курьеров — это список роботов? Ответ зависит от того, что с ним собираются делать.

## Архив Горизонта

Аравинд подключает симулятор к сети станций. Его метод печатает любых роботов, но список курьеров принимать отказывается, и причина не очевидна.

## Почему список нельзя

```csharp run broken
using System.Collections.Generic;

List<Courier> couriers = new List<Courier>();
List<Robot> robots = couriers;
robots.Add(new Welder());

class Robot { }
class Courier : Robot { }
class Welder : Robot { }
```

Будь это разрешено, в списке курьеров оказался бы сварщик. Поэтому `List<T>`, куда можно добавлять, требует точного типа.

## Только отдаёт: out

```csharp run
using System.Collections.Generic;

List<Courier> couriers = new List<Courier> { new Courier("A7"), new Courier("B2") };
PrintAll(couriers);

static void PrintAll(IEnumerable<Robot> robots)
{
    foreach (Robot robot in robots) Console.WriteLine(robot.Name);
}

class Robot
{
    public string Name { get; }
    public Robot(string name) => Name = name;
}

class Courier : Robot
{
    public Courier(string name) : base(name) { }
}
```

```text output
A7
B2
```

Через `IEnumerable<T>` элементы можно только получать. Каждый курьер — робот, испортить ничего нельзя, и подстановка разрешена. В объявлении это записано словом `out`: `IEnumerable<out T>`. Такое свойство называют **ковариантностью**.

```quiz csi-q-027
Метод только читает элементы. Какой параметр примет больше разных аргументов?
- [ ] `List<Robot>`
- [x] `IEnumerable<Robot>`
- [ ] `Robot[]`, потому что массив проще
> `IEnumerable<Robot>` подойдёт и списку, и массиву, и множеству, причём с любыми наследниками.
```

## Только принимает: in

```csharp run
Action<Robot> repair = robot => Console.WriteLine($"repair {robot.Name}");
Action<Courier> repairCourier = repair;
repairCourier(new Courier("A7"));

class Robot
{
    public string Name { get; }
    public Robot(string name) => Name = name;
}

class Courier : Robot
{
    public Courier(string name) : base(name) { }
}
```

```text output
repair A7
```

Кто умеет чинить любого робота, починит и курьера. Здесь направление обратное: общий обработчик подставляют вместо частного. Это контравариантность, слово `in`.

```predict csi-q-028
Что выведет программа?
---
using System.Collections.Generic;
IEnumerable<string> words = new List<string> { "a", "b" };
IEnumerable<object> items = words;
int count = 0;
foreach (object item in items) count++;
Console.WriteLine(count);
= 2
> `string` — наследник `object`, а `IEnumerable` только отдаёт элементы.
```

Для значимых типов это не работает: `IEnumerable<int>` нельзя присвоить `IEnumerable<object>`, потому что каждое число пришлось бы упаковать.

```work
Пишут редко, встречают каждый день
Своё `out T` в проекте появляется раз в год. А пользуешься им постоянно: список котов передаётся туда, где ждут `IEnumerable<Animal>`, именно благодаря ему. Компилятор ругается на `List`? Попроси параметр поскромнее: `IReadOnlyList` или `IEnumerable`.
```

## Что запомнить

- `out` — тип только выходит наружу: можно подставить наследника.
- `in` — тип только принимают: можно подставить более общий.
- Для чтения принимай `IEnumerable<T>`, а не `List<T>`.
