# Обобщённое хранилище

Соберём всё, что было в модуле, в одну полезную вещь: хранилище, которому всё равно, что хранить, лишь бы у вещи был номер.

## Архив Горизонта

У сети есть роботы, грузы и пропуска, и для каждого написан свой каталог. В одном поиск не находит, в другом молча затирает. Ионе нужен один каталог с понятными правилами.

## Договор и ограничение

```csharp run
using System.Collections.Generic;

var robots = new Storage<Robot>();
robots.Add(new Robot(7, "A7"));
robots.Add(new Robot(2, "B2"));

Console.WriteLine(robots.TryGet(7, out Robot found) ? found.Name : "none");
Console.WriteLine(robots.TryGet(9, out _));
Console.WriteLine(robots.Count);

interface IHasId { int Id { get; } }
record Robot(int Id, string Name) : IHasId;

class Storage<T> where T : IHasId
{
    private readonly Dictionary<int, T> items = new Dictionary<int, T>();
    public int Count => items.Count;
    public void Add(T item) => items.Add(item.Id, item);
    public bool TryGet(int id, out T item) => items.TryGetValue(id, out item);
}
```

```text output
A7
False
2
```

Хранилище не знает слова «робот». Ему хватает `Id`, который обещает `IHasId`.

## Ошибка на языке задачи

Словарь при повторе ключа бросит `ArgumentException` с общими словами. Хранилище может объяснить лучше.

```csharp run
using System.Collections.Generic;

var storage = new Storage<Crate>();
storage.Add(new Crate(1));
try
{
    storage.Add(new Crate(1));
}
catch (InvalidOperationException error)
{
    Console.WriteLine(error.Message);
}

interface IHasId { int Id { get; } }
record Crate(int Id) : IHasId;

class Storage<T> where T : IHasId
{
    private readonly Dictionary<int, T> items = new Dictionary<int, T>();
    public void Add(T item)
    {
        if (!items.TryAdd(item.Id, item))
            throw new InvalidOperationException($"{typeof(T).Name} {item.Id} already exists");
    }
}
```

```text output
Crate 1 already exists
```

`typeof(T).Name` даёт имя настоящего типа: сообщение подойдёт любому содержимому.

```quiz csi-q-029
Хранилище отдаёт наружу сам `Dictionary` через открытое свойство. Чем это плохо?
- [ ] Словарь будет работать медленнее
- [x] Любой код сможет менять данные в обход правил хранилища
- [ ] Обобщённый класс так сделать не может
> Проверки в `Add` бесполезны, если рядом открыта задняя дверь.
```

```pairs
Соедини приём и причину.
where T : IHasId = Хранилищу нужен номер
TryGet = Отсутствие записи — обычный случай
throw в Add = Повтор номера — ошибка вызывающего
typeof(T).Name = Сообщение называет настоящий тип
> У каждого решения своя причина. Если её нет, код можно упростить.
```

```predict csi-q-030
Что выведет программа?
---
Console.WriteLine(Name<int>());
Console.WriteLine(Name<string>());
static string Name<T>() => typeof(T).Name;
= Int32
= String
> `int` — короткое имя типа `System.Int32`.
```

```work
Универсальное и скучное
Общее хранилище хорошо для справочников: города, роли, категории. Для заказов его быстро не хватает: нужны свои запросы, и метод `GetAll()` начинает тянуть в память полмиллиона строк. Поэтому общий код оставляют мелочам, а главному пишут своё.
```

## Что запомнить

- Хранилище требует от типа только номер.
- Внутренний словарь остаётся закрытым.
- `TryGet` — для ожидаемого отсутствия, исключение — для нарушения правил.
