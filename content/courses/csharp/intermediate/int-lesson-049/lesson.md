# Внедрение зависимостей (DI)

Классы получают части через конструктор. Остаётся вопрос: где все эти части создают?

## Архив Горизонта

Рен поменял журнал, и пришлось искать `new` по двадцати файлам. В девятнадцатом стоял старый журнал, и половина записей ушла в никуда.

## Одно место сборки

```csharp run
var journal = new ConsoleJournal();
var battery = new Battery(30);
var patrol = new Patrol(battery, journal);

patrol.Start();

interface IJournal { void Write(string text); }
class ConsoleJournal : IJournal { public void Write(string text) => Console.WriteLine(text); }

class Battery
{
    public int Charge { get; private set; }
    public Battery(int charge) => Charge = charge;
    public bool TrySpend(int energy)
    {
        if (energy > Charge) return false;
        Charge -= energy;
        return true;
    }
}

class Patrol
{
    private readonly Battery battery;
    private readonly IJournal journal;

    public Patrol(Battery battery, IJournal journal)
    {
        this.battery = battery;
        this.journal = journal;
    }

    public void Start() => journal.Write(battery.TrySpend(20) ? $"patrol, {battery.Charge} left" : "not enough");
}
```

```text output
patrol, 10 left
```

`Patrol` ничего не создаёт и честно перечисляет в конструкторе, что ему нужно. Вся сборка наверху программы. Это и есть внедрение зависимостей: ничего, кроме конструктора, для него не требуется.

## Контейнер внутри

Когда частей десятки, сборку поручают контейнеру. Он хранит рецепты: как создать то, что просят.

```csharp run
using System.Collections.Generic;

var services = new Container();
services.Add<IClock>(_ => new FixedClock(23));
services.Add(c => new Lights(c.Get<IClock>()));

Console.WriteLine(services.Get<Lights>().Mode);

interface IClock { int Hour { get; } }
record FixedClock(int Hour) : IClock;

class Lights
{
    private readonly IClock clock;
    public Lights(IClock clock) => this.clock = clock;
    public string Mode => clock.Hour >= 22 ? "night" : "day";
}

class Container
{
    private readonly Dictionary<Type, Func<Container, object>> recipes = new Dictionary<Type, Func<Container, object>>();
    public void Add<T>(Func<Container, T> recipe) where T : class => recipes[typeof(T)] = c => recipe(c);
    public T Get<T>() => (T)recipes[typeof(T)](this);
}
```

```text output
night
```

В ASP.NET Core контейнер уже есть. Там пишут `services.AddSingleton<IClock, SystemClock>()`, а параметры конструкторов он находит сам.

## Сколько живёт объект

- **Singleton** — один на всю программу: настройки, часы, общий кеш.
- **Scoped** — один на запрос: соединение с базой, корзина.
- **Transient** — новый при каждом обращении: лёгкие помощники.

```quiz csi-q-097
Singleton получил в конструктор объект, который должен жить один запрос. Что случится?
- [ ] Контейнер будет давать ему новый объект на каждый запрос
- [x] Короткоживущий объект останется с ним навсегда, и запросы будут делить чужие данные
- [ ] Ничего, порядок неважен
> Долгоживущий объект держит ссылку на то, что получил при создании. ASP.NET Core в режиме разработки находит такие ошибки при запуске.
```

```predict csi-q-098
Что выведет программа?
---
Func<Card> transient = () => new Card();
Card shared = new Card();
Func<Card> singleton = () => shared;
Console.WriteLine(ReferenceEquals(transient(), transient()));
Console.WriteLine(ReferenceEquals(singleton(), singleton()));
class Card { }
= False
= True
> Первый рецепт каждый раз создаёт объект, второй отдаёт один и тот же.
```

```work
Не просить контейнер
Контейнер вызывают один раз, на старте. Если класс внутри говорит `provider.GetService`, его зависимости спрятаны, и о нехватке узнают в работе. Ещё одна настройка на пользу: `ValidateOnBuild`, с ней забытая регистрация падает сразу.
```

## Что запомнить

- Класс просит части в конструкторе, а не создаёт сам.
- Собирают программу в одном месте.
- Долгоживущий объект не должен держать короткоживущий.
