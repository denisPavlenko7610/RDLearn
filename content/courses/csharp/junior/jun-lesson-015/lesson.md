# Наследование: virtual и override

Курьер и ремонтник — роботы: у обоих есть имя и заряд, но работают они по-разному. Общее описывают в одном классе, различия — в наследниках.

## Архив Горизонта

Рен скопировал класс робота четыре раза и немного поменял каждый. Потом нашёл ошибку в зарядке. Исправлять придётся во всех четырёх.

## Общее — в базовом классе

```csharp run
Courier courier = new Courier("A7");
courier.Charge();
courier.Deliver();

class Robot
{
    public string Name { get; }
    public Robot(string name) { Name = name; }
    public void Charge() => Console.WriteLine($"{Name}: charging");
}

class Courier : Robot
{
    public Courier(string name) : base(name) { }
    public void Deliver() => Console.WriteLine($"{Name}: delivering");
}
```

```text output
A7: charging
A7: delivering
```

`Courier : Robot` означает «курьер — это робот». Он получает `Name` и `Charge` от базового класса. `base(name)` передаёт имя в конструктор `Robot`.

## Своя версия метода

`virtual` разрешает наследникам менять метод, `override` меняет его.

```csharp run
Robot[] robots = { new Robot(), new Mechanic(), new Guard() };

foreach (Robot robot in robots)
{
    Console.WriteLine(robot.Work());
}

class Robot
{
    public virtual string Work() => "waiting";
}

class Mechanic : Robot
{
    public override string Work() => "repairing";
}

class Guard : Robot
{
    public override string Work() => "patrolling, then " + base.Work();
}
```

```text output
waiting
repairing
patrolling, then waiting
```

Переменная имеет тип `Robot`, но работает метод настоящего объекта. Это полиморфизм. `base.Work()` вызывает версию базового класса.

```quiz csj-q-029
Метод в базовом классе не помечен `virtual`. Что даст `override` в наследнике?
- [ ] Метод заменится
- [x] Код не соберётся
- [ ] Вызовутся оба метода
> Базовый класс сам решает, что разрешено менять.
```

```predict csj-q-030
Что выведет программа?
---
Lamp lamp = new StreetLamp();
Console.WriteLine(lamp.Power());

class Lamp
{
    public virtual int Power() => 10;
}

class StreetLamp : Lamp
{
    public override int Power() => base.Power() * 5;
}
= 50
> Объект — `StreetLamp`, поэтому работает его метод, а он берёт 10 у базового.
```

## `new` скрывает метод

Модификатор `new` в объявлении метода скрывает одноимённый метод предка, но не переопределяет его. Сравни оба варианта на ссылках к одному объекту:

```predict csj-q-045
Что выведет программа?
---
MaintenanceDrone drone = new MaintenanceDrone();
Drone baseView = drone;
MaintenanceDrone specificView = drone;

Console.WriteLine(baseView.ChargeReport());
Console.WriteLine(specificView.ChargeReport());
Console.WriteLine(baseView.RouteReport());
Console.WriteLine(specificView.RouteReport());

class Drone
{
    public virtual string ChargeReport() => "base charge";
    public virtual string RouteReport() => "base route";
}

class MaintenanceDrone : Drone
{
    public override string ChargeReport() => "maintenance charge";
    public new string RouteReport() => "maintenance route";
}
= maintenance charge
= maintenance charge
= base route
= maintenance route
> Обе переменные ссылаются на один объект. `override` выбирает метод по типу объекта, а `new` — по статическому типу, то есть типу переменной, указанному при объявлении.
```

## Когда наследование не нужно

Наследник должен быть разновидностью базового класса. Робот _имеет_ батарею, но не _является_ батареей: в этом случае батарею хранят в поле.

```compare csharp
Device device = new Sensor();
string label = device.Label();
class Device { public virtual string Label() => "device"; }
class Sensor : Device { public override string Label() => "sensor"; }
=== python
class Device:
    def label(self): return "device"
class Sensor(Device):
    def label(self): return "sensor"
device: Device = Sensor()
label = device.label()
> В C# базовый метод помечается `virtual`, а версия потомка — `override`. Вызов выбирает версию объекта.
=== javascript
class Device { label() { return "device"; } }
class Sensor extends Device { label() { return "sensor"; } }
const label = new Sensor().label();
> В C# базовый метод помечается `virtual`, а версия потомка — `override`. Вызов выбирает версию объекта.
=== typescript
class Device { label(): string { return "device"; } }
class Sensor extends Device { override label(): string { return "sensor"; } }
const device: Device = new Sensor();
const label = device.label();
> В C# базовый метод помечается `virtual`, а версия потомка — `override`. Вызов выбирает версию объекта.
=== java
class Device { String label() { return "device"; } }
class Sensor extends Device { @Override String label() { return "sensor"; } }
Device device = new Sensor();
String label = device.label();
> В C# базовый метод помечается `virtual`, а версия потомка — `override`. Вызов выбирает версию объекта.
=== cpp
struct Device { virtual const char *label() const { return "device"; } };
struct Sensor : Device { const char *label() const override { return "sensor"; } };
Sensor sensor;
Device& device = sensor;
const char *label = device.label();
> В C# базовый метод помечается `virtual`, а версия потомка — `override`. Вызов выбирает версию объекта.
=== c
typedef struct { const char *(*label)(void); } Device;
const char *sensor_label(void) { return "sensor"; }
Device device = {sensor_label};
const char *label = device.label();
> В C выбор реализации задан указателем на функцию. C# делает его автоматически при вызове виртуального метода.
=== php
class Device { public function label(): string { return "device"; } }
class Sensor extends Device { public function label(): string { return "sensor"; } }
$device = new Sensor();
$label = $device->label();
> В C# базовый метод помечается `virtual`, а версия потомка — `override`. Вызов выбирает версию объекта.
=== go
type Device interface { Label() string }
type Sensor struct{}
func (Sensor) Label() string { return "sensor" }
var device Device = Sensor{}
label := device.Label()
> Go получает динамический вызов через интерфейс. C# в этом примере переопределяет метод базового класса.
=== kotlin
open class Device { open fun label() = "device" }
class Sensor : Device() { override fun label() = "sensor" }
val device: Device = Sensor()
val label = device.label()
> В C# базовый метод помечается `virtual`, а версия потомка — `override`. Вызов выбирает версию объекта.
=== swift
class Device { func label() -> String { "device" } }
class Sensor: Device { override func label() -> String { "sensor" } }
let device: Device = Sensor()
let label = device.label()
> В C# базовый метод помечается `virtual`, а версия потомка — `override`. Вызов выбирает версию объекта.
=== rust
trait Device { fn label(&self) -> &'static str { "device" } }
struct Sensor;
impl Device for Sensor { fn label(&self) -> &'static str { "sensor" } }
let device: &dyn Device = &Sensor;
let label = device.label();
> Rust использует объект трейта. C# может вызвать переопределение через ссылку на базовый класс.
```

```work
Дерево наследников держат низким
Базовый класс меняют, а ломаются все двадцать потомков. Поэтому глубже двух-трёх уровней стараются не ходить, а поведение собирают из частей: робот не *является* летающим, у него *есть* двигатель. Свои классы, от которых наследовать не собирались, закрывают словом `sealed`.
+ общий код в одном месте
- потомок зависит от внутренностей предка, и изменить их уже трудно
```

## Что запомнить

- `class Courier : Robot` получает всё открытое из `Robot`.
- `virtual` разрешает замену, `override` заменяет, `base` обращается к исходной версии.
- Наследование — для «является», поле — для «имеет».
