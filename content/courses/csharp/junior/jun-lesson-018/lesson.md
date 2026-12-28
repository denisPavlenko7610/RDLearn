# Свои исключения, throw и finally

Метод не всегда может исправить проблему сам. Тогда он честно о ней сообщает, а решение принимает тот, кто его вызвал.

## Архив Горизонта

Робот уехал с зарядом минус десять, и никто не заметил: метод молча принял неверное число. Кай просит, чтобы такие случаи были слышны.

## Сообщить о нарушении

`throw` прерывает метод и передаёт исключение наверх.

```csharp run
try
{
    SetCharge(-10);
    Console.WriteLine("Charge saved");
}
catch (ArgumentOutOfRangeException error)
{
    Console.WriteLine($"Rejected: {error.ParamName}");
}

static void SetCharge(int charge)
{
    if (charge < 0 || charge > 100)
        throw new ArgumentOutOfRangeException(nameof(charge));
    Console.WriteLine($"Charge: {charge}");
}
```

```text output
Rejected: charge
```

`nameof(charge)` превращает имя в текст. Если переименовать параметр, строка изменится вместе с ним.

## Исключение со своим именем

Когда стандартные типы не объясняют суть, создают свой. Он наследует `Exception` и может хранить данные.

```csharp run
try
{
    Send("A7", 5);
}
catch (LowEnergyException error)
{
    Console.WriteLine($"{error.Message}, need {error.Missing} more");
}

static void Send(string robot, int energy)
{
    if (energy < 20) throw new LowEnergyException(robot, 20 - energy);
    Console.WriteLine($"{robot} is on the way");
}

class LowEnergyException : Exception
{
    public int Missing { get; }
    public LowEnergyException(string robot, int missing) : base($"{robot} is too weak")
    {
        Missing = missing;
    }
}
```

```text output
A7 is too weak, need 15 more
```

```quiz csj-q-035
Почему не стоит писать `catch (Exception)` вокруг всей программы и ничего не выводить?
- [ ] Так нельзя по правилам языка
- [x] Ошибки исчезнут молча, и причину не найти
- [ ] Программа станет медленнее
> Лови то, что умеешь обработать. Остальное должно быть заметно.
```

## finally выполняется всегда

```csharp run
Work(false);
Work(true);

static void Work(bool fail)
{
    try
    {
        Console.WriteLine("Door open");
        if (fail) throw new InvalidOperationException("Jam");
    }
    catch (InvalidOperationException error)
    {
        Console.WriteLine(error.Message);
    }
    finally
    {
        Console.WriteLine("Door closed");
    }
}
```

```text output
Door open
Door closed
Door open
Jam
Door closed
```

`finally` сработает и после успеха, и после ошибки. В нём закрывают файлы, соединения и двери.

```predict csj-q-036
Что выведет программа?
---
try
{
    Console.WriteLine("A");
    int.Parse("x");
    Console.WriteLine("B");
}
catch (FormatException)
{
    Console.WriteLine("C");
}
finally
{
    Console.WriteLine("D");
}
= A
= C
= D
> После ошибки `B` пропускается, срабатывает `catch`, а `finally` выполняется в любом случае.
```

## Что запомнить

- `throw` сообщает о нарушении, вызывающий код решает, что делать.
- Своё исключение объясняет причину и несёт данные.
- `finally` выполняется всегда.
