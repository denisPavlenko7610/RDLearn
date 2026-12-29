# Статические члены класса

Заряд у каждого робота свой, а счётчик выпущенных роботов — один на всех. Такие общие данные принадлежат классу, а не объекту.

## Архив Горизонта

Два робота получили номер 12: каждый считал сам. Мира просит вести нумерацию в одном месте.

## Поле объекта и поле класса

```csharp run
Robot first = new Robot("A7");
Robot second = new Robot("B2");

Console.WriteLine($"{first.Name}: {first.Number}");
Console.WriteLine($"{second.Name}: {second.Number}");
Console.WriteLine(Robot.Total);

class Robot
{
    public static int Total;
    public string Name;
    public int Number;

    public Robot(string name)
    {
        Total++;
        Name = name;
        Number = Total;
    }
}
```

```text output
A7: 1
B2: 2
2
```

`Name` и `Number` есть у каждого робота. `Total` существует в одном экземпляре, и к нему обращаются через имя класса: `Robot.Total`.

```quiz csj-q-027
Создали пять роботов. Сколько полей `Total` в программе?
- [x] Одно
- [ ] Пять
- [ ] Шесть
> Статическое поле принадлежит классу и не повторяется в объектах.
```

## Методы без объекта

Статический метод не нуждается в объекте. Так устроен `Math.Max`.

```csharp run
Console.WriteLine(Converter.ToFahrenheit(20));

static class Converter
{
    public static double ToFahrenheit(double celsius) => celsius * 1.8 + 32;
}
```

```text output
68
```

Класс со словом `static` состоит только из общих методов, создать его объект нельзя.

```csharp run broken
Console.WriteLine(Robot.Describe());

class Robot
{
    public string Name = "A7";
    public static string Describe() => $"Robot {Name}";
}
```

`Describe` не знает, чьё имя взять: объекта у него нет. Убери `static` и вызови метод у созданного робота.

```predict csj-q-028
Что выведет программа?
---
Counter a = new Counter();
Counter b = new Counter();
a.Add();
b.Add();
b.Add();
Console.WriteLine(Counter.Shared);
Console.WriteLine(b.Own);

class Counter
{
    public static int Shared;
    public int Own;
    public void Add() { Shared++; Own++; }
}
= 3
= 2
> `Shared` увеличивали оба счётчика, `Own` у каждого свой.
```

```compare csharp
int count = Registry.Count;
class Registry { public static int Count = 2; }
=== python
class Registry:
    count = 2
count = Registry.count
> Статическое поле C# доступно по имени типа. Создавать объект для чтения не требуется.
=== javascript
class Registry { static count = 2; }
const count = Registry.count;
> Статическое поле C# доступно по имени типа. Создавать объект для чтения не требуется.
=== typescript
class Registry { static count: number = 2; }
const count = Registry.count;
> Статическое поле C# доступно по имени типа. Создавать объект для чтения не требуется.
=== java
class Registry { static int count = 2; }
int count = Registry.count;
> Статическое поле C# доступно по имени типа. Создавать объект для чтения не требуется.
=== cpp
struct Registry { inline static int count = 2; };
int count = Registry::count;
> Статическое поле C# доступно по имени типа. Создавать объект для чтения не требуется.
=== c
static int registry_count = 2;
int count = registry_count;
> C здесь хранит значение на уровне файла. C# связывает общее значение с конкретным типом.
=== php
class Registry { public static int $count = 2; }
$count = Registry::$count;
> Статическое поле C# доступно по имени типа. Создавать объект для чтения не требуется.
=== go
var registryCount = 2
count := registryCount
> В Go переменная здесь принадлежит пакету. C# обращается к общему полю через имя класса.
=== kotlin
class Registry { companion object { var count = 2 } }
val count = Registry.count
> Статическое поле C# доступно по имени типа. Создавать объект для чтения не требуется.
=== swift
class Registry { static var count = 2 }
let count = Registry.count
> Статическое поле C# доступно по имени типа. Создавать объект для чтения не требуется.
=== rust
struct Registry;
impl Registry { const COUNT: i32 = 2; }
let count = Registry::COUNT;
> Здесь Rust использует константу типа. C# также позволяет объявлять изменяемое общее поле через `static`.
```

```work
Общее изменяемое поле — общий источник бед
Статическое поле видят все запросы сервера одновременно, и один пользователь вдруг получает корзину другого. Поэтому в `static` держат константы и методы без памяти, вроде `Math.Max`. А то, что должно быть одно на программу, создают один раз и передают через конструктор.
```

## Что запомнить

- `static` — одно на весь класс, обращаются через имя класса.
- Статический метод не видит полей объекта.
- Общие изменяемые данные легко испортить, поэтому их держат мало.
