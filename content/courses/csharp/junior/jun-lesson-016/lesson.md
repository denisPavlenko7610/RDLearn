# Абстрактные классы

Иногда базовый класс знает, что метод нужен, но не знает, как его выполнить. Тогда метод оставляют без тела и требуют написать его в наследнике.

## Архив Горизонта

Отчёты станции выглядят одинаково: заголовок, содержимое, подпись. Отличается только середина, но каждый раз кто-нибудь забывает подпись.

## Класс с пропуском

```csharp run
Report[] reports = { new EnergyReport(), new RepairReport() };

foreach (Report report in reports) report.Print();

abstract class Report
{
    public void Print()
    {
        Console.WriteLine("== Horizon ==");
        Console.WriteLine(Body());
    }

    protected abstract string Body();
}

class EnergyReport : Report
{
    protected override string Body() => "Energy: 80";
}

class RepairReport : Report
{
    protected override string Body() => "Repairs: 2";
}
```

```text output
== Horizon ==
Energy: 80
== Horizon ==
Repairs: 2
```

`Print` один на всех и сам вызывает `Body` наследника. `abstract` перед методом означает «тела нет, наследник обязан написать». `protected` открывает метод только наследникам.

## Видимость между сборками

Представь, что `Report` находится в сборке `Station.Contracts`, а сборка `Station.Web` ссылается на неё. Наследник и посторонний тип из `Station.Web` увидят разные члены:

| Где находится код                                | `protected` | `internal` | `protected internal` |
| ------------------------------------------------ | ----------- | ---------- | -------------------- |
| Другой, не наследующий тип в `Station.Contracts` | нет         | да         | да                   |
| Наследник `Report` в `Station.Web`               | да          | нет        | да                   |
| Посторонний тип в `Station.Web`                  | нет         | нет        | нет                  |

«Да» для `protected` означает доступ внутри кода наследника к унаследованному члену, например через `this`. `protected internal` объединяет два условия через «или»: член доступен в своей сборке **или** наследнику в другой сборке.

```csharp run broken
Report report = new Report();

abstract class Report
{
    protected abstract string Body();
}
```

Объект абстрактного класса создать нельзя: в нём есть пропуск. Нужен конкретный наследник.

## Абстрактный класс или интерфейс

|                          | Абстрактный класс         | Интерфейс                     |
| ------------------------ | ------------------------- | ----------------------------- |
| Поля и конструктор       | есть                      | нет                           |
| Сколько можно подключить | один                      | сколько угодно                |
| Когда нужен              | общий код у близких видов | общее умение у разных классов |

```quiz csj-q-031
Робот и дверь умеют отчитываться о состоянии, но больше у них нет ничего общего. Что выбрать?
- [ ] Общий абстрактный класс
- [x] Интерфейс `IStatus`
- [ ] Статический класс
> Общего кода нет, есть только общее умение. Для этого и нужен интерфейс.
```

```predict csj-q-032
Что выведет программа?
---
Shape shape = new Square(3);
Console.WriteLine(shape.Describe());

abstract class Shape
{
    public abstract int Area();
    public string Describe() => $"Area {Area()}";
}

class Square : Shape
{
    private int side;
    public Square(int side) { this.side = side; }
    public override int Area() => side * side;
}
= Area 9
> `Describe` написан в базовом классе, но `Area` вызывается у настоящего объекта.
```

```compare csharp
int reading = new Sensor().Read();
abstract class Device { public abstract int Read(); }
class Sensor : Device { public override int Read() => 12; }
=== python
from abc import ABC, abstractmethod
class Device(ABC):
    @abstractmethod
    def read(self): ...
class Sensor(Device):
    def read(self): return 12
reading = Sensor().read()
> Из абстрактного класса C# нельзя создать объект напрямую. Конкретный потомок реализует `Read`.
=== javascript
class Device { read() { throw new Error("Implement read"); } }
class Sensor extends Device { read() { return 12; } }
const reading = new Sensor().read();
> В JavaScript заглушка проверяется при вызове. C# проверяет наличие реализации при компиляции.
=== typescript
abstract class Device { abstract read(): number; }
class Sensor extends Device { read() { return 12; } }
const reading = new Sensor().read();
> Из абстрактного класса C# нельзя создать объект напрямую. Конкретный потомок реализует `Read`.
=== java
abstract class Device { abstract int read(); }
class Sensor extends Device { @Override int read() { return 12; } }
int reading = new Sensor().read();
> Из абстрактного класса C# нельзя создать объект напрямую. Конкретный потомок реализует `Read`.
=== cpp
struct Device { virtual int read() const = 0; };
struct Sensor : Device { int read() const override { return 12; } };
int reading = Sensor{}.read();
> Из абстрактного класса C# нельзя создать объект напрямую. Конкретный потомок реализует `Read`.
=== c
typedef struct { int (*read)(void); } Device;
int sensor_read(void) { return 12; }
Device sensor = {sensor_read};
int reading = sensor.read();
> C здесь вручную заполняет указатель на функцию. В C# конкретный класс обязан реализовать абстрактный метод.
=== php
abstract class Device { abstract public function read(): int; }
class Sensor extends Device { public function read(): int { return 12; } }
$reading = (new Sensor())->read();
> Из абстрактного класса C# нельзя создать объект напрямую. Конкретный потомок реализует `Read`.
=== go
type Device interface { Read() int }
type Sensor struct{}
func (Sensor) Read() int { return 12 }
var device Device = Sensor{}
reading := device.Read()
> В Go обязательный метод описывает интерфейс. Абстрактный класс C# также может хранить общие данные.
=== kotlin
abstract class Device { abstract fun read(): Int }
class Sensor : Device() { override fun read() = 12 }
val reading = Sensor().read()
> Из абстрактного класса C# нельзя создать объект напрямую. Конкретный потомок реализует `Read`.
=== swift
protocol Device { func read() -> Int }
struct Sensor: Device { func read() -> Int { 12 } }
let reading = Sensor().read()
> В Swift требование метода можно выразить протоколом. В C# абстрактный класс также может хранить данные экземпляра.
=== rust
trait Device { fn read(&self) -> i32; }
struct Sensor;
impl Device for Sensor { fn read(&self) -> i32 { 12 } }
let reading = Sensor.read();
> В Rust требование выражено трейтом. В C# обязательный метод можно объявить и у базового класса.
```

```work
Каркас даёт библиотека, шаги пишешь ты
Абстрактный класс часто встречается с другой стороны: его написал кто-то другой, а тебе нужно заполнить пропуски. Так устроены фоновые службы в ASP.NET Core: наследуешь `BackgroundService`, пишешь `ExecuteAsync`, а запуском и остановкой занимается каркас.
--- csharp
class Cleaner : BackgroundService
{
    protected override Task ExecuteAsync(CancellationToken stop) => CleanAsync(stop);
}
```

## Что запомнить

- Абстрактный метод не имеет тела и обязателен для наследника.
- Объект абстрактного класса создать нельзя.
- Общий код — абстрактный класс, общее умение — интерфейс.
