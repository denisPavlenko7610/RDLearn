# Конструкторы

Задай имя робота в момент создания, чтобы безымянная машина не отправилась в патруль.

Конструкторы задают объекту начальные значения, например имя игрока и стартовое здоровье.

## Архив Горизонта

В патруль вдоль пути ушёл дрон без имени. Вернуть его по рации нельзя: непонятно, кого звать.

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

## Чем плох пустой объект

Объект без имени уже ходит по программе. Кто-то выведет его в отчёт, кто-то запишет в словарь по пустому ключу. Ошибка всплывёт далеко от места, где она случилась.

```csharp run
using System.Collections.Generic;

Robot a = new Robot();
Robot b = new Robot();
Dictionary<string, Robot> patrol = new();
patrol[a.Name] = a;
patrol[b.Name] = b;
Console.WriteLine($"sent 2, on the list: {patrol.Count}");

class Robot
{
    public string Name { get; set; } = "";
}
```

```text output
sent 2, on the list: 1
```

Отправили двоих, а в списке один: оба без имени, и второй затёр первого.

```quiz cs-q-446
Когда лучше всего узнать, что у робота нет имени?
- [ ] В конце дня
- [ ] Когда он потеряется
- [x] В момент создания
> Чем раньше ошибка заметна, тем проще понять, откуда она.
```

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

## Что происходит при new

`new Robot("A7", 40)` делает три дела подряд: выделяет место, ставит начальные значения полей и запускает **конструктор**.

```walk
Robot robot = new Robot("A7", 40);
class Robot
{
    public string Name { get; }
    public int Energy { get; } = 100;
    public Robot(string name, int energy)
    {
        Name = name;
        Energy = energy;
    }
}
---
Аргументы уходят в конструктор
> 1
Сначала начальные значения: `Energy` = 100
> 5
Потом тело конструктора: `Name` = A7, `Energy` = 40
> 6-10
Готовый объект попадает в переменную
> 1
```

```predict cs-q-447
Что выведет программа?
---
Robot r = new Robot();
Console.WriteLine("ready");

class Robot
{
    public Robot()
    {
        Console.WriteLine("building");
    }
}
= building
= ready
> Конструктор выполняется во время `new`, раньше следующей строки.
```

```pairs
Соедини особенность конструктора с методом.
имя = как у класса
тип ответа = не пишут вовсе
вызов = через new
сколько раз = один на каждый объект
> Даже `void` перед конструктором не пишут. С ним это стал бы обычный метод.
```

```bug
Конструктор не вызывается, и имя пустое. Где ошибка?
---
class Robot
{
    public string Name = "";
    public void Robot(string name) <-
    {
        Name = name;
    }
}
> `void` здесь лишнее. C# скажет об этом сам: у метода не может быть имени класса.
```

```order
Собери класс с конструктором.
1. class Door
2. {
3. public string Code { get; }
4. public Door(string code)
5. {
6. Code = code;
7. }
8. }
> Свойство без `set`, потом конструктор, который его заполняет.
```

```fill cs-q-448
Что написать внутри конструктора?
---
Lamp lamp = new Lamp(60);
Console.WriteLine(lamp.Power);

class Lamp
{
    public int Power { get; }

    public Lamp(int power)
    {
        [[Power = power|power = Power|int Power = power]];
    }
}
> Слева свойство объекта, справа пришедшее значение. Наоборот данные никуда не попадут.
```

## Свойства, которые не меняются

`{ get; }` без `set` разрешает запись **только** в конструкторе. Дальше значение закрыто для всех, даже для самого класса.

```csharp run broken
Robot robot = new Robot("A7");
robot.Rename("B2");

class Robot
{
    public string Name { get; }

    public Robot(string name) => Name = name;
    public void Rename(string name) => Name = name;
}
```

```quiz cs-q-449
Чем `{ get; }` отличается от `{ get; private set; }`?
- [ ] Ничем
- [ ] Первое видно только внутри класса
- [x] Первое меняется только в конструкторе, второе — в любом методе класса
> Имя робота не меняется никогда — `{ get; }`. Заряд меняет сам робот — `private set`.
```

Для полей то же самое делает слово **readonly**.

```csharp run
Station station = new Station("Horizon");
Console.WriteLine(station.Describe());

class Station
{
    private readonly string name;
    private readonly int opened = 2031;

    public Station(string name) => this.name = name;
    public string Describe() => $"{name}, since {opened}";
}
```

```text output
Horizon, since 2031
```

```predict cs-q-450
Что выведет программа?
---
Ticket a = new Ticket(5);
Ticket b = new Ticket(8);
Console.WriteLine(a.Price + b.Price);

class Ticket
{
    public int Price { get; }
    public Ticket(int price) => Price = price * 2;
}
= 26
> Конструктор удвоил оба числа: 10 и 16.
```

## Проверка на входе

Конструктор — лучшее место для правил. Не пустил плохие данные — и дальше объекту можно верить.

```csharp run crash
Robot robot = new Robot("  ", 40);
Console.WriteLine("on patrol");

class Robot
{
    public string Name { get; }
    public int Energy { get; }

    public Robot(string name, int energy)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Robot needs a name", nameof(name));

        Name = name.Trim();
        Energy = Math.Clamp(energy, 0, 100);
    }
}
```

Объект не создался, строка `on patrol` не выполнилась. Робот без имени в патруль уже не уйдёт.

```quiz cs-q-451
Какие проверки уместны в конструкторе?
- [ ] Никакие
- [x] Те, без которых объект не имеет смысла
- [ ] Все, какие придумаются
> Робот без имени не робот. А вот низкий заряд — обычное дело, его проверяют перед работой.
```

```quiz cs-q-452
Почему конструктор не должен ходить в сеть или читать большие файлы?
- [ ] Сеть в C# запрещена
- [ ] Можно, если быстро
- [x] От `new` ждут мгновенного создания, а тут он может зависнуть или упасть
> Долгую работу выносят в отдельный метод с говорящим именем: `Load`, `Connect`.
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

```compare csharp
class Sensor
{
    public string Name { get; }
    public Sensor(string name) { Name = name; }
}
=== python
class Sensor:
    def __init__(self, name):
        self.name = name
> В C# конструктор носит имя класса и получает уже созданный объект через `this`.
=== javascript
class Sensor { constructor(name) { this.name = name; } }
> В C# вместо слова `constructor` используется имя класса, а параметр имеет тип.
=== typescript
class Sensor { constructor(public readonly name: string) {} }
> В C# в этом примере отдельно объявлены свойство и присваивание ему в конструкторе.
=== java
class Sensor {
    final String name;
    Sensor(String name) { this.name = name; }
}
> И в Java, и в C# имя конструктора совпадает с именем класса. Здесь C# хранит имя в свойстве.
=== cpp
class Sensor {
public:
    const std::string name;
    Sensor(std::string name) : name(name) {}
};
> В C# здесь присваивание свойству находится в теле конструктора.
=== c
struct Sensor { const char *name; };
struct Sensor make_sensor(const char *name) {
    return (struct Sensor){name};
}
> C вызывает обычную функцию. В C# конструктор вызывается при `new Sensor(...)`.
=== php
class Sensor {
    public function __construct(public readonly string $name) {}
}
> В C# вместо `__construct` используется имя класса.
=== go
type Sensor struct { Name string }
func NewSensor(name string) Sensor { return Sensor{Name: name} }
> В Go это обычная функция. В C# вызов конструктора связан с `new Sensor(...)`.
=== kotlin
class Sensor(val name: String)
> В C# здесь свойство и конструктор объявлены раздельно.
=== swift
class Sensor {
    let name: String
    init(_ name: String) { self.name = name }
}
> В C# вместо `init` используется имя класса, а свойству присваивается значение в теле конструктора.
=== rust
struct Sensor { name: String }
impl Sensor {
    fn new(name: String) -> Self { Self { name } }
}
> В Rust `new` здесь имя функции. В C# `new` вызывает конструктор.
```

```work
Обязательный параметр всё ещё может быть пустым
Конструктор пропуска требует имя. Вызов без аргумента компилятор отклонит, но строка из пробелов подходит по типу. Поэтому конструктор проверяет и содержимое. Метод `string.IsNullOrWhiteSpace` возвращает `true`, если строка отсутствует, пуста или содержит только пробельные знаки. Если проверка не пройдена, создание пропуска прерывают с ошибкой.
+ остальные методы могут рассчитывать на заполненное имя, если его нельзя изменить
- форме ввода всё равно нужно объяснить человеку, как исправить имя
```

## Один конструктор зовёт другой

Когда конструкторов два, строки начинают повторяться. Слово `: this(...)` передаёт работу другому конструктору.

```csharp run
Robot a = new Robot("A7");
Robot b = new Robot("B2", 40);
Console.WriteLine($"{a.Name} {a.Energy}");
Console.WriteLine($"{b.Name} {b.Energy}");

class Robot
{
    public string Name { get; }
    public int Energy { get; }

    public Robot(string name, int energy)
    {
        Name = name.ToUpper();
        Energy = energy;
    }

    public Robot(string name) : this(name, 100) { }
}
```

```text output
A7 100
B2 40
```

Правило про большие буквы написано один раз, и оба пути через него проходят.

```predict cs-q-453
Что выведет программа?
---
Box box = new Box();
Console.WriteLine(box.Size);

class Box
{
    public int Size { get; }
    public Box(int size) => Size = size;
    public Box() : this(3) => Size++;
}
= 4
> Сначала сработал первый конструктор: 3. Потом тело второго: стало 4.
```

Часто второй конструктор вообще не нужен: хватает значения по умолчанию.

```csharp run
Robot a = new Robot("A7");
Robot b = new Robot("B2", energy: 40);
Console.WriteLine(a.Energy + b.Energy);

class Robot
{
    public string Name { get; }
    public int Energy { get; }

    public Robot(string name, int energy = 100)
    {
        Name = name;
        Energy = energy;
    }
}
```

```text output
140
```

```quiz cs-q-454
Класс получил свой конструктор с параметром. Что стало с `new Robot()`?
- [x] Больше не работает: пустой конструктор C# давал, пока своего не было
- [ ] Работает как раньше
- [ ] Создаёт робота с именем `null`
> Нужен и пустой вариант — напиши его сам.
```

## Короче: параметры у класса

С C# 12 параметры можно написать прямо после имени класса. Это **первичный конструктор**.

```csharp run
Robot robot = new Robot("A7", 40);
Console.WriteLine($"{robot.Name}: {robot.Energy}");
robot.Work();
Console.WriteLine(robot.Energy);

class Robot(string name, int energy)
{
    public string Name { get; } = name;
    public int Energy { get; private set; } = energy;

    public void Work() => Energy -= 10;
}
```

```text output
A7: 40
30
```

Отдельного тела нет, значения сразу попадают в свойства. Удобно, когда проверять нечего.

```pairs
Соедини способ заполнить объект с ситуацией.
конструктор с проверкой = без верных данных нельзя
первичный конструктор = данные нужны, проверять нечего
инициализатор { } = необязательные настройки
значение по умолчанию = почти всегда одно и то же
> Способы сочетаются: `new Robot("A7") { Zone = "east" }`.
```

```predict cs-q-455
Что выведет программа?
---
Robot r = new Robot("A7") { Zone = "west" };
Console.WriteLine($"{r.Name} {r.Zone}");

class Robot(string name)
{
    public string Name { get; } = name;
    public string Zone { get; set; } = "east";
}
= A7 west
> Сначала конструктор, потом фигурные скобки. Поэтому `west` заменил начальное `east`.
```

```quiz cs-q-456
В каком порядке заполняется `new Robot("A7") { Zone = "west" }`?
- [ ] Фигурные скобки, конструктор
- [ ] Конструктор, начальные значения
- [x] Начальные значения, конструктор, фигурные скобки
> Последнее слово за инициализатором.
```

## Объект получает помощников

Через конструктор передают не только числа, но и другие объекты, без которых работать нельзя.

```csharp run
Battery battery = new Battery(60);
Robot robot = new Robot("A7", battery);
robot.Work(2);
Console.WriteLine($"{robot.Name}: {battery.Charge}");

class Battery(int charge)
{
    public int Charge { get; private set; } = charge;
    public void Drain(int amount) => Charge = Math.Max(0, Charge - amount);
}

class Robot(string name, Battery battery)
{
    public string Name { get; } = name;
    public void Work(int hours) => battery.Drain(hours * 15);
}
```

```text output
A7: 30
```

Робот не создаёт батарею сам, он **получает** её. Поменять батарею на другую можно, не трогая класс робота.

```quiz cs-q-457
Почему заряд изменился и у переменной `battery` снаружи?
- [x] Робот получил адрес той же самой батареи
- [ ] Робот вернул её обратно
- [ ] Он изменил все батареи
> Батарея одна, просто знают о ней двое.
```

## Регистрация патруля

Теперь в патруль уходят только настоящие роботы: с именем, номером и зарядом.

```csharp run
using System.Collections.Generic;

List<Robot> patrol = new();
string[] requests = { "Pip 80", "Moss", "  90", "Juno 300" };

foreach (string request in requests)
{
    string[] parts = request.Split(" ");
    int energy = 100;
    if (parts[0] == "" || (parts.Length > 1 && !int.TryParse(parts[^1], out energy)))
    {
        Console.WriteLine($"rejected: '{request}'");
        continue;
    }
    patrol.Add(new Robot(parts[0], energy));
}

foreach (Robot robot in patrol)
{
    Console.WriteLine($"#{robot.Number} {robot.Name} {robot.Energy}%");
}

class Robot
{
    private static int next = 1;

    public int Number { get; }
    public string Name { get; }
    public int Energy { get; }

    public Robot(string name, int energy)
    {
        Number = next++;
        Name = name;
        Energy = Math.Clamp(energy, 0, 100);
    }
}
```

```text output
rejected: '  90'
#1 Pip 80%
#2 Moss 100%
#3 Juno 100%
```

Номер робот получает сам: статический счётчик один на весь класс, и каждый новый забирает следующий.

```quiz cs-q-458
Почему `next` статический, а `Number` — нет?
- [ ] Статические поля быстрее
- [ ] Наоборот было бы то же самое
- [x] Счётчик общий для всех, а номер у каждого свой
> Сделай `next` обычным, и у всех роботов будет номер 1.
```

## Что запомнить

- Конструктор запускается при `new`, называется как класс и не указывает тип ответа.
- Он требует данные, без которых объект не имеет смысла, и проверяет их.
- `{ get; }` заполняется только в конструкторе и дальше не меняется.
- `: this(...)` передаёт работу другому конструктору.
- Короткая форма: `class Robot(string name)`.
- Порядок такой: начальные значения, конструктор, фигурные скобки.
