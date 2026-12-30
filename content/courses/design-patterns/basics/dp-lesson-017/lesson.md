# Decorator: обёртка с тем же договором

Журнал, кеш, повтор запроса — всё это нужно сервису, но ни одно не является его работой. Наденем их сверху.

## Архив Горизонта

В сервис погоды дописали журнал, потом кеш, потом повторы. Из ста строк о погоде осталось восемь.

## Обёртка притворяется сервисом

Decorator реализует тот же интерфейс, что и оборачиваемый объект, хранит его внутри и добавляет своё до или после вызова.

```csharp run
IWeather station = new Station();
IWeather logged = new Logging(station);
Console.WriteLine(logged.Read("док"));

interface IWeather
{
    string Read(string place);
}

class Station : IWeather
{
    public string Read(string place) => $"{place}: ветер 7";
}

class Logging(IWeather inner) : IWeather
{
    public string Read(string place)
    {
        Console.WriteLine($"запрос: {place}");
        return inner.Read(place);
    }
}
```

```text output
запрос: док
док: ветер 7
```

`Station` не изменился. Код, который ждёт `IWeather`, не заметит подмены.

```diagram
Клиент <actor> | спрашивает погоду | Client
IWeather <interface> | договор | Component
  Read(place)

Logging | пишет запрос в журнал | Decorator
  inner
Station | знает погоду | Component
---
Клиент -> IWeather: Read("док")
Logging => IWeather
Station => IWeather
Logging -> Station: inner.Read
---
1. Клиент > IWeather: Клиент вызывает `Read` и не знает, есть ли обёртка.
2. IWeather > Logging: Первой отвечает обёртка: записывает «запрос: док».
3. Logging > Station: Затем передаёт вызов тому, кто внутри.
4. IWeather > Logging: Ответ станции возвращается через обёртку без изменений.
> Договор снаружи и внутри один, поэтому обёртки можно надевать друг на друга.
```

## Обёртки складываются

```csharp run
using System.Collections.Generic;

var station = new Station();
IWeather weather = new Logging(new Cached(station));
weather.Read("док");
weather.Read("док");
Console.WriteLine($"обращений к станции: {station.Calls}");

interface IWeather { string Read(string place); }

class Station : IWeather
{
    public int Calls { get; private set; }
    public string Read(string place) { Calls++; return $"{place}: ветер 7"; }
}

class Cached(IWeather inner) : IWeather
{
    private readonly Dictionary<string, string> cache = new();
    public string Read(string place)
    {
        if (!cache.TryGetValue(place, out string? value))
            cache[place] = value = inner.Read(place);
        return value;
    }
}

class Logging(IWeather inner) : IWeather
{
    public string Read(string place)
    {
        Console.WriteLine($"запрос: {place}");
        return inner.Read(place);
    }
}
```

```text output
запрос: док
запрос: док
обращений к станции: 1
```

Кеш запоминает первый ответ, второй раз станцию не беспокоят. Журнал снаружи записал оба обращения.

```quiz dp-q-173
Поменяли местами: `new Cached(new Logging(station))`. Что изменится при двух одинаковых запросах?
- [x] В журнале будет одна запись вместо двух
- [ ] Ничего: набор обёрток тот же
- [ ] Станцию вызовут дважды
> Теперь журнал стоит внутри кеша и видит только промахи. Оба варианта рабочие, но отвечают на разные вопросы: сколько просили и сколько раз ходили к станции.
```

```order
Собери вызов `new Logging(new Cached(station)).Read("док")`, когда в кеше пусто.
1. Logging пишет в журнал
2. Cached не находит ответ
3. Station читает погоду
4. Cached запоминает ответ
5. ответ возвращается клиенту
> Вызов проходит обёртки снаружи внутрь, а ответ — изнутри наружу.
```

## Почему не наследники

`LoggingStation`, `CachedStation`, `CachedLoggingStation`… Для трёх добавок понадобилось бы семь наследников, а обёртки комбинируют при сборке. В .NET так устроены потоки: `new GZipStream(new FileStream(...), ...)` — тоже `Stream` в `Stream`.

```quiz dp-q-174
Обёртка `Retry` на пятой неудаче возвращает пустую строку вместо ошибки. Это хороший декоратор?
- [x] Нет: он меняет договор, и клиент примет пустоту за погоду
- [ ] Да: декоратор может менять что угодно
- [ ] Да: пустая строка тоже `string`
> Декоратор добавляет поведение, но соблюдает договор интерфейса. Тот же LSP, только для обёрток.
```

Цена обёрток — длинная цепочка вызовов при отладке и методы-посредники, если интерфейс большой. Одну постоянную добавку проще дописать в сам класс.

```compare aspnet
app.Use(async (context, next) => { Start(); await next(context); Stop(); });
=== express
app.use((req, res, next) => { start(); res.on('finish', stop); next(); });
> `next()` не ждёт ответа, поэтому конец ловят событием.
=== fastapi
@app.middleware("http")
async def timer(request, call_next):
    start(); answer = await call_next(request); stop(); return answer
> Обёртка вокруг каждого запроса, а вешает её декоратор.
=== django
def timer(get_response):
    def wrap(request): start(); answer = get_response(request); stop(); return answer
    return wrap
> Декоратор здесь часть самого языка.
=== spring
@Around("@annotation(Timed)")
public Object time(ProceedingJoinPoint call) throws Throwable { … }
> Обёртку вокруг метода Spring строит сам по метке.
```

```work
Порядок обёрток решает
Повтор снаружи кэша и повтор внутри кэша это две разные программы. Если сначала замер времени, а потом повтор, в отчёте одно долгое обращение. Если наоборот, три коротких. Поэтому обёртки собирают в одном месте и рядом пишут, почему порядок именно такой.
```

## Что запомнить

- Декоратор реализует тот же интерфейс и хранит его внутри.
- Порядок обёрток меняет поведение.
- Договор интерфейса обёртка не нарушает.
