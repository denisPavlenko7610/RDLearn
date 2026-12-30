# Чужие службы

Погода, карты, оплата: свой сервер постоянно спрашивает чужие. А чужой однажды замолчит. Хороший сервер при этом отвечает дальше, плохой замолкает вместе с ним.

## Архив Горизонта

Марк позвонил на спутниковую станцию и ждёт. Гудок. Гудок. За Марком стоят двенадцать человек, которым нужно только спросить время. К обеду они знакомы, к вечеру дружат, а Марк всё ждёт.

## HttpClient из фабрики

```aspnet run
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddHttpClient<SkyClient>(client => client.BaseAddress = new Uri("http://sky.example/"))
    .ConfigurePrimaryHttpMessageHandler(() => new FakeSky());
var app = builder.Build();

app.MapGet("/weather", async (SkyClient sky) => await sky.GetWeather());

app.Run();

class SkyClient(HttpClient http)
{
    public async Task<Weather?> GetWeather() => await http.GetFromJsonAsync<Weather>("now");
}

record Weather(string Sky, int Temperature);

// В уроке сети нет, поэтому отвечает заглушка. Так же подменяют чужую службу в тестах
class FakeSky : HttpMessageHandler
{
    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken token)
    {
        Console.WriteLine($"→ {request.Method} {request.RequestUri}");
        return Task.FromResult(new HttpResponseMessage { Content = JsonContent.Create(new { sky = "ясно", temperature = -4 }) });
    }
}
---
GET /weather
```

```text output
GET /weather
→ GET http://sky.example/now
200 OK
{"sky":"ясно","temperature":-4}
```

**`AddHttpClient<SkyClient>`** создаёт клиента с готовым адресом. Вся работа с чужой службой собрана в одном классе, и остальной код о ней не знает.

Писать `new HttpClient()` на каждый запрос нельзя: соединения не успевают закрываться, и порты кончаются. Фабрика переиспользует их сама.

```quiz asp-q-281
Почему `new HttpClient()` в каждом запросе это беда?
- [x] Закрытые соединения ещё ждут, и свободные порты заканчиваются
- [ ] Он медленно создаётся
- [ ] Он не умеет JSON
> Под нагрузкой сервер внезапно перестаёт открывать соединения, хотя код «всегда работал».
```

## Не ждать вечно

По умолчанию клиент ждёт **сто секунд**. Для человека перед экраном это навсегда.

```aspnet run
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddHttpClient("sky", client =>
{
    client.BaseAddress = new Uri("http://sky.example/");
    client.Timeout = TimeSpan.FromMilliseconds(100);
}).ConfigurePrimaryHttpMessageHandler(() => new SilentSky());
var app = builder.Build();

app.MapGet("/weather", async (IHttpClientFactory clients, ILogger<Program> logger) =>
{
    try
    {
        return await clients.CreateClient("sky").GetStringAsync("now");
    }
    catch (Exception exception) when (exception is TaskCanceledException or HttpRequestException)
    {
        logger.LogWarning("Спутник не ответил: {Reason}", exception.GetType().Name);
        return "Вчера было ясно, свежих данных нет";
    }
});

app.Run();

class SilentSky : HttpMessageHandler
{
    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken token)
    {
        await Task.Delay(Timeout.Infinite, token);
        return new HttpResponseMessage();
    }
}
---
GET /weather
```

```text output
GET /weather
warn: Спутник не ответил: TaskCanceledException
200 OK
Вчера было ясно, свежих данных нет
```

Два правила в одном примере. **Предел ожидания** есть у каждого запроса наружу. И на случай молчания есть **запасной ответ**.

```bug
Чужой сервер упал, и наш начал отвечать 500 на все запросы. Что исправить?
---
app.MapGet("/board", async (SkyClient sky) =>
{
    Weather weather = await sky.GetWeather(); <-
    return $"Поезда по расписанию. Погода: {weather.Sky}";
});
> Погода здесь украшение, а поезда главное. Необязательное ловят и заменяют на «нет данных», чтобы оно не уносило с собой всё остальное.
```

## Повторить, но с умом

Короткие сбои лечит повтор. Пакет `Microsoft.Extensions.Http.Resilience` делает это одной строкой:

```csharp
builder.Services.AddHttpClient<SkyClient>().AddStandardResilienceHandler();
```

Внутри предел ожидания, повторы с растущей паузой и **предохранитель**: если служба падает раз за разом, её на время перестают дёргать.

```pairs asp-q-282
Что от чего спасает?
Предел ожидания = чужой сервер молчит
Повтор с паузой = короткий сбой сети
Предохранитель = служба лежит уже давно
Запасной ответ = данных нет, а показать что-то надо
> Повторять можно только безопасное: `GET` и то, что защищено ключом операции. Повторный платёж это второй платёж.
```

```compare aspnet
builder.Services.AddHttpClient<SkyClient>(c => c.Timeout = TimeSpan.FromSeconds(2));
=== express
await fetch('http://sky.example/now', { signal: AbortSignal.timeout(2000) });
> Предел задают один раз для клиента, а не в каждом вызове.
=== fastapi
client = httpx2.AsyncClient(timeout=2)
> Один клиент на приложение, открывают его в `lifespan`. Срок задают ему же.
=== django
httpx.get("http://sky.example/now", timeout=2)
> Та же мысль: без `timeout` запросы наружу не пишут.
=== spring
@HttpExchange("http://sky.example") interface SkyClient { @GetExchange("/now") Weather now(); }
> Типизированный клиент похож по духу, только методы пишут сами.
```

```work
Готов ли сервер принимать гостей
Рядом с приложением почти всегда есть адрес `/health`: его раз в несколько секунд спрашивает балансировщик или Kubernetes. Включают его две строки: `AddHealthChecks()` и `MapHealthChecks("/health")`. Туда добавляют проверку базы, но не чужой погоды: иначе один молчащий спутник снимет с работы все твои серверы разом.
```

## Что запомнить

- `HttpClient` берут из фабрики, чужую службу прячут в один класс.
- У каждого запроса наружу есть предел ожидания.
- Необязательное заменяют запасным ответом.
