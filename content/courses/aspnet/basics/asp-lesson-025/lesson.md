# Кэш

Прогноз считается две секунды, а спрашивают его сто раз в минуту. И за эту минуту он не меняется. **Кэш** хранит готовый ответ и отдаёт его сразу.

## Архив Горизонта

Сэм варит какао на каждого гостя заново. Очередь доходит до депо. Тогда он заводит термос: сварил раз, налил двадцати. Одна беда: вчера в термосе нашёлся позавчерашний какао. Кай его допил. Каю нравится.

## Кэш в памяти

```aspnet run
using Microsoft.Extensions.Caching.Memory;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddMemoryCache();
var app = builder.Build();

app.MapGet("/forecast/{city}", (string city, IMemoryCache cache) =>
    cache.GetOrCreate($"forecast:{city}", entry =>
    {
        entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);
        Console.WriteLine($"считаю {city}, это долго");
        return $"{city}: ясно";
    }));

app.Run();
---
GET /forecast/port
GET /forecast/port
GET /forecast/north
```

```text output
GET /forecast/port
считаю port, это долго
200 OK
port: ясно

GET /forecast/port
200 OK
port: ясно

GET /forecast/north
считаю north, это долго
200 OK
north: ясно
```

- **Ключ** называет, что именно лежит в кэше. Город обязан быть в ключе, иначе север получит погоду порта.
- **Срок** говорит, сколько ответ считается свежим.
- `GetOrCreate` вернёт готовое, а если его нет, посчитает и положит.

```bug
Мира открыла свой профиль и увидела данные Кая. Где ошибка?
---
app.MapGet("/profile", (ClaimsPrincipal user, IMemoryCache cache) =>
    cache.GetOrCreate("profile", <-
        _ => LoadProfile(user.Identity!.Name!)));
> Ключ один на всех. Кто открыл первым, того все и видят. Имя пользователя должно быть частью ключа, а личное лучше не кэшировать вовсе.
```

## Когда данные изменились

Поменяли цену, а кэш помнит старую. Самое сложное в кэше не положить, а вовремя **выбросить**.

```aspnet run
using Microsoft.Extensions.Caching.Memory;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddMemoryCache();
var app = builder.Build();

int price = 60;

app.MapGet("/price", (IMemoryCache cache) => cache.GetOrCreate("price", _ => price));
app.MapPut("/price/{value:int}", (int value, IMemoryCache cache) =>
{
    price = value;
    cache.Remove("price");
    return Results.NoContent();
});

app.Run();
---
GET /price
PUT /price/75
GET /price
```

```text output
GET /price
200 OK
60

PUT /price/75
204 No Content

GET /price
200 OK
75
```

Убери `cache.Remove` и запусти ещё раз: цена останется старой.

```quiz asp-q-252
Расписание кэшируют на час, а поезд отменили через минуту. Что делать?
- [x] Удалить запись из кэша там же, где отменяют поезд
- [ ] Уменьшить срок до секунды
- [ ] Ничего, через час само пройдёт
> Срок спасает от вечной ошибки, а не от свежей. Тот, кто меняет данные, знает, какую запись выбросить.
```

## Кэш целого ответа

Если ответ одинаковый для всех, его запоминают прямо на конвейере, и до функции запрос не доходит.

```aspnet run
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddOutputCache();
var app = builder.Build();

app.UseOutputCache();

int calls = 0;
app.MapGet("/board", (string? line) => $"линия {line ?? "все"}, расчёт номер {++calls}")
    .CacheOutput(policy => policy.Expire(TimeSpan.FromMinutes(1)).SetVaryByQuery("line"));

app.Run();
---
GET /board
GET /board
GET /board?line=red
```

```text output
GET /board
200 OK
линия все, расчёт номер 1

GET /board
200 OK
линия все, расчёт номер 1

GET /board?line=red
200 OK
линия red, расчёт номер 2
```

```pairs asp-q-251
Что подойдёт?
Одинаковое для всех табло поездов = OutputCache на адресе
Тяжёлый расчёт внутри службы = IMemoryCache
Несколько серверов с общим кэшем = Redis или HybridCache
> `IMemoryCache` живёт в памяти одного сервера. Второй сервер о нём ничего не знает.
```

```compare aspnet
cache.GetOrCreate("price", entry => LoadPrice());
=== express
const price = cache.get('price') ?? cache.set('price', await loadPrice(), 300);
> Две операции, проверить и положить, собраны в один метод.
=== fastapi
@lru_cache
def load_price() -> int: ...
> Своего кэша нет. `lru_cache` не знает срока, поэтому обычно берут Redis.
=== django
cache.get_or_set("price", load_price, 300)
> То же самое почти слово в слово, срок задают у записи.
=== spring
@Cacheable("prices") int loadPrice() { ... }
> Аннотация удобна, но скрывает ключ. Здесь ключ и срок видны прямо в коде.
```

```work
Сто запросов на пустой термос
Кэш истёк, и в ту же секунду пришли сто запросов. Все сто увидели пустоту и пошли считать: база легла. Это называют cache stampede, давкой у кэша. `IMemoryCache` от неё не защищает, а `HybridCache` из новых версий .NET пускает считать одного, остальные ждут его ответа. Ещё он умеет хранить данные сразу в памяти и в Redis.
```

## Что запомнить

- Ключ описывает всё, от чего зависит ответ.
- У каждой записи есть срок, а при изменении её выбрасывают.
- Личное не кладут под общий ключ.
