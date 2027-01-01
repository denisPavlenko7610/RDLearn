# Builder: собрать по шагам

Конструктор с шестью параметрами работает, пока никто не перепутает порядок. А компилятор одинаковые типы не различает.

## Архив Горизонта

Запрос к датчику ушёл с таймаутом 3 секунды и 5000 повторами. Числа просто поменяли местами.

## Длинный конструктор

```csharp run
var request = new Request("sensor/7", 3, 5000, true);
Console.WriteLine(request);

record Request(string Address, int TimeoutMs, int Retries, bool Compress);
```

```text output
Request { Address = sensor/7, TimeoutMs = 3, Retries = 5000, Compress = True }
```

Проверить глазами вызов `(…, 3, 5000, true)` нельзя: нужно открыть конструктор. Для простых объектов в C# хватает именованных аргументов или инициализатора:

```csharp run
var request = new Request { Address = "sensor/7", TimeoutMs = 5000 };
Console.WriteLine(request);

record Request
{
    public required string Address { get; init; }
    public int TimeoutMs { get; init; } = 1000;
    public int Retries { get; init; }
}
```

```text output
Request { Address = sensor/7, TimeoutMs = 5000, Retries = 0 }
```

Слово `required` обязывает указать адрес, `init` запрещает менять его потом. Часто этого достаточно, и паттерн не нужен.

## Когда нужен Builder

Builder отделяет сборку от готового объекта. Он полезен, если части добавляют постепенно, их порядок важен или проверить нужно сочетание частей.

```csharp run
using System.Collections.Generic;

var request = new RequestBuilder("sensor/7")
    .WithRetries(3)
    .WithHeader("role", "keeper")
    .WithHeader("shift", "night")
    .Build();
Console.WriteLine(request);

class RequestBuilder(string address)
{
    private readonly List<string> headers = new();
    private int retries;

    public RequestBuilder WithRetries(int count)
    {
        retries = count;
        return this;
    }

    public RequestBuilder WithHeader(string name, string value)
    {
        headers.Add($"{name}={value}");
        return this;
    }

    public string Build()
    {
        if (string.IsNullOrWhiteSpace(address))
            throw new InvalidOperationException("нужен адрес");
        return $"{address} повторы:{retries} [{string.Join(", ", headers)}]";
    }
}
```

```text output
sensor/7 повторы:3 [role=keeper, shift=night]
```

`return this` возвращает того же строителя, поэтому вызовы пишут цепочкой. `Build` — единственное место, где появляется готовый объект, и там же проверяют его целиком.

```diagram
Код станции <actor> | собирает запрос | Client
RequestBuilder | черновик запроса | Builder
  WithRetries(3)
  WithHeader(…)
  Build()
Запрос <data> | готов и проверен | Product
---
Код станции -> RequestBuilder: шаги
RequestBuilder ..> Запрос: Build()
---
1. Код станции > RequestBuilder: Шаг первый: повторы. Черновик запоминает и возвращает себя.
2. Код станции > RequestBuilder: Дальше заголовки, в любом порядке и сколько угодно.
3. RequestBuilder > Запрос: `Build` проверяет адрес и только потом отдаёт готовый запрос.
> Пока запрос собирают, он живёт в черновике. Наружу выходит только проверенный результат.
```

```bug
Из двух запросов второй получил заголовки первого. Где причина?
---
class RequestBuilder
{
    private readonly List<string> headers = new();
    public RequestBuilder With(string h) { headers.Add(h); return this; }
    public Request Build() => new Request(headers); <-
}
> Готовый объект получил тот же список, что и строитель. Следующий вызов `With` изменит уже созданный запрос. `Build` должен отдать копию: `headers.ToList()`.
```

## Знакомые строители

`StringBuilder` — тоже строитель: накапливает части, а `ToString` выдаёт неизменяемую строку. По той же схеме устроена сборка веб-приложения в ASP.NET Core: сначала настройки, потом `builder.Build()`.

```quiz dp-q-113
Где проверять, что у запроса с повторами задан таймаут?
- [x] В `Build`: только там известны все части
- [ ] В `WithRetries`: таймаут должны указать раньше
- [ ] После создания, в коде, который отправляет запрос
> Методы `With…` вызывают в любом порядке, поэтому сочетание частей проверяют в конце. А после `Build` неверного объекта уже не должно существовать.
```

```quiz dp-q-114
У объекта два обязательных поля и ни одной зависимости между ними. Что выбрать?
- [x] Конструктор или `required`-свойства
- [ ] Builder с двумя методами
- [ ] Builder и отдельный класс-директор
> Директор — объект из каталога паттернов, который знает готовые рецепты сборки. Для двух полей и строитель лишний.
```

## Когда ответ уже собран

Собери текстовый ответ ready с заголовком X-Station, равным North. Проследи, в какой строке ещё можно менять настройки и где появляется готовый результат.

```compare aspnet
var body = new System.Text.StringBuilder();
body.Append("rea").Append("dy");
response.Headers["X-Station"] = "North";
return Results.Text(body.ToString());
=== express
res.set("X-Station", "North");
return res.send("ready");
> Метод set меняет текущий ответ. Вызов send завершает отправку, поэтому заголовок задают раньше.
=== fastapi
headers = {"X-Station": "North"}
return PlainTextResponse("ready", headers=headers)
> Здесь достаточно конструктора с именованным параметром. Дополнительный класс для двух значений усложнил бы сборку.
=== django
headers = {"X-Station": "North"}
return HttpResponse("ready", headers=headers, content_type="text/plain")
> Словарь заголовков передают при создании ответа. Сам HttpResponse можно менять и после создания, пока он не отправлен.
=== spring
return ResponseEntity.ok().header("X-Station", "North").body("ready");
> После ok и header ещё доступен строитель. Вызов body завершает сборку и возвращает ResponseEntity.
```

```work
Строитель для тестов
Чаще всего своего строителя пишут не для программы, а для тестов: `AnOrder().Paid().WithItems(3).Build()`. Тест показывает только то, что важно, остальное берётся по умолчанию. Когда в заказе появится новое обязательное поле, поправить придётся одно место, а не двести тестов.
```

## Что запомнить

- `Build` проверяет объект целиком и отдаёт его готовым.
- Готовый объект не делит список со строителем.
- В C# часто хватает `required`, `init` и именованных аргументов.
