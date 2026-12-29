# God Object: класс, который делает всё

Класс `StationManager` знает о станции всё. Любая правка начинается с него и им же ломается.

## Архив Горизонта

Поменяли формат отчёта, и перестали выдавать кислород. Оба дела пользовались одним полем `lastValue`.

## Как его узнать

```csharp run
using System.Collections.Generic;
using System.Linq;

var manager = new StationManager();
manager.AddCrew("Ори");
manager.Refuel(60);
Console.WriteLine(manager.Report());

class StationManager
{
    private readonly List<string> crew = new();
    private int fuel;
    private int lastValue;

    public void AddCrew(string name) { crew.Add(name); lastValue = crew.Count; }
    public void Refuel(int litres) { fuel = Math.Min(100, fuel + litres); lastValue = fuel; }
    public string Report() => $"экипаж {crew.Count}, топливо {fuel}, последнее {lastValue}";
}
```

```text output
экипаж 1, топливо 60, последнее 60
```

God Object — класс, который собрал несвязанные обязанности. Признаки: имя `Manager`, `Helper` или `Utils`, десятки полей, методы делятся на группы, которые не пользуются полями друг друга, и почти каждая задача заставляет его менять.

```pairs
Поля и методы делятся на группы. Куда вынести каждую?
crew, AddCrew = экипаж
fuel, Refuel = бак
Report = отчёт, читает оба
lastValue = удалить: общая переменная для несвязанных дел
> Группы, которые не трогают поля друг друга, — готовые классы. Их границы уже видны.
```

## Разделение по шагам

Переписать всё сразу опасно: неделю программа не работает, а потом неясно, что именно сломалось. Режут по одному куску.

```order
Расставь безопасный порядок работы.
1. записать проверками, как класс ведёт себя сейчас
2. перенести одну группу полей и методов в новый класс
3. старый класс вызывает новый, а его методы остаются
4. прогнать проверки
5. перевести вызывающий код на новый класс и удалить старый метод
> После каждого шага программа работает. Можно остановиться в любой день и продолжить через месяц.
```

```csharp run
using System.Linq;

var manager = new StationManager();
manager.Refuel(60);
manager.Refuel(60);
Console.WriteLine(manager.Fuel);

class Tank
{
    public int Level { get; private set; }
    public void Fill(int litres) => Level = Math.Min(100, Level + litres);
}

class StationManager
{
    private readonly Tank tank = new();
    public int Fuel => tank.Level;
    public void Refuel(int litres) => tank.Fill(litres);
}
```

```text output
100
```

Это третий шаг: `StationManager` ещё есть, но работу делает `Tank`. Вызывающий код ничего не заметил.

```quiz dp-q-393
Класс разделили на `StationManagerPart1` и `StationManagerPart2`, и каждый хранит ссылку на другой. Стало лучше?
- [x] Нет: файлов два, а зависимость осталась одна общая
- [ ] Да: классы стали короче
- [ ] Да: теперь у каждого одна обязанность
> Проверка разделения: можно ли понять, использовать и проверить часть без остальных?
```

```quiz dp-q-394
Фасад тоже знает обо всех подсистемах. Чем он отличается от God Object?
- [x] Фасад только вызывает другие классы, а их данных и правил у него нет
- [ ] Фасад всегда меньше ста строк
- [ ] У фасада нет полей
> Когда в фасад начинают складывать правила, он и становится God Object.
```

Большой класс не всегда плох. Если все его методы работают с одними данными ради одного дела, дробить его незачем.

## Что запомнить

- Границы новых классов видны по группам полей и методов.
- Режут по одному куску, проверяя поведение после каждого.
- Размер — повод посмотреть, а не приговор.
