# Договоры API

Неверный аргумент почти всегда всплывает далеко от места, где его передали. Остановим его на входе.

## Архив Горизонта

Диапазон давления задали как «от 9 до 2». Станция молча сочла неверным каждое показание.

## Проверка на входе

```csharp run
try
{
    SetPressure(-5);
}
catch (ArgumentOutOfRangeException error)
{
    Console.WriteLine(error.ParamName);
}

static void SetPressure(int bar)
{
    ArgumentOutOfRangeException.ThrowIfNegative(bar);
}
```

```text output
bar
```

Метод сразу сообщает, какой аргумент нарушил договор. Без проверки неверное значение уходит дальше и проявляется далеко от причины. В .NET есть готовые помощники: `ThrowIfNull`, `ThrowIfNegative`, `ThrowIfGreaterThan`, `ThrowIfNullOrEmpty`.

```quiz csa-q-051
Где лучше проверять аргумент?
- [x] В начале метода или конструктора
- [ ] Там, где значение в итоге что-то сломает
- [ ] Нигде: вызывающий не ошибается
> Тогда ошибка указывает на настоящую причину.
```

## Объект не бывает неверным

```csharp run
var window = new Window(2, 9);
Console.WriteLine(window.Contains(9));
Console.WriteLine(window.Contains(10));

class Window
{
    public int Min { get; }
    public int Max { get; }

    public Window(int min, int max)
    {
        ArgumentOutOfRangeException.ThrowIfGreaterThan(min, max);
        (Min, Max) = (min, max);
    }

    public bool Contains(int value) => value >= Min && value <= Max;
}
```

```text output
True
False
```

Конструктор проверяет правило один раз, а свойства без сеттеров не дают его нарушить позже. Включены ли границы, часть договора: назови это в документации метода.

## Исключение или Try

```csharp run
Console.WriteLine(int.TryParse("12", out int number) ? number : -1);
Console.WriteLine(int.TryParse("мусор", out number) ? number : -1);
```

```text output
12
-1
```

Неверный ввод пользователя ожидаем, и метод `Try...` сообщает о нём результатом. Нарушение договора кодом программы — ошибка, и исключение помогает её найти.

```quiz csa-q-052
Пользователь ввёл буквы вместо числа. Что уместнее?
- [x] TryParse и понятное сообщение
- [ ] ArgumentOutOfRangeException без перехвата
- [ ] Считать это нулём молча
> Это ожидаемый случай, а не сбой программы.
```

```pairs csa-q-053
Соедини ситуацию и подходящий ответ метода.
передали null вместо обязательного объекта = ArgumentNullException
число вне допустимого диапазона = ArgumentOutOfRangeException
объект уже закрыт, а его читают = ObjectDisposedException
пользователь опечатался в форме = false из Try-метода
> Первые три — ошибки в коде вызывающего. Последнее случается каждый день и ошибкой программы не является.
```

## Ограничения

Проверка не заменяет типы: если значение всегда неотрицательное и несёт смысл, отдельный тип с проверкой в конструкторе избавляет от повторов.

## Что запомнить

- Проверяй аргументы там, где они входят.
- Не давай создать объект в неверном состоянии.
- Ожидаемый отказ возвращай результатом.
