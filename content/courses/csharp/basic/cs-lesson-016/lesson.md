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
Объект не должен рождаться сломанным
Если роботу без имени жить нельзя, имя просят в конструкторе. Тогда ни в одном месте программы не придётся проверять, а есть ли оно. В больших проектах через конструктор передают и помощников: базу, почту, журнал. По списку параметров сразу видно, что классу нужно для работы.

Если параметров стало восемь, класс, вероятно, делает слишком много.
```

## Что запомнить

- Конструктор вызывается через `new`, называется как класс и не возвращает значение.
- Параметры конструктора задают начальные данные объекта.
- Несколько конструкторов позволяют создавать объект разными способами.
