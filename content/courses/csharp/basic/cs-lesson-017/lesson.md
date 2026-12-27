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

## Что запомнить

- Интерфейс задаёт доступные методы, но не их работу.
- Класс реализует обещанные методы и может добавить свои.
- Массив интерфейсного типа позволяет обрабатывать разные объекты одним циклом.
