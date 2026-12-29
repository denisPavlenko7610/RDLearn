# Интерфейсы

Подключи новый датчик без переписывания цикла: договорись, что каждый датчик умеет отвечать на `Read`.

Интерфейсы позволяют работать с разными устройствами через общий набор действий, например читать показания датчиков.

## Архив Горизонта

Восточный район прислал пять новых датчиков, и все устроены по-разному. Из-за каждого Рену приходится переписывать пульт.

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
Интерфейс нужен там, где есть замена
Письма в программе шлёт настоящая почта, а в тестах письма никуда уходить не должны. Код зависит от `IMailer`, и подставить можно любого. Так же меняют базу данных, платёжную систему или хранилище файлов.
+ часть системы заменяют без правок в остальных
- интерфейс с единственным классом «на всякий случай» только добавляет файлов
```

## Что запомнить

- Интерфейс задаёт доступные методы, но не их работу.
- Класс реализует обещанные методы и может добавить свои.
- Массив интерфейсного типа позволяет обрабатывать разные объекты одним циклом.
