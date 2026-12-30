# Настройки

Адрес базы, предел мощности, ключ от карт: на твоём компьютере они одни, на сервере другие. Поэтому такие значения живут не в коде, а в **конфигурации**.

## Архив Горизонта

Предел генератора Кай когда-то нацарапал прямо на корпусе. Генератор сменили, цифры остались. С тех пор предел пишут на табличке рядом. Табличку поменять проще, чем генератор.

## Много источников, один вид

```aspnet run
var builder = WebApplication.CreateBuilder(args);
// Дома это файл appsettings.json, здесь то же самое словарём
builder.Configuration.AddInMemoryCollection(new Dictionary<string, string?>
{
    ["Generator:Limit"] = "80",
    ["Generator:Name"] = "Полярный"
});
var app = builder.Build();

app.MapGet("/limit", (IConfiguration config) =>
    $"{config["Generator:Name"]}: {config.GetValue<int>("Generator:Limit")}%");
app.MapGet("/color", (IConfiguration config) => config["Generator:Color"] ?? "цвет не задан");

app.Run();
---
GET /limit
GET /color
```

```text output
GET /limit
200 OK
Полярный: 80%

GET /color
200 OK
цвет не задан
```

Имя настройки это путь: **раздел**, двоеточие, поле. В файле `appsettings.json` то же самое выглядит так:

```json
{
  "Generator": { "Limit": 80, "Name": "Полярный" }
}
```

Источники накладываются по порядку, и **последний побеждает**: `appsettings.json`, потом `appsettings.Development.json`, потом переменные окружения, потом командная строка. Так сервер меняет один предел, не трогая файл.

```quiz asp-q-091
В `appsettings.json` предел 80. На сервере задана переменная окружения `Generator__Limit=60`. Что прочитает программа?
- [x] 60: переменные окружения читаются позже и побеждают
- [ ] 80: файл главнее
- [ ] Ошибку: настройка задана дважды
> В именах переменных двоеточие заменяют двумя подчёркиваниями.
```

## Настройки одним классом

Строки вроде `"Generator:Limit"` легко написать с опечаткой. Раздел превращают в класс, и дальше работает компилятор. Это называется **options**.

```aspnet run
using Microsoft.Extensions.Options;

var builder = WebApplication.CreateBuilder(args);
builder.Configuration["Generator:Limit"] = "80";
builder.Services.Configure<GeneratorOptions>(builder.Configuration.GetSection("Generator"));
var app = builder.Build();

app.MapGet("/check/{load:int}", (int load, IOptions<GeneratorOptions> options) =>
    load <= options.Value.Limit ? "Держим" : "Сбросить нагрузку");

app.Run();

class GeneratorOptions
{
    public int Limit { get; set; } = 50;
}
---
GET /check/70
GET /check/95
```

```text output
GET /check/70
200 OK
Держим

GET /check/95
200 OK
Сбросить нагрузку
```

Служба просит `IOptions<GeneratorOptions>` и получает готовый объект с числом, а не строкой.

## Упасть сразу

Забытую настройку лучше заметить при запуске, а не ночью на первом запросе.

```aspnet run crash
using System.ComponentModel.DataAnnotations;

var builder = WebApplication.CreateBuilder(args);
builder.Configuration["Generator:Limit"] = "800";
builder.Services.AddOptions<GeneratorOptions>()
    .BindConfiguration("Generator")
    .ValidateDataAnnotations()
    .ValidateOnStart();
var app = builder.Build();
app.Run();

class GeneratorOptions
{
    [Range(1, 100)]
    public int Limit { get; set; }
}
---
GET /
```

Предел 800 процентов не прошёл проверку, и сервер **не включился**. Громко, зато сразу и с понятной причиной.

```fill asp-q-092
Настройки должны проверяться при запуске, а не при первом обращении. Что дописать?
---
builder.Services.AddOptions<GeneratorOptions>()
    .BindConfiguration("Generator")
    .ValidateDataAnnotations()
    .[[ValidateOnStart()|Configure()]];
> Без `ValidateOnStart` проверка ждёт первого, кто попросит настройки.
```

```compare aspnet
int limit = config.GetValue<int>("Generator:Limit");
=== express
const limit = Number(process.env.GENERATOR_LIMIT ?? 80);
> Переменные окружения тоже читаются, но источников больше, и значение приходит нужного типа.
=== fastapi
class Settings(BaseSettings):
    generator_limit: int = 5
> Переменная `GENERATOR_LIMIT` сама станет числом. Файл JSON для этого не нужен.
=== django
from django.conf import settings
limit = settings.GENERATOR_LIMIT
> Вместо файла `settings.py` с кодом тут данные в JSON и переменных, а код только читает их.
=== spring
@Value("${generator.limit}") int limit;
> `appsettings.json` это `application.yml`, а класс настроек это `@ConfigurationProperties`.
```

```work
Секретам не место в файле
Пароль от базы в `appsettings.json` однажды уедет в Git вместе с файлом, и достать его оттуда уже нельзя, только менять. На своём компьютере секреты хранит `dotnet user-secrets`, на сервере переменные окружения или хранилище секретов. Код при этом один и тот же: он читает `config["Db:Password"]` и не знает, откуда пришло значение.
```

## Что запомнить

- Источники накладываются, последний побеждает.
- Раздел настроек превращают в класс.
- `ValidateOnStart` не даст запуститься с плохими настройками.
