# Службы и внедрение зависимостей

Функции в `MapGet` должны быть короткими: принять, спросить, ответить. А считать, хранить и отправлять письма будут отдельные классы, **службы**. Кто их создаст и передаст?

## Архив Горизонта

Марку нужен прогноз. Раньше он сам шёл на крышу, сам ставил термометр и сам на нём стоял. Теперь пишет в заявке одно слово: «погода». Кто её принесёт, решает Мира.

## Записать и попросить

```aspnet run
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<IWeather, RoofWeather>();
var app = builder.Build();

app.MapGet("/weather/{station}", (string station, IWeather weather) =>
    $"{station}: {weather.GetTemperature(station)}");

app.Run();

interface IWeather
{
    int GetTemperature(string station);
}

class RoofWeather : IWeather
{
    public int GetTemperature(string station) => station == "north" ? -12 : 3;
}
---
GET /weather/north
GET /weather/port
```

```text output
GET /weather/north
200 OK
north: -12

GET /weather/port
200 OK
port: 3
```

Строка `AddSingleton` это запись в книге: «просят `IWeather`, дай `RoofWeather`». Функция просто назвала параметр, и служба пришла сама. Книга называется **контейнером**, а приём **внедрением зависимостей**, по-английски Dependency Injection, **DI**.

`new RoofWeather()` в коде нет нигде. Поэтому подмена источника погоды это одна строка в одном месте.

```quiz asp-q-071
Погоду теперь берём со спутника. Что изменить?
- [x] Одну строку: `AddSingleton<IWeather, SatelliteWeather>()`
- [ ] Каждый `MapGet`, где есть погода
- [ ] Интерфейс `IWeather`
> Те, кто просит `IWeather`, не знают, что внутри. Ради этого интерфейс и нужен.
```

## Службе нужна служба

Зависимости есть и у самих служб. Их просят в конструкторе.

```aspnet run
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<Thermometer>();
builder.Services.AddSingleton<Advisor>();
var app = builder.Build();

app.MapGet("/advice", (Advisor advisor) => advisor.Say());

app.Run();

class Thermometer
{
    public int Read() => -12;
}

class Advisor(Thermometer thermometer)
{
    public string Say() => thermometer.Read() < 0 ? "Надень шапку" : "Можно без шапки";
}
---
GET /advice
```

```text output
GET /advice
200 OK
Надень шапку
```

Попросили `Advisor`, контейнер увидел, что ему нужен `Thermometer`, создал сначала его. Цепочка может быть любой длины. Интерфейс не обязателен: регистрируют и обычный класс.

```aspnet run
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<Advisor>();
var app = builder.Build();

app.MapGet("/advice", (Advisor advisor) => "Надень шапку");

app.Run();

class Thermometer;
class Advisor(Thermometer thermometer)
{
    public Thermometer Source => thermometer;
}
---
GET /advice
```

```text output
GET /advice
500 Internal Server Error
```

Термометр забыли записать, и клиент получил 500. Ошибка в журнале читается почти по-русски: «Unable to resolve service for type `Thermometer` while attempting to activate `Advisor`». Не смог найти термометр, когда собирал советчика.

```pairs asp-q-072
Кто есть кто?
IWeather = что умеет служба
RoofWeather = как именно она это делает
AddSingleton = запись в книге служб
Параметр функции = просьба выдать службу
> Просят по интерфейсу, а какой класс придёт, решает регистрация.
```

```compare aspnet
builder.Services.AddSingleton<IWeather, RoofWeather>();
app.MapGet("/now", (IWeather weather) => weather.GetTemperature("north"));
=== express
const weather = new RoofWeather();
app.get('/now', (req, res) => res.json(weather.getTemperature('north')));
> В Express контейнера нет, службы передают сами или через модуль. Здесь он встроен, и им пользуется всё приложение.
=== fastapi
@app.get("/now")
def now(weather: Annotated[RoofWeather, Depends(get_weather)]):
    return weather.get_temperature("north")
> Контейнера с регистрацией нет: рядом с типом пишут функцию, которая создаст службу.
=== django
from .services import weather
def now(request): return JsonResponse(weather.get_temperature("north"), safe=False)
> Вместо импорта готового объекта служба приходит параметром. В тестах её проще подменить.
=== spring
@Service class RoofWeather implements Weather { ... }
@RestController class NowController { NowController(Weather weather) { ... } }
> Контейнер тот же по смыслу, но службы не ищут по аннотациям: каждую записывают явно.
```

```work
Одна строка вместо сорока
В живых проектах `Program.cs` быстро превращается в простыню из `AddSingleton` и `AddScoped`. Их собирают в методы по смыслу: `builder.Services.AddWeather()`, `AddPayments()`. А на ревью спрашивают: «Зачем здесь интерфейс, если класс один?» Хороший ответ: подменяем в тестах. Плохой: «так принято».
```

## Что запомнить

- Службу записывают в `builder.Services`, а просят параметром.
- Контейнер сам создаёт всю цепочку.
- «Unable to resolve» значит, что службу забыли записать.
