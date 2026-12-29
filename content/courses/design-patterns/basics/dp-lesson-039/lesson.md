# God Object: класс, который делает всё

Ты научишься разбирать перегруженный класс, не ломая поведение.

## Архив Горизонта

`StationManager` считал топливо, печатал отчёт, хранил экипаж и отправлял сигналы.

## Всё в одном

```csharp run
var manager = new Manager();
manager.AddFuel(30);
manager.AddFuel(20);
Console.WriteLine(manager.Report());

class Manager
{
    private int fuel;
    private int added;

    public void AddFuel(int amount)
    {
        fuel += amount;
        added++;
    }

    public string Report() => $"топливо {fuel}, заправок {added}";
}
```

```text output
топливо 50, заправок 2
```

## Сначала зафиксировать поведение

До разделения записывают, что класс выводит сейчас. Это **характеризационный тест**: он описывает поведение как есть, даже если оно странное.

## Потом разделить

```csharp run
var tank = new Tank();
var report = new TankReport();
tank.Add(30);
tank.Add(20);
Console.WriteLine(report.Show(tank));

class Tank
{
    public int Fuel { get; private set; }
    public int Refills { get; private set; }

    public void Add(int amount)
    {
        Fuel += amount;
        Refills++;
    }
}

class TankReport
{
    public string Show(Tank tank) => $"топливо {tank.Fuel}, заправок {tank.Refills}";
}
```

```text output
топливо 50, заправок 2
```

Вывод совпал: значит, перестройка ничего не сломала.

```quiz dp-q-391
Что делают до разделения большого класса?
- [x] Фиксируют текущее поведение тестами
- [ ] Переписывают всё с нуля
- [ ] Удаляют неиспользуемые методы наугад
> Иначе нечем сравнить результат.
```

```text
Manager → Tank (состояние) + TankReport (вывод)
```

## Компромисс

Разделяют по ответственности, а не по числу строк. Много мелких классов без смысла ничем не лучше одного.

```quiz dp-q-392
По какому признаку делят класс?
- [x] По причинам изменения
- [ ] По длине файла
- [ ] По алфавиту методов
> Разные причины — разные классы.
```

## Что запомнить

- Сначала тесты текущего поведения.
- Делят по ответственности.
- Маленькими шагами.
