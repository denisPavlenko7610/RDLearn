# Интерфейсы

Подключи новый датчик без переписывания цикла: договорись, что каждый датчик умеет отвечать на `Read`.

Интерфейсы позволяют работать с разными устройствами через общий набор действий, например читать показания датчиков.

## Архив Горизонта

Восточная линия прислала пять новых датчиков, и все устроены по-разному. Из-за каждого Рену приходится переписывать пульт.

## Цепочка условий растёт

Для каждого нового вида датчика приходится добавлять ещё одну проверку:

```csharp run
string[] kinds = { "temperature", "pressure" };

foreach (string kind in kinds)
{
    if (kind == "temperature")
    {
        Console.WriteLine("21 C");
    }
    else if (kind == "pressure")
    {
        Console.WriteLine("75 kPa");
    }
}
```

```text output
21 C
75 kPa
```

## Общее обещание для датчиков

Интерфейс задаёт общий контракт. Здесь `ISensor` обещает, что у каждого датчика будет метод `Read`:

```csharp run
ISensor[] sensors = { new Thermometer(), new Barometer() };

foreach (ISensor sensor in sensors)
{
    Console.WriteLine(sensor.Read());
}

interface ISensor
{
    string Read();
}

class Thermometer : ISensor
{
    public string Read()
    {
        return "21 C";
    }
}

class Barometer : ISensor
{
    public string Read()
    {
        return "75 kPa";
    }
}
```

```text output
21 C
75 kPa
```

Массив `ISensor[]` хранит разные датчики. В цикле доступен только метод, который обещает интерфейс, а каждый объект отвечает своей реализацией.

```quiz cs-q-117
У `Thermometer` есть ещё метод `Calibrate`. Что можно вызвать через `ISensor sensor = new Thermometer();`?
- [ ] `Read` и `Calibrate`
- [x] Только `Read`
- [ ] Ни одного метода
> Переменная типа `ISensor` знает только то, что обещано интерфейсом.
```

## Договор и исполнители

**Интерфейс** говорит, **что** умеет объект, и молчит о том, **как**. Как розетка: ей всё равно, лампа в неё включена или чайник.

```diagram
ISensor <interface> | договор
    Read(): string

Thermometer <class> | исполнитель
    Read(): string
Barometer <class> | исполнитель
    Read(): string

---
Thermometer => ISensor: реализует
Barometer => ISensor: реализует
> Цикл знает только верхний бокс. Нижние можно добавлять сколько угодно.
```

```pairs
Соедини часть кода с её ролью.
interface ISensor = договор
string Read(); = обещание без тела
class Barometer : ISensor = кто обещает
public string Read() { ... } = как выполняет
> Двоеточие читается как «реализует».
```

Имена интерфейсов в C# начинают с большой `I`. Это не правило языка, а общая привычка: увидел `I` — перед тобой договор.

```csharp run broken
ISensor sensor = new ISensor();
Console.WriteLine(sensor.Read());

interface ISensor
{
    string Read();
}
```

Создать сам договор нельзя: в нём нет кода. Создают того, кто его выполняет.

```predict cs-q-459
Что выведет программа?
---
IAnimal[] pets = { new Cat(), new Dog(), new Cat() };
foreach (IAnimal pet in pets) Console.WriteLine(pet.Voice());

interface IAnimal { string Voice(); }
class Cat : IAnimal { public string Voice() => "meow"; }
class Dog : IAnimal { public string Voice() => "woof"; }
= meow
= woof
= meow
> Вызов один и тот же, а отвечает каждый по-своему. Это **полиморфизм**.
```

```order
Собери класс, который выполняет договор `ILamp`.
1. class Torch : ILamp
2. {
3. public void TurnOn()
4. {
5. Console.WriteLine("light!");
6. }
7. }
> Имя класса, двоеточие, договор, потом обещанный метод со словом `public`.
```

```fill cs-q-460
Массив должен хранить и лампы, и вентиляторы. Какой тип?
---
[[IDevice|Lamp|object]][] devices = { new Lamp(), new Fan() };
Console.WriteLine(devices[1].Name());

interface IDevice { string Name(); }
class Lamp : IDevice { public string Name() => "lamp"; }
class Fan : IDevice { public string Name() => "fan"; }
> В `Lamp[]` вентилятор не поместится. А у `object` нет метода `Name`.
```

## Новый вид без правок

Главная награда: чтобы подключить новый датчик, старый код не трогают. Добавим гигрометр.

```csharp run
ISensor[] sensors = { new Thermometer(), new Hygrometer(64) };
Report(sensors);

void Report(ISensor[] list)
{
    foreach (ISensor sensor in list) Console.WriteLine(sensor.Read());
}

interface ISensor { string Read(); }

class Thermometer : ISensor
{
    public string Read() => "21 C";
}

class Hygrometer(int humidity) : ISensor
{
    public string Read() => $"{humidity} %";
}
```

```text output
21 C
64 %
```

`Report` написали до того, как гигрометр появился на свет. И он всё равно работает.

```quiz cs-q-461
Сколько мест нужно изменить, чтобы добавить датчик света?
- [x] Одно: написать класс и положить его в массив
- [ ] Каждый цикл по датчикам
- [ ] Сам интерфейс
> А в цепочке `if … else if` пришлось бы дописывать ветку в каждом цикле.
```

```quiz cs-q-462
Чем плоха цепочка `if (kind == "light")` в двадцати местах?
- [x] В одном из них новую ветку забудут
- [ ] Она не соберётся
- [ ] Ничем
> Интерфейс превращает забытую ветку в ошибку сборки: класс обязан выполнить договор.
```

## Обещание нужно выполнить

Класс, который подключил интерфейс, должен реализовать каждый его метод. Запусти пример и найди недостающую часть:

```csharp run broken
ISensor sensor = new Barometer();

Console.WriteLine(sensor.Read());

interface ISensor
{
    string Read();
}

class Barometer : ISensor
{
}
```

```compare csharp
interface ISensor { int Read(); }
class Sensor : ISensor
{
    public int Read() => 12;
}
=== python
from typing import Protocol
class SensorContract(Protocol):
    def read(self) -> int: ...
class Sensor:
    def read(self) -> int:
        return 12
> Проверка типов Python может сопоставить методы по форме. В C# класс явно объявляет `: ISensor`.
=== javascript
class Sensor { read() { return 12; } }
const readSensor = sensor => sensor.read();
> JavaScript проверяет наличие метода при вызове. C# проверяет контракт интерфейса при компиляции.
=== typescript
interface SensorContract { read(): number; }
class Sensor implements SensorContract { read() { return 12; } }
> В TypeScript совместимость определяется по форме. В C# класс объявляет реализуемый интерфейс через двоеточие.
=== java
interface SensorContract { int read(); }
class Sensor implements SensorContract {
    public int read() { return 12; }
}
> В C# вместо `implements` используется двоеточие.
=== cpp
struct ISensor {
    virtual int read() const = 0;
};
struct Sensor : ISensor {
    int read() const override { return 12; }
};
> C++ использует абстрактный базовый класс. C# объявляет отдельный тип `interface`.
=== c
typedef struct { int (*read)(void); } Sensor;
int read_fixed(void) { return 12; }
Sensor fixed_sensor = {read_fixed};
> В C здесь контракт выражен указателем на функцию. В C# компилятор проверяет реализацию метода интерфейса.
=== php
interface SensorContract { public function read(): int; }
class Sensor implements SensorContract {
    public function read(): int { return 12; }
}
> В C# тип результата ставится перед именем метода, а интерфейс указывается через двоеточие.
=== go
type SensorContract interface { Read() int }
type Sensor struct{}
func (Sensor) Read() int { return 12 }
> В Go подходящий метод удовлетворяет контракту автоматически. В C# интерфейс указывается у класса.
=== kotlin
interface SensorContract { fun read(): Int }
class Sensor : SensorContract { override fun read() = 12 }
> В C# имя интерфейса тоже идёт после двоеточия. Обычная реализация здесь объявляется `public`.
=== swift
protocol SensorContract { func read() -> Int }
struct Sensor: SensorContract { func read() -> Int { 12 } }
> Протокол Swift соответствует интерфейсу C#. В примере C# реализующий метод открыт через `public`.
=== rust
trait SensorContract { fn read(&self) -> i32; }
struct Sensor;
impl SensorContract for Sensor {
    fn read(&self) -> i32 { 12 }
}
> В Rust реализация вынесена в `impl`. В C# интерфейс указан у класса, а метод определён в его теле.
```

```work
Как проверить отправку без настоящей почты
При подтверждении заказа магазин вызывает метод отправки через интерфейс `IMailer`. В тесте вместо почтовой службы передают объект, который записывает адрес и текст в список. Теперь можно проверить, что на нужный адрес подготовлено ровно одно письмо, даже если кнопку нажали дважды.
+ тест повторяется без сети и без писем покупателям
- доставку через настоящую почтовую службу придётся проверять отдельно
```

## Что бывает в договоре

В интерфейсе пишут методы и свойства. Полей там нет: поле — это уже «как», а не «что».

```csharp run
IPowered device = new Heater();
Console.WriteLine($"{device.Name}: {device.Watts} W");
device.Switch(true);

interface IPowered
{
    string Name { get; }
    int Watts { get; }
    void Switch(bool on);
}

class Heater : IPowered
{
    public string Name => "heater";
    public int Watts { get; private set; } = 900;
    public void Switch(bool on) => Console.WriteLine(on ? "warm" : "cold");
}
```

```text output
heater: 900 W
warm
```

Договор просил только читать `Watts`. Класс вправе дать больше: у него есть ещё и закрытая запись.

```bug
Класс не собирается. В какой строке нарушен договор `string Read();`?
---
class Lidar : ISensor
{
    private int range = 40;
    string Read() => $"{range} m"; <-
}
> Метод закрыт: без `public` договор не выполнен.
```

```csharp run broken
ISensor sensor = new Lidar();
Console.WriteLine(sensor.Read());

interface ISensor { string Read(); }

class Lidar : ISensor
{
    public int Read() => 40;
}
```

Имя совпало, а тип ответа другой. Для C# это не выполнение обещания.

```pairs
Соедини нарушение с сообщением.
нет метода = does not implement interface member
забыли public = cannot implement, it is not public
другой тип ответа = does not have the matching return type
new для интерфейса = cannot create an instance
> Во всех четырёх C# называет и класс, и пропущенный метод.
```

## Что видно через договор

Через переменную `ISensor` доступно только то, что обещано. Остальное у объекта есть, но его не видно.

```csharp run broken
ISensor sensor = new Thermometer();
sensor.Calibrate();

interface ISensor { string Read(); }

class Thermometer : ISensor
{
    public string Read() => "21 C";
    public void Calibrate() => Console.WriteLine("done");
}
```

Если нужен именно термометр, спроси словом `is`. При ответе «да» он сразу окажется в новой переменной.

```csharp run
ISensor[] sensors = { new Barometer(), new Thermometer() };
foreach (ISensor sensor in sensors)
{
    Console.WriteLine(sensor.Read());
    if (sensor is Thermometer thermometer) thermometer.Calibrate();
}

interface ISensor { string Read(); }
class Barometer : ISensor { public string Read() => "75 kPa"; }
class Thermometer : ISensor
{
    public string Read() => "21 C";
    public void Calibrate() => Console.WriteLine("calibrated");
}
```

```text output
75 kPa
21 C
calibrated
```

```quiz cs-q-463
В коде появилось пять проверок `if (sensor is ...)`. О чём это говорит?
- [x] Договору, похоже, не хватает метода
- [ ] Всё в порядке
- [ ] Нужно больше классов
> Проверки вида возвращают нас к цепочке `if`, от которой мы уходили.
```

## Два договора у одного класса

Класс может выполнять несколько договоров сразу. Их пишут через запятую.

```csharp run
Drone drone = new Drone();
Charge(drone);
Track(drone);

void Charge(IChargeable item) => item.Charge(30);
void Track(ILocated item) => Console.WriteLine(item.Position());

interface IChargeable { void Charge(int amount); }
interface ILocated { string Position(); }

class Drone : IChargeable, ILocated
{
    private int energy = 10;
    public void Charge(int amount)
    {
        energy += amount;
        Console.WriteLine($"energy {energy}");
    }
    public string Position() => "sector 4";
}
```

```text output
energy 40
sector 4
```

Зарядной станции всё равно, умеет ли дрон говорить, где он. Каждый просит только то, что ему нужно.

```quiz cs-q-464
Что лучше: один договор на десять методов или несколько маленьких?
- [ ] Один большой: меньше имён
- [ ] Без разницы
- [x] Несколько маленьких: класс не обязан обещать лишнее
> Иначе лампе пришлось бы «выполнять» метод `Position`. Это **принцип разделения интерфейсов**.
```

```predict cs-q-465
Что выведет программа?
---
IStop s = new Robot();
s.Stop();
IGo g = (IGo)s;
g.Go();

interface IStop { void Stop(); }
interface IGo { void Go(); }
class Robot : IStop, IGo
{
    public void Stop() => Console.WriteLine("stop");
    public void Go() => Console.WriteLine("go");
}
= stop
= go
> Объект один, а смотрим на него через разные договоры.
```

## Договоры, которые ты уже видел

В самом .NET их сотни. `foreach` работает со всем, что обещает `IEnumerable`: массивом, списком, словарём, строкой.

```csharp run
using System.Collections.Generic;

Print(new[] { 1, 2 });
Print(new List<int> { 3, 4 });

void Print(IEnumerable<int> numbers)
{
    foreach (int n in numbers) Console.WriteLine(n);
}
```

```text output
1
2
3
4
```

Метод принял и массив, и список: ему важно только, что их можно обойти.

```pairs
Соедини договор .NET с тем, что он обещает.
IEnumerable = меня можно обойти
IComparable = меня можно сравнить
IDisposable = меня нужно закрыть
> Выполни `IComparable` в своём классе, и `Sort` научится расставлять твои объекты.
```

```csharp run
using System.Collections.Generic;

List<Robot> team = [new Robot("A7", 80), new Robot("B2", 15), new Robot("C3", 50)];
team.Sort();
foreach (Robot r in team) Console.WriteLine($"{r.Name} {r.Energy}");

class Robot(string name, int energy) : IComparable<Robot>
{
    public string Name { get; } = name;
    public int Energy { get; } = energy;
    public int CompareTo(Robot? other) => Energy.CompareTo(other?.Energy ?? 0);
}
```

```text output
B2 15
C3 50
A7 80
```

```quiz cs-q-466
Почему `Sort` без `IComparable` упадёт на списке роботов?
- [ ] Нужен массив
- [x] Он не знает, какой робот «меньше»
- [ ] Роботов нельзя сортировать
> Договор отвечает на этот вопрос. Другой способ — передать сравнение лямбдой.
```

## Подмена для проверки

Настоящий датчик далеко, а проверить программу нужно сейчас. Поможет **заглушка**: класс, который выполняет тот же договор и отвечает заранее известным числом.

```csharp run
Check(new RealThermometer());
Check(new FakeThermometer(95));

void Check(IThermometer sensor)
{
    int t = sensor.Temperature();
    Console.WriteLine(t > 80 ? $"{t}: ALARM" : $"{t}: ok");
}

interface IThermometer { int Temperature(); }
class RealThermometer : IThermometer { public int Temperature() => 21; }
class FakeThermometer(int value) : IThermometer { public int Temperature() => value; }
```

```text output
21: ok
95: ALARM
```

Чтобы увидеть тревогу, не пришлось ничего поджигать.

```quiz cs-q-467
Что нужно, чтобы так подменять части программы?
- [x] Код должен зависеть от договора, а не от конкретного класса
- [ ] Все классы должны быть статическими
- [ ] Нужны одинаковые имена
> Если `Check` просит `RealThermometer`, подсунуть другого не выйдет.
```

## Пять датчиков Востока

Последняя проверка: пять разных приборов, один цикл и общий отчёт.

```csharp run
using System.Collections.Generic;

List<ISensor> sensors =
[
    new Gauge("temperature", 21, 10, 30, "C"),
    new Gauge("pressure", 75, 80, 110, "kPa"),
    new Gauge("humidity", 64, 20, 70, "%"),
    new Contact("gate", closed: true),
    new Contact("hatch", closed: false),
];

int problems = 0;
foreach (ISensor sensor in sensors)
{
    Console.WriteLine($"{(sensor.IsOk ? "ok " : "!! ")} {sensor.Read()}");
    if (!sensor.IsOk) problems++;
}
Console.WriteLine($"problems: {problems}");

interface ISensor
{
    bool IsOk { get; }
    string Read();
}

class Gauge(string name, int value, int min, int max, string unit) : ISensor
{
    public bool IsOk => value >= min && value <= max;
    public string Read() => $"{name}: {value} {unit}";
}

class Contact(string name, bool closed) : ISensor
{
    public bool IsOk => closed;
    public string Read() => $"{name}: {(closed ? "closed" : "open")}";
}
```

```text output
ok  temperature: 21 C
!!  pressure: 75 kPa
ok  humidity: 64 %
ok  gate: closed
!!  hatch: open
problems: 2
```

```quiz cs-q-468
Приборов пять, а классов два. Почему?
- [x] Три первых отличаются только числами, а не поведением
- [ ] Больше двух нельзя
- [ ] Остальные забыли
> Новый класс нужен для нового **поведения**. Для новых чисел хватает новых объектов.
```

```quiz cs-q-469
Цикл не знает ни одного названия прибора. Что это даёт?
- [ ] Ничего
- [x] Приборы можно добавлять и менять, не заглядывая в цикл
- [ ] Программа работает быстрее
> Главный код говорит с договором. Детали живут отдельно.
```

## Что запомнить

- Интерфейс говорит, что умеет объект, и молчит о том, как.
- Класс обязан выполнить все обещания, методы делают `public`.
- Через переменную-договор видно только обещанное.
- Один класс может выполнять несколько договоров, поэтому делай их маленькими.
- Новый вид — это новый класс, а не ещё одна ветка `if`.
- Договор позволяет подменить часть программы, например для проверки.
