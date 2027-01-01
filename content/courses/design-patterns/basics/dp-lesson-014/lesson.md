# Adapter: переводчик интерфейсов

Нужный класс уже есть, только говорит он на другом языке: не те имена, единицы и ошибки. Переписать его нельзя.

## Архив Горизонта

Старый датчик отдавал температуру строкой в фаренгейтах. Новый код ждал градусы Цельсия и при «95F» включил обогрев.

## Чужой интерфейс

```csharp run
IThermometer sensor = new OldSensorAdapter(new OldSensor());
Console.WriteLine($"{sensor.Celsius():F1} °C");

interface IThermometer
{
    double Celsius();
}

class OldSensor
{
    public string ReadF() => "95F";
}

class OldSensorAdapter(OldSensor sensor) : IThermometer
{
    public double Celsius()
    {
        string raw = sensor.ReadF();
        double fahrenheit = double.Parse(raw.TrimEnd('F'));
        return (fahrenheit - 32) * 5 / 9;
    }
}
```

```text output
35.0 °C
```

```diagram
Код станции <actor> | ждёт °C | Client
IThermometer <interface> | наш договор | Target
  Celsius()

OldSensorAdapter | переводчик | Adapter
  Celsius()
OldSensor | чужой датчик | Adaptee
  ReadF()
---
Код станции -> IThermometer: сколько °C?
OldSensorAdapter => IThermometer
OldSensorAdapter -> OldSensor: ReadF()
---
1. Код станции > IThermometer: Станция спрашивает градусы Цельсия.
2. IThermometer > OldSensorAdapter: За договором стоит переводчик.
3. OldSensorAdapter > OldSensor: Он вызывает старый датчик на его языке и получает строку «95F».
4. IThermometer > OldSensorAdapter: Переводит в 35.0 и отвечает так, как ждёт станция.
> Датчик не изменился, а станция не узнала о фаренгейтах.
```

Adapter реализует интерфейс, который ждёт наш код, а внутри вызывает чужой класс. `OldSensor` не изменился, станция не узнала о фаренгейтах.

Адаптер переводит всё, чем миры отличаются: имена методов, единицы, форматы и ошибки. Проверить формулу легко на известных точках: 32 °F — это 0 °C, 212 °F — 100 °C.

```predict dp-q-143
В формуле деление целых чисел. Что напечатает программа?
---
int f = 95;
Console.WriteLine(5 / 9 * (f - 32));
= 0
> `5 / 9` для целых равно 0, и любой градус станет нулём. В адаптере сначала умножают, а считают в `double`.
```

## Ошибки тоже переводят

Датчик может ответить «ERR». Если пропустить наружу `FormatException`, станция снова узнает о внутреннем устройстве датчика.

```csharp run
foreach (string raw in new[] { "212F", "ERR" })
{
    double? value = Adapt(raw);
    Console.WriteLine(value is null ? "нет показаний" : $"{value} °C");
}

static double? Adapt(string raw) =>
    double.TryParse(raw.TrimEnd('F'), out double f) ? (f - 32) * 5 / 9 : null;
```

```text output
100 °C
нет показаний
```

```quiz dp-q-144
Адаптер стал ещё и усреднять показания за час. Что не так?
- [x] Усреднение — правило станции, а не перевод интерфейса
- [ ] Адаптер не может хранить поля
- [ ] Усреднять можно только в `OldSensor`
> Другой датчик потребует другого адаптера, и правило пришлось бы копировать. Адаптер держат тонким.
```

```pairs
Соедини обёртку и её задачу.
Adapter = меняет интерфейс, поведение прежнее
Decorator = интерфейс прежний, добавляет поведение
Facade = даёт один простой вход к нескольким классам
> Устроены они похоже: объект внутри объекта. Различает их цель.
```

## Когда адаптер не нужен

Если класс твой и пользуется им только этот код, проще поправить сам класс. Адаптер нужен для чужих библиотек, старых модулей и там, где поставщика могут сменить.

## Одинаковые единицы для клиентов

Старый датчик возвращает 95F. Клиент ждёт число 35 в градусах Цельсия. Как оставить обработчик прежним, если следующий датчик сразу выдаёт градусы Цельсия?

```compare aspnet
var sensor = new OldSensorAdapter(oldSensor);
return Results.Ok(sensor.Celsius());
=== express
const sensor = new OldSensorAdapter(oldSensor);
return res.json(sensor.celsius());
> Разбор суффикса F остаётся в адаптере. Новый датчик может сразу реализовать метод celsius.
=== fastapi
sensor = OldSensorAdapter(old_sensor)
return sensor.celsius()
> Для проверки подставь датчик с ответом 32F. Должен получиться ноль, который важно отличать от отсутствия показаний.
=== django
sensor = OldSensorAdapter(old_sensor)
return JsonResponse({"celsius": sensor.celsius()})
> Имя поля закрепляет единицу измерения. Пересчёт должен завершиться до формирования ответа.
=== spring
var sensor = new OldSensorAdapter(oldSensor);
return ResponseEntity.ok(sensor.celsius());
> Когда контроллер принимает уже готовый термометр, выбор адаптера можно перенести в настройку зависимостей.
```

```work
Стена вокруг чужого
Сервис оплаты сменил версию, и поле `amount` стало приходить строкой. В проекте с адаптером поправили один файл. Там, где чужие классы разошлись по всему коду, правили месяц. Поэтому типы чужой библиотеки не выпускают дальше адаптера, даже если они «почти такие же».
```

## Что запомнить

- Adapter подгоняет чужой класс под наш интерфейс.
- Переводят имена, единицы, форматы и ошибки, но не добавляют правила.
- Свой класс проще изменить, чем обернуть.
