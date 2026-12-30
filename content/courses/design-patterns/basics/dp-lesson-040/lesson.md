# Service Locator: спрятанные зависимости

Реестр выдаёт любую службу по запросу. Удобно, пока не спросишь, что нужно классу для работы.

## Архив Горизонта

Проверка печати упала с ошибкой «служба IClock не найдена». В конструкторе принтера часов не было.

## Реестр внутри класса

```csharp run crash
using System.Collections.Generic;

var printer = new Printer();
Console.WriteLine("принтер создан");
printer.Print("отчёт");

static class Services
{
    private static readonly Dictionary<Type, object> known = new();
    public static void Add<T>(T service) where T : notnull => known[typeof(T)] = service;
    public static T Get<T>() => known.TryGetValue(typeof(T), out object? service)
        ? (T)service
        : throw new InvalidOperationException($"служба {typeof(T).Name} не найдена");
}

interface IClock { int Hour { get; } }

class Printer
{
    public void Print(string text) => Console.WriteLine($"{Services.Get<IClock>().Hour}:00 {text}");
}
```

Service Locator — общий реестр, у которого классы сами берут зависимости. Объект создался без ошибок, а сломался при первом вызове. Строка `new Printer()` обещала, что ему ничего не нужно, и это неправда.

```diagram
Printer | печатает отчёт
  Print(text)
Services | глобальный реестр | Service Locator
  Get()

IClock <interface>
ILog <interface>
IUser <interface>
---
Printer -> Services: Get()
Services -> IClock
Services -> ILog
Services -> IUser
---
1. Printer: Конструктор пуст. По нему кажется, что принтеру ничего не нужно.
2. Printer > Services: А внутри метода он идёт в общий реестр…
3. Services > IClock: …и просит часы. Если их забыли зарегистрировать, об этом узнают только сейчас.
> Все пути ведут через реестр, поэтому настоящие зависимости принтера не видны.
```

## Через конструктор

```csharp run broken
var printer = new Printer();
printer.Print("отчёт");

interface IClock { int Hour { get; } }

class Printer(IClock clock)
{
    public void Print(string text) => Console.WriteLine($"{clock.Hour}:00 {text}");
}
```

Та же забывчивость, но теперь её находит компилятор: «нет аргумента для параметра `clock`». Передай часы, например `new FixedClock()` с `Hour => 9`, и программа соберётся.

```quiz dp-q-403
Почему Service Locator называют антипаттерном, хотя он тоже отделяет класс от реализации?
- [x] Он прячет зависимости: о них узнают при запуске, а не из конструктора
- [ ] Он работает медленнее конструктора
- [ ] Его нельзя использовать с интерфейсами
> Подменить службу в реестре можно, но сначала нужно прочитать весь класс, чтобы узнать, какие службы он возьмёт.
```

## Контейнер — не то же самое

DI-контейнер тоже хранит службы. Разница в том, кто к нему обращается.

```pairs
Соедини код и его название.
класс получает IClock в конструкторе = внедрение зависимости
класс вызывает provider.GetService<IClock>() внутри метода = Service Locator
Program один раз просит у контейнера главный объект = корень композиции
> `IServiceProvider` в параметрах обычного класса — тот же локатор, только без статического поля.
```

```bug
Где спрятана зависимость?
---
class OrderService(IOrders orders, IServiceProvider provider)
{
    public void Place(int id)
    {
        orders.Add(id);
        provider.GetRequiredService<IMailer>().Send(id); <-
    }
}
> Конструктор говорит об `IOrders`, но молчит об `IMailer`. Нужно `OrderService(IOrders orders, IMailer mailer)`.
```

Иногда без обращения к контейнеру не обойтись: каркас сам создаёт объекты, и в конструктор ничего не передать. В Unity у `MonoBehaviour` конструктора нет, поэтому зависимости передают отдельным методом или через контейнер. Но такое обращение держат на краю программы, а не в правилах.

```quiz dp-q-404
Как перевести на конструкторы большой старый проект с локатором?
- [x] По одному классу: добавить параметр, а вызовы локатора поднимать выше, к месту создания
- [ ] Удалить реестр сразу во всём проекте
- [ ] Передавать реестр в каждый конструктор
> Обращения постепенно поднимаются до корня композиции. Там им и место.
```

```work
Где он всё-таки уместен
Иногда конструктор вызываешь не ты: движок создаёт `MonoBehaviour`, десериализатор создаёт объекты. Там берут зависимость методом, полем с меткой или, реже, из локатора. Договорённость такая: обращаться к нему можно в одном входном месте, а не в середине правил.
```

## Что запомнить

- Зависимости видны в конструкторе, а не внутри методов.
- Локатор переносит ошибку с компиляции на запуск.
- К контейнеру обращаются только в корне композиции.
