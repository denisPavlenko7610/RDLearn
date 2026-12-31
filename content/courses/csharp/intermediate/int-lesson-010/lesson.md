# Записи: record, record struct и проверка данных

Запись сравнивается по данным и копируется через `with`. Осталось узнать, что ещё она умеет и где обещает меньше, чем кажется.

## Архив Горизонта

Станции обмениваются карточками грузов. В одной вес минус три, в другой два одинаковых ящика признаны разными. Иона хочет навести порядок до того, как карточек станет тысяча.

## Что компилятор пишет сам

```csharp run
var crate = new Crate("bolts", 12);
var (name, weight) = crate;

Console.WriteLine(crate);
Console.WriteLine($"{name}: {weight}");
Console.WriteLine(crate.GetHashCode() == new Crate("bolts", 12).GetHashCode());

record Crate(string Name, int Weight);
```

```text output
Crate { Name = bolts, Weight = 12 }
bolts: 12
True
```

Готовы понятный `ToString`, разбор на части, сравнение и хеш. Одинаковый хеш у равных записей позволяет делать их ключами словаря.

## Проверка при создании

```csharp run
try
{
    Console.WriteLine(new Crate("bolts", 12).Weight);
    Console.WriteLine(new Crate("ghost", -3).Weight);
}
catch (ArgumentOutOfRangeException error)
{
    Console.WriteLine($"Rejected: {error.ParamName}");
}

record Crate(string Name, int Weight)
{
    public int Weight { get; init; } = Weight >= 0
        ? Weight
        : throw new ArgumentOutOfRangeException(nameof(Weight));
}
```

```text output
12
Rejected: Weight
```

Свойство объявлено заново, и его начальное значение проходит проверку. Осторожно: `with { Weight = -3 }` запишет значение мимо неё, потому что `with` копирует готовый объект и вызывает `init`, а не конструктор.

## Record struct

`record struct` — значимый тип: копируется при присваивании и не требует отдельного объекта. По умолчанию его свойства можно менять, запрет добавляет `readonly`.

```csharp run
var a = new Point(1, 2);
var b = a;
b.X = 9;
Console.WriteLine(a);
Console.WriteLine(a == new Point(1, 2));

record struct Point(int X, int Y);
```

```text output
Point { X = 1, Y = 2 }
True
```

```quiz csi-q-019
В `record Route(string Name, int[] Stops)` сравнили две записи с одинаковыми именами и разными массивами `{ 1, 2 }`. Каким будет результат `==`?
- [ ] True: числа одинаковые
- [x] False: массивы сравниваются как ссылки
- [ ] Ошибка компиляции
> Запись сравнивает каждое свойство его собственным способом, а у массива он ссылочный.
```

```predict csi-q-020
Что выведет программа?
---
var first = new Tag("A", 1);
var second = first with { Number = 1 };
Console.WriteLine(first == second);
Console.WriteLine(ReferenceEquals(first, second));
record Tag(string Letter, int Number);
= True
= False
> `with` всегда создаёт новый объект, даже если данные совпали.
```

## Закрытая иерархия записей

У поезда на табло два возможных состояния. Когда поезд идёт по расписанию, достаточно названия станции. При задержке нужны ещё и минуты. Как заставить табло учесть оба случая?

С C# 15 можно объявить общую запись с модификатором `closed`. Получится **закрытая иерархия**. Прямых наследников можно объявить только в той же сборке, то есть в том же скомпилированном файле программы или библиотеки. Компилятор видит весь их список и проверяет, все ли варианты разобраны в выражении `switch`.

```csharp run
Console.WriteLine(Describe(new OnTime("North")));
Console.WriteLine(Describe(new Delayed("West", 7)));

static string Describe(Arrival arrival) => arrival switch
{
    OnTime train => train.Station,
    Delayed train => $"{train.Station} +{train.Minutes}"
};

closed record class Arrival;
sealed record class OnTime(string Station) : Arrival;
sealed record class Delayed(string Station, int Minutes) : Arrival;
```

```text output
North
West +7
```

Что изменится, если добавить ещё и отмену рейса? Допиши в конце `sealed record class Cancelled : Arrival;`. Теперь для `Cancelled` нет ветки. Компилятор предупредит о неполном разборе. Общая ветка `_` скрыла бы этот сигнал.

У `closed` и `sealed` разные задачи. Создать саму `Arrival` нельзя, зато внутри сборки можно добавить новый вариант. От записи с `sealed` наследоваться нельзя вообще.

```work
Записи на границе
Ответ сервера, строка отчёта, событие: всё это записи. Они короткие, сравниваются в тестах одной проверкой и сами печатаются в журнал. С последним аккуратнее: `ToString` записи выведет и пароль, если он там лежит.
```

## Что запомнить

- Запись подходит для данных: сравнение, хеш и вывод уже готовы.
- `readonly record struct` удобен для маленьких неизменяемых значений.
- Массив внутри записи по-прежнему сравнивается по ссылке.
