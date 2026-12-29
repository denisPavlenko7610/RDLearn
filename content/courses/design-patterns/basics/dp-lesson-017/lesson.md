# Decorator

Ты научишься добавлять поведение, оборачивая объект с тем же интерфейсом.

## Архив Горизонта

В сервис связи дописывали журнал, потом кеш, потом проверку, и он стал делать всё сразу.

## Обёртка с тем же договором

```csharp run
using System.Collections.Generic;

var log = new List<string>();
IWeather weather = new Logging(new Cached(new Station()), log);
Console.WriteLine(weather.Read("dock"));
Console.WriteLine(weather.Read("dock"));
Console.WriteLine(string.Join(",", log));

interface IWeather
{
    string Read(string place);
}

class Station : IWeather
{
    private int calls;
    public string Read(string place) => $"{place}: запрос {++calls}";
}

class Cached(IWeather inner) : IWeather
{
    private readonly Dictionary<string, string> cache = new();

    public string Read(string place)
    {
        if (!cache.TryGetValue(place, out var value))
            cache[place] = value = inner.Read(place);
        return value;
    }
}

class Logging(IWeather inner, List<string> log) : IWeather
{
    public string Read(string place)
    {
        log.Add(place);
        return inner.Read(place);
    }
}
```

```text output
dock: запрос 1
dock: запрос 1
dock,dock
```

Обёртки имеют тот же интерфейс, поэтому складываются в любом порядке. Порядок при этом влияет на поведение.

```quiz dp-q-171
Что общего у декоратора и оборачиваемого объекта?
- [x] Интерфейс
- [ ] Базовый класс с состоянием
- [ ] Имя
> Клиент не видит разницы.
```

```text
Logging → Cached → Station
```

## Компромисс

Длинные цепочки трудно отлаживать: стек показывает много похожих методов. Если нужно одно поведение, иногда проще дописать его в класс или использовать middleware фреймворка.

```quiz dp-q-172
Что изменится, если поменять местами Logging и Cached?
- [x] Журнал будет писать только обращения мимо кеша
- [ ] Ничего не изменится
- [ ] Кеш перестанет компилироваться
> Внутренняя обёртка вызывается не всегда.
```

## Что запомнить

- Тот же интерфейс, новое поведение.
- Порядок обёрток важен.
- Одно дело — одна обёртка.
