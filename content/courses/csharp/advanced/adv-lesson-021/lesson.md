# Join: цена и поиск по ключу

Показания лежат в одном списке, названия приборов в другом. Сведём их, не просматривая второй список заново для каждого показания.

## Архив Горизонта

Сведение показаний с приборами шло минуту: для каждого показания программа заново просматривала весь список приборов.

## Вложенный цикл

```csharp run
var sensors = new[] { (Id: 1, Name: "давление"), (Id: 2, Name: "температура") };
var values = new[] { (Id: 2, Value: 21), (Id: 1, Value: 5), (Id: 2, Value: 22) };
int checks = 0;
foreach (var value in values)
{
    foreach (var sensor in sensors)
    {
        checks++;
        if (sensor.Id == value.Id)
        {
            Console.WriteLine($"{sensor.Name} {value.Value}");
            break;
        }
    }
}
Console.WriteLine(checks);
```

```text output
температура 21
давление 5
температура 22
5
```

Работа растёт как произведение размеров списков.

## Что делает Join

```csharp run
using System.Linq;

var sensors = new[] { (Id: 1, Name: "давление"), (Id: 2, Name: "температура") };
var values = new[] { (Id: 2, Value: 21), (Id: 1, Value: 5), (Id: 2, Value: 22) };
var rows = values.Join(sensors, v => v.Id, s => s.Id, (v, s) => $"{s.Name} {v.Value}");
foreach (var row in rows)
    Console.WriteLine(row);
```

```text output
температура 21
давление 5
температура 22
```

`Join` сначала строит таблицу поиска по ключам второй последовательности, а затем проходит первую по порядку. Пары без совпадения пропадают. Всё это отложено до перечисления.

```quiz csa-q-211
Что произойдёт с показанием от неизвестного прибора в Join?
- [x] Оно не попадёт в результат
- [ ] Выбросится исключение
- [ ] Подставится пустое имя
> `Join` — внутреннее соединение: нужна пара с обеих сторон.
```

## Когда нужен словарь

```csharp run
using System.Collections.Generic;

var names = new Dictionary<int, string> { [1] = "давление" };
foreach (int id in new[] { 1, 3 })
    Console.WriteLine(names.TryGetValue(id, out var name) ? name : "неизвестный");
```

```text output
давление
неизвестный
```

Если таблица нужна много раз или важно показать несовпавшие, построй словарь сам и решай, что делать с отсутствием.

```quiz csa-q-212
Когда свой словарь удобнее, чем Join?
- [x] Нужно обработать и отсутствующие ключи
- [ ] Данных всего два
- [ ] Ключи не повторяются никогда
> Join молча отбрасывает их.
```

В .NET 10 у LINQ появился `LeftJoin`: он оставляет элемент, даже если пары не нашлось, и передаёт вместо неё `null`.

```csharp run
using System.Linq;

var values = new[] { (Id: 1, Value: 5), (Id: 3, Value: 8) };
var sensors = new[] { new Sensor(1, "давление") };
var rows = values.LeftJoin(sensors, v => v.Id, s => s.Id, (v, s) => $"{s?.Name ?? "неизвестный"} {v.Value}");
foreach (string row in rows)
    Console.WriteLine(row);

record Sensor(int Id, string Name);
```

```text output
давление 5
неизвестный 8
```

```pairs csa-q-213
Соедини требование и способ.
только показания с известным прибором = Join
все показания, даже от неизвестных = LeftJoin
таблица нужна в десяти местах = словарь
> Для каждого прибора все его показания сразу даёт `GroupJoin`.
```

## Что запомнить

- `Join` строит поиск по ключу один раз.
- Без пары элемент пропадает.
- Вложенный цикл растёт квадратично.
