# Ограничения where

Про `T` компилятор не знает ничего, поэтому почти ничего и не разрешает. Ограничение сообщает, что тип умеет.

## Архив Горизонта

Нужно выбрать самый важный сигнал. Для чисел один порядок, для имён другой, для тревог третий. Кай согласен на один метод, если в него нельзя передать то, что не сравнивается.

## Без обещания нельзя сравнить

```csharp run broken
Console.WriteLine(Max(3, 8));

static T Max<T>(T a, T b) => a > b ? a : b;
```

`>` определён не для каждого типа. Нужно условие: тип умеет сравнивать себя с таким же.

```csharp run
Console.WriteLine(Max(3, 8));
Console.WriteLine(Max("kai", "mira"));

static T Max<T>(T a, T b) where T : IComparable<T>
    => a.CompareTo(b) > 0 ? a : b;
```

```text output
8
mira
```

`CompareTo` возвращает число: больше нуля — первый старше, меньше нуля — младше, ноль — равны.

## Свой тип тоже подходит

```csharp run
var worst = Max(new Alarm("door", 2), new Alarm("fire", 9));
Console.WriteLine(worst.Name);

static T Max<T>(T a, T b) where T : IComparable<T>
    => a.CompareTo(b) > 0 ? a : b;

record Alarm(string Name, int Level) : IComparable<Alarm>
{
    public int CompareTo(Alarm other) => Level.CompareTo(other.Level);
}
```

```text output
fire
```

Метод не изменился. Тип сам объяснил, что значит «больше».

```quiz csi-q-025
Метод создаёт внутри себя `new T()`. Какое ограничение для этого нужно?
- [ ] `where T : class`
- [x] `where T : new()`
- [ ] `where T : struct, class`
> `new()` требует открытый конструктор без параметров. `class` говорит только о том, что тип ссылочный.
```

## Что ещё можно потребовать

- `where T : class` — ссылочный тип, `where T : struct` — значимый.
- `where T : Robot` — этот класс или наследник.
- `where T : IStorage, new()` — несколько условий, `new()` стоит последним.

```fill csi-q-026
Метод должен принимать только тех, кто умеет заряжаться.
---
ChargeAll(new[] { new Rover() });

static void ChargeAll<T>(T[] items) where T : [[ICharge|new()|class]]
{
    foreach (T item in items) item.Charge();
}

interface ICharge { void Charge(); }
class Rover : ICharge { public void Charge() => Console.WriteLine("charged"); }
> Вызвать `Charge` можно, только если тип обещал этот метод.
```

```work
Числа всех видов
С `INumber<T>` можно написать сумму сразу для `int`, `decimal` и своих денег. До него в библиотеках лежало по десять одинаковых методов. В обычном проекте ограничение чаще скромное: `where T : class` или свой интерфейс.
```

## Что запомнить

- `where` перечисляет, что тип обязан уметь.
- `IComparable<T>` даёт сравнение через `CompareTo`.
- Требуй ровно то, чем пользуешься.
