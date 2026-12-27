# Конструкторы

Задай имя робота в момент создания, чтобы безымянная машина не отправилась в патруль.

Конструкторы задают объекту начальные значения, например имя игрока и стартовое здоровье.

## Архив Горизонта

В патруль ушёл робот без имени. Вернуть его по рации нельзя: непонятно, кого звать.

## Объект может появиться пустым

Пока имя можно оставить пустым и заполнить позже:

```csharp run
Robot robot = new Robot();

Console.WriteLine($"[{robot.Name}] went on patrol");

class Robot
{
    public string Name { get; set; } = "";
}
```

```text output
[] went on patrol
```

Такой объект уже существует, хотя нужных данных у него ещё нет.

## Попроси данные сразу

Конструктор запускается при создании объекта. Он называется как класс и не указывает тип результата:

```csharp run
Robot robot = new Robot("A7", 40);
Robot reserve = new Robot("B2");

Console.WriteLine($"{robot.Name}: {robot.Energy}");
Console.WriteLine($"{reserve.Name}: {reserve.Energy}");

class Robot
{
    public string Name { get; }
    public int Energy { get; }

    public Robot(string name, int energy)
    {
        Name = name;
        Energy = energy;
    }

    public Robot(string name)
    {
        Name = name;
        Energy = 100;
    }
}
```

```text output
A7: 40
B2: 100
```

Аргументы попадают в параметры конструктора и сохраняются в свойствах. Здесь есть два конструктора: один принимает имя и заряд, другой — только имя и задаёт заряд 100.

```quiz cs-q-116
Конструктор выводит `created`. Выполнили `Robot a = new Robot(); Robot b = new Robot(); Robot c = a;`. Сколько раз появится `created`?
- [ ] `1`
- [x] `2`
- [ ] `3`
> Конструктор запускается при каждом `new`; `c` — второе имя уже созданного робота.
```

## Когда конструктора без имени больше нет

Если у класса есть только конструктор с параметром, прежний пустой `new Robot()` уже не подойдёт:

```csharp run broken
Robot robot = new Robot();

Console.WriteLine(robot.Name);

class Robot
{
    public string Name { get; }

    public Robot(string name)
    {
        Name = name;
    }
}
```

## Что запомнить

- Конструктор вызывается через `new`, называется как класс и не возвращает значение.
- Параметры конструктора задают начальные данные объекта.
- Несколько конструкторов позволяют создавать объект разными способами.
