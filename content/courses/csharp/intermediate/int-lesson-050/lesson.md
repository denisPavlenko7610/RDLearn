# Итоговый проект: центр сети станций

Соберём центр, который опрашивает станции, отсеивает неверные данные и объясняет, что с сетью. Каждая часть уже знакома.

## Архив Горизонта

Все станции впервые на одной карте. Кай не включает её, пока не увидит, что один молчащий район не гасит остальные.

## Из чего состоит центр

```csharp run
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

IStation[] stations = { new FakeStation("North", 40), new FakeStation("South", 90) };
var center = new Center(stations);

foreach (Reading reading in await center.PollAsync())
    Console.WriteLine($"{reading.Station}: {reading.Charge}");

record Reading(string Station, int Charge);

interface IStation
{
    string Name { get; }
    Task<int> ReadAsync();
}

class FakeStation : IStation
{
    private readonly int charge;
    public string Name { get; }
    public FakeStation(string name, int charge)
    {
        Name = name;
        this.charge = charge;
    }
    public Task<int> ReadAsync() => Task.FromResult(charge);
}

class Center
{
    private readonly IReadOnlyList<IStation> stations;
    public Center(IReadOnlyList<IStation> stations) => this.stations = stations;

    public Task<Reading[]> PollAsync() => Task.WhenAll(stations.Select(ReadAsync));

    private static async Task<Reading> ReadAsync(IStation station) =>
        new Reading(station.Name, await station.ReadAsync());
}
```

```text output
North: 40
South: 90
```

- `IStation` — договор. За ним может быть сеть, а в проверке — двойник.
- `Center` ничего не создаёт и ничего не печатает: только опрашивает.
- `Reading` — неизменяемые данные, которые передают дальше.

```quiz csi-q-099
Одна станция бросила исключение, и `Task.WhenAll` в `PollAsync` закончился ошибкой. Где правильнее обработать сбой, чтобы остальные ответы не пропали?
- [ ] Вокруг `await center.PollAsync()`
- [x] Внутри чтения одной станции
- [ ] В классе `Reading`
> Снаружи известно только, что опрос не удался. Внутри видно, какая станция молчит.
```

## Порядок работы

```order
Расположи шаги проекта.
1. Описать данные и договор станции
2. Опросить станции и пережить сбой одной
3. Отделить верные показания от неверных
4. Построить сводку из проверенных данных
> Каждый следующий шаг получает готовый результат предыдущего и не заглядывает внутрь.
```

```predict csi-q-100
Что выведет программа?
---
using System.Linq;
var readings = new[] { new Reading("North", 40), new Reading("South", -5), new Reading("Harbor", 80) };
var valid = readings.Where(r => r is { Charge: >= 0 and <= 100 }).ToList();
Console.WriteLine($"{valid.Count}/{readings.Length}");
Console.WriteLine(valid.Max(r => r.Charge));
record Reading(string Station, int Charge);
= 2/3
= 80
> Отрицательный заряд не прошёл образец, а сводка считается по проверенным данным.
```

```work
Проект показывают, а не описывают
Такой проект уже можно положить в портфолио. Смотрят на простое: запускается ли по одной команде из `README`, есть ли тесты, понятны ли коммиты. И готовься рассказать про одно решение: что выбирал и от чего отказался.
```

## Что запомнить

- Договор отделяет правила от сети и делает код проверяемым.
- Сбой одной части не должен гасить остальные.
- Большая программа — это маленькие части с понятными границами.
