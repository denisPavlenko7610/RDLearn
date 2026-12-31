# Абстрактные классы в C#

Абстрактный класс задаёт общую основу для родственных классов. Нельзя напрямую создать его экземпляр через `new`, зато можно хранить общие данные и описать действия, которые конкретные наследники выполнят по-своему.

## Общее состояние и обязательное действие

Абстрактный класс может содержать поля, свойства, конструкторы и обычные методы. В нём также можно объявить абстрактный метод: у такого метода нет тела, поэтому неабстрактный производный класс обязан предоставить реализацию. Производный класс, который сам объявлен абстрактным, может отложить эту реализацию.

## Пример

Базовый класс `Sensor` хранит название места установки, а два вида датчиков по-разному формируют показание. Код рассчитан на .NET 11.

```csharp
using System;
using System.Globalization;

Sensor[] sensors =
{
    new TemperatureSensor("Северный шлюз", 21.5),
    new HumiditySensor("Зал связи", 48)
};

foreach (Sensor sensor in sensors)
{
    Console.WriteLine($"{sensor.Location}: {sensor.Read()}");
}

abstract class Sensor
{
    private readonly string _location;

    protected Sensor(string location)
    {
        _location = location;
    }

    public string Location => _location;
    public abstract string Read();
}

class TemperatureSensor : Sensor
{
    private readonly double _celsius;

    public TemperatureSensor(string location, double celsius) : base(location)
    {
        _celsius = celsius;
    }

    public override string Read()
    {
        return _celsius.ToString("F1", CultureInfo.InvariantCulture) + " °C";
    }
}

class HumiditySensor : Sensor
{
    private readonly int _percent;

    public HumiditySensor(string location, int percent) : base(location)
    {
        _percent = percent;
    }

    public override string Read()
    {
        return $"{_percent}%";
    }
}
```

Ожидаемый вывод:

```text
Северный шлюз: 21.5 °C
Зал связи: 48%
```

Массив хранит ссылки типа `Sensor`, но вызов `Read()` выполняет метод конкретного объекта. Поле `_location` показывает, что абстрактный класс может хранить общее состояние, а `Read()` задаёт обязательную операцию для неабстрактных наследников.

## Типичные ошибки

- Попытаться написать `new Sensor(...)`: абстрактный класс нельзя создать напрямую, нужно создать конкретный производный класс.
- Оставить неабстрактный производный класс без реализации `Read()`: компилятор потребует реализовать все унаследованные абстрактные члены.
- Считать, что абстрактный класс не может содержать готовую логику или данные: он может содержать поля и обычные методы наряду с абстрактными членами.

## Версия

Пример рассчитан на .NET 11.

## Источники

- [abstract — справочник по C#](https://learn.microsoft.com/dotnet/csharp/language-reference/keywords/abstract)