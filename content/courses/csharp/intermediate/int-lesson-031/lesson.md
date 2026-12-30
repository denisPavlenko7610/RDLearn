# Исключения: причина и повторный выброс

Бросить и поймать исключение несложно. Труднее передать его дальше так, чтобы на верхнем уровне было понятно, что именно пошло не так.

## Архив Горизонта

В ночном отчёте одна строка: «Не удалось загрузить станцию». Почему — неизвестно. Кай считает такие отчёты хуже молчания.

## Ошибка внутри ошибки

```csharp run
try
{
    Load("North", "4O");
}
catch (InvalidOperationException error)
{
    Console.WriteLine(error.Message);
    Console.WriteLine(error.InnerException.GetType().Name);
}

static void Load(string station, string charge)
{
    try
    {
        Console.WriteLine(int.Parse(charge));
    }
    catch (FormatException error)
    {
        throw new InvalidOperationException($"Cannot load {station}", error);
    }
}
```

```text output
Cannot load North
FormatException
```

Метод ловит техническую ошибку, добавляет то, что знает он один — имя станции, — и передаёт причину вторым аргументом. Она останется в `InnerException`.

## throw и throw error

```csharp run
try
{
    Save();
}
catch (Exception error)
{
    Console.WriteLine($"top: {error.Message}");
}

static void Save()
{
    try
    {
        throw new InvalidOperationException("disk is full");
    }
    catch (InvalidOperationException)
    {
        Console.WriteLine("cleanup");
        throw;
    }
}
```

```text output
cleanup
top: disk is full
```

Пустой `throw;` отправляет то же исключение дальше вместе с местом, где оно возникло. `throw error;` тоже отправит, но место перепишет на текущую строку, и искать причину станет сложнее.

```quiz csi-q-061
Когда ловить исключение не нужно?
- [ ] Когда оно может повториться
- [x] Когда метод не может ни исправить ситуацию, ни добавить полезного
- [ ] Когда его тип известен
> Пойманное и сразу отпущенное исключение — лишний код. Пусть его поймает тот, кто знает, что делать.
```

## Вся цепочка

```csharp run
Exception error = new InvalidOperationException("night report",
    new InvalidOperationException("station North",
        new FormatException("charge is not a number")));

for (Exception current = error; current != null; current = current.InnerException)
    Console.WriteLine($"{current.GetType().Name}: {current.Message}");
```

```text output
InvalidOperationException: night report
InvalidOperationException: station North
FormatException: charge is not a number
```

```predict csi-q-062
Что выведет программа?
---
try
{
    try { throw new FormatException("a"); }
    catch (FormatException) { throw new InvalidOperationException("b"); }
}
catch (Exception error)
{
    Console.WriteLine(error.Message);
    Console.WriteLine(error.InnerException == null);
}
= b
= True
> Причину не передали вторым аргументом, и она потеряна.
```

```work
По следу до первой причины
В журнале ночью одна строка: «Не удалось сохранить заказ». Почему, неизвестно, потому что исходную ошибку потеряли. С `InnerException` видна вся цепочка, до «закончилось место на диске». И ловят ошибку там, где могут что-то сделать, а не в каждом методе.
```

## Что запомнить

- Новое исключение оборачивает старое: `new …(сообщение, error)`.
- Передать дальше без изменений — `throw;`.
- Лови там, где можешь исправить или объяснить.
