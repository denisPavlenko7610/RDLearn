# Первый запрос и первый тест

К концу урока сервис умеет отвечать «я жив», у него есть тест, который поднимает всё приложение за долю секунды, и описание API, которое читают и люди, и программы.

## Архив Горизонта

Дельта каждое утро опрашивает системы корабля. Одна отвечает «ок» всегда, даже когда из неё идёт дым. «СИСТЕМА ВЕЖЛИВА, — записывает Дельта. — СИСТЕМА БЕСПОЛЕЗНА».

## Жив и готов — разные вопросы

Любому сервису задают два вопроса. **Жив ли ты?** Процесс работает и отвечает. Если нет — его перезапускают. **Готов ли ты?** Есть связь с базой, прошла настройка. Если нет — на него временно не шлют запросы, но перезапускать незачем: база вернётся, и он снова готов.

Перепутать их опасно. Представь: упала база, а проверка «жив» тоже смотрит в базу. Система решает, что все копии сервиса умерли, и начинает перезапускать их по кругу. Теперь сломано два места вместо одного.

```csharp run
var moments = new (string What, bool Process, bool Database)[]
{
    ("обычный день", true, true),
    ("упала база", true, false),
    ("завис процесс", false, true),
};

foreach (var (what, process, database) in moments)
{
    bool live = process;
    bool ready = process && database;
    string action = !live ? "перезапустить" : !ready ? "не слать запросы" : "работает";
    Console.WriteLine($"{what}: жив {live}, готов {ready} -> {action}");
}
```

```text output
обычный день: жив True, готов True -> работает
упала база: жив True, готов False -> не слать запросы
завис процесс: жив False, готов False -> перезапустить
```

У нас будет два адреса: `/health/live` и `/health/ready`. Пока базы нет, они отвечают одинаково. Второй станет строже в седьмом уроке, когда появится PostgreSQL.

```quiz bk-q-031
Проверка «жив» ходит в базу. База легла на минуту. Что случится?
- [ ] Ничего, база скоро вернётся
- [x] Все копии сервиса начнут перезапускаться, хотя перезапуск ничего не чинит
- [ ] База поднимется быстрее
> Проверка «жив» должна зависеть только от самого процесса.
```

## Program.cs по частям

В нём ровно две половины, и между ними строка `builder.Build()`. До неё ты говоришь, **что умеет** приложение: регистрируешь службы. После неё — **что происходит с запросом** и на какие адреса он приходит. Зарегистрировать службу после `Build` уже нельзя, а адреса до него ещё некуда добавить.

```csharp file src/Beacon/Program.cs
using Microsoft.AspNetCore.Diagnostics.HealthChecks;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddHealthChecks();
builder.Services.AddProblemDetails();
builder.Services.AddOpenApi();

var app = builder.Build();

app.UseExceptionHandler();
app.UseStatusCodePages();

app.MapHealthChecks("/health/live", new HealthCheckOptions { Predicate = _ => false });
app.MapHealthChecks("/health/ready");
app.MapOpenApi();

app.Run();

/// <summary>Tests start the whole application by this type.</summary>
public partial class Program;
```

Разберём то, что неочевидно.

`Predicate = _ => false` в проверке «жив» означает: не запускай ни одной зарегистрированной проверки. Ответ «200 Healthy» здесь говорит лишь одно: процесс принял запрос и смог ответить.

`AddProblemDetails` вместе с `UseExceptionHandler` превращает необработанное исключение в аккуратный ответ в формате JSON с кодом 500. Без него клиент получил бы пустоту, а в режиме разработки — целую страницу с устройством твоего кода.

`UseStatusCodePages` делает то же для пустых ответов вроде 404. Теперь **любая** ошибка нашего API выглядит одинаково, и программе-клиенту не нужно разбирать пять форматов.

```pairs bk-q-032
Что произойдёт, если строку убрать?
AddProblemDetails = ошибка придёт без понятного тела
UseExceptionHandler = исключение дойдёт до сервера, и клиент увидит голый 500
MapOpenApi = описания API не будет по адресу /openapi/v1.json
Predicate, который всегда false = проверка «жив» начнёт зависеть от базы
> Проверь сам: убери строку, запусти, посмотри на ответ. Так запоминается лучше, чем из текста.
```

```order bk-q-033
По какому пути идёт запрос к `/health/live`?
1. Сервер Kestrel принял соединение и разобрал запрос
2. UseExceptionHandler встал на страже: вдруг дальше кто-то упадёт
3. UseStatusCodePages запомнил, что пустой ответ нужно дополнить
4. Маршрутизатор нашёл адрес /health/live
5. Проверка ответила Healthy
> Порядок строк и есть порядок обработки. Обработчик ошибок стоит первым, потому что ловит всех, кто после него.
```

## Описание API

`AddOpenApi` и `MapOpenApi` создают документ **OpenAPI**: какие есть адреса, что принимают, чем отвечают. Он строится из самого кода, поэтому не устаревает, как страница в вики, о которой все забыли.

Из этого документа делают интерактивную страницу, готового клиента на другом языке, проверку, что новая версия не сломала старую. На собеседовании спрашивают именно о последнем: «как вы узнаете, что изменение API ломает клиентов?» Ответ: сравниваем документ до и после.

```quiz bk-q-034
Почему описание API лучше получать из кода, чем писать руками?
- [ ] Руками писать запрещено
- [x] Код и описание не разойдутся: адрес поменялся, и документ поменялся вместе с ним
- [ ] Так документ короче
> Неверная документация хуже отсутствующей: ей верят.
```

## Тест поднимает всё приложение

Можно проверять по отдельности каждый метод и всё равно выпустить сервис, который не запускается: забыли зарегистрировать службу, перепутали порядок, опечатались в адресе. Поэтому первый наш тест — **интеграционный**. Он запускает настоящее приложение целиком, но без порта: запросы идут через память.

`WebApplicationFactory<Program>` делает ровно то же, что `dotnet run`: выполняет наш `Program.cs`. Вот зачем в конце файла стоит `public partial class Program`: без неё тип не виден снаружи.

```csharp file tests/Beacon.Tests/HealthTests.cs
using System.Net;
using Microsoft.AspNetCore.Mvc.Testing;

namespace Beacon.Tests;

public sealed class HealthTests(WebApplicationFactory<Program> factory) : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient _client = factory.CreateClient();

    [Theory]
    [InlineData("/health/live")]
    [InlineData("/health/ready")]
    public async Task The_service_says_that_it_works(string address)
    {
        var response = await _client.GetAsync(address, TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task An_unknown_address_answers_with_a_problem()
    {
        var response = await _client.GetAsync("/nothing-here", TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    }
}
```

`IClassFixture` означает: подними приложение один раз на весь класс, а не на каждый тест. Имя теста — это предложение: «неизвестный адрес отвечает описанием проблемы». Когда такой тест упадёт в сборке, понятно, что сломалось, ещё до чтения кода.

```bash
dotnet test
```

```bug bk-q-035
Тест проходит всегда, даже когда сервис сломан. Какая строка виновата?
---
var response = await client.GetAsync("/health/ready");
var text = await response.Content.ReadAsStringAsync();
Assert.NotNull(text);  <-
> Текст ответа никогда не равен `null`, даже при ошибке 500. Сначала убедись, что тест умеет падать: сломай код и запусти.
```

## Пирамида, а не гора

Интеграционные тесты дают уверенность, но они медленнее. Когда их тысяча, сборка занимает двадцать минут, и её перестают ждать. Поэтому их сочетают: правила проверяют быстрыми тестами без сети и базы, а целое приложение — небольшим числом важных сценариев.

```csharp run
var kinds = new (string Kind, int Count, double Milliseconds)[]
{
    ("правила", 200, 1),
    ("приложение в памяти", 40, 30),
    ("с настоящей базой", 30, 120),
};

double all = 0;
foreach (var (kind, count, ms) in kinds)
{
    double seconds = count * ms / 1000;
    all += seconds;
    Console.WriteLine($"{kind}: {count} тестов, {seconds:F1} с");
}
Console.WriteLine($"вместе {all:F1} с");
Console.WriteLine($"если все 270 с базой: {270 * 0.12:F1} с");
```

```text output
правила: 200 тестов, 0.2 с
приложение в памяти: 40 тестов, 1.2 с
с настоящей базой: 30 тестов, 3.6 с
вместе 5.0 с
если все 270 с базой: 32.4 с
```

Числа условные, но порядок верный. Быстрых тестов много, медленных мало, и каждый медленный проверяет то, что быстрым не поймать: запрос к базе, настройку, порядок обработки.

```quiz bk-q-036
Правило «три неудачи подряд — тревога» лучше проверить…
- [x] Быстрым тестом класса из Beacon.Core
- [ ] Через HTTP, базу и ожидание трёх минут
- [ ] Вручную перед выпуском
> Чем ниже уровень, тем быстрее ответ и точнее место поломки. Наверх поднимают только то, чего внизу не видно.
```

## Настройки по средам

Запустив сервис, ты увидишь в консоли `Hosting environment: Development`. Среда выбирает, какие файлы настроек прочитать. Порядок такой: `appsettings.json`, затем `appsettings.{Среда}.json`, затем секреты разработчика, переменные окружения и параметры командной строки. Кто позже, тот и прав.

```json file src/Beacon/appsettings.json
{
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  },
  "AllowedHosts": "*"
}
```

```json file src/Beacon/Properties/launchSettings.json
{
  "$schema": "https://json.schemastore.org/launchsettings.json",
  "profiles": {
    "Beacon": {
      "commandName": "Project",
      "applicationUrl": "http://localhost:5080",
      "environmentVariables": {
        "ASPNETCORE_ENVIRONMENT": "Development"
      }
    }
  }
}
```

Второй файл нужен только на твоём компьютере: он задаёт порт и среду для `dotnet run`. На сервер он не попадает, и рассчитывать на него в работе нельзя.

```predict bk-q-037
В какой порядок сложатся настройки?
---
var layers = new (string Source, string? Level)[]
{
    ("appsettings.json", "Information"),
    ("appsettings.Production.json", null),
    ("переменная окружения", "Warning"),
};
string level = "";
foreach (var (source, value) in layers)
    level = value ?? level;
Console.WriteLine(level);
= Warning
> Источник, который ничего не сказал, ничего не меняет. Последний сказавший выигрывает. Так пароль с сервера перекрывает то, что лежит в файле.
```

## Проверь руками

Тесты есть, но взгляни и глазами: ты должен знать, как выглядит твой ответ. Файл `.http` понимают Visual Studio, Rider и VS Code: над каждым запросом появляется кнопка. Он лежит в репозитории, и новый человек в команде пробует API, не вспоминая адреса.

```http file src/Beacon/Beacon.http
@host = http://localhost:5080

### Жив ли сервис
GET {{host}}/health/live

### Описание API
GET {{host}}/openapi/v1.json

### Ошибка в одном и том же виде
GET {{host}}/nothing-here
```

Последний запрос вернёт код 404 и JSON с полями `type`, `title`, `status`. Запомни этот вид: так будут выглядеть все ошибки Маяка.

## В реальной разработке

```work
Проверка здоровья, которая убила сервис
В одной команде проверка «готов» обходила восемь соседних сервисов. Однажды сломался самый неважный из них, рассылка поздравлений. Все остальные ответили «не готов», и балансировщик убрал их из работы. Сайт лежал из-за открыток.
> В «готов» входит только то, без чего сервис совсем не может ответить.
```

## Что запомнить

- «Жив» смотрит только на процесс, «готов» — ещё и на то, без чего нельзя ответить.
- До `builder.Build()` регистрируют службы, после него описывают путь запроса. Порядок строк — это порядок обработки.
- Все ошибки API отдаются в одном формате: `ProblemDetails`.
- `WebApplicationFactory` поднимает настоящее приложение в памяти: первый тест ловит то, что не запускается.
- Быстрых тестов много, медленных мало. Каждый тест должен уметь падать.
- Настройки складываются слоями: последний сказавший прав.
