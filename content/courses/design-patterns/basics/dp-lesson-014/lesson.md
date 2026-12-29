# Adapter

Ты научишься подключать чужой интерфейс, не меняя свой код.

## Архив Горизонта

Старый датчик отдавал температуру в фаренгейтах и строкой, а весь новый код ждал градусы Цельсия.

## Чужой интерфейс

```csharp
class OldSensor
{
    public string ReadFahrenheit() => "212";
}
```

## Переходник

```csharp run
ITemperature sensor = new SensorAdapter(new OldSensor());
Show(sensor);

static void Show(ITemperature source) => Console.WriteLine($"{source.Celsius():F1} °C");

interface ITemperature
{
    double Celsius();
}

class OldSensor
{
    public string ReadFahrenheit() => "212";
}

class SensorAdapter(OldSensor old) : ITemperature
{
    public double Celsius()
    {
        double f = double.Parse(old.ReadFahrenheit(), System.Globalization.CultureInfo.InvariantCulture);
        return (f - 32) * 5 / 9;
    }
}
```

```text output
100.0 °C
```

Разбор строки и перевод единиц остались в одном месте. Остальной код знает только `ITemperature`.

```quiz dp-q-141
Что делает адаптер?
- [x] Приводит чужой интерфейс к ожидаемому
- [ ] Хранит единственный экземпляр
- [ ] Ускоряет вычисления
> Старый класс не меняется.
```

```text
Show → ITemperature ← SensorAdapter → OldSensor
```

## Компромисс

Адаптер переводит, но не исправляет: если старый датчик ошибается, ошибка пройдёт дальше. Не нагружай переходник бизнес-правилами.

```quiz dp-q-142
Какую логику держат в адаптере?
- [x] Перевод форматов и единиц
- [ ] Правила приложения
- [ ] Сохранение в базу
> Только стык двух интерфейсов.
```

## Что запомнить

- Свой интерфейс диктует приложение.
- Перевод в одном месте.
- Чужой класс не меняют.
