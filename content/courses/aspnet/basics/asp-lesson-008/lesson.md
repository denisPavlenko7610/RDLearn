# Сколько живёт служба

Одна служба на всё приложение или новая на каждый запрос? От ответа зависит, увидит ли один пользователь данные другого.

## Архив Горизонта

В кофейне Сэма один чайник на всех, чашка у каждого гостя своя, салфетки по одной на каждое «ой». Однажды Сэм перепутал и налил всем в одну чашку. Очередь стала короче.

## Три срока

- **Singleton**: один объект на всё приложение. Чайник.
- **Scoped**: один объект на один запрос. Чашка гостя.
- **Transient**: новый объект на каждую просьбу. Салфетка.

```aspnet run
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<Kettle>();
builder.Services.AddScoped<Cup>();
builder.Services.AddTransient<Napkin>();
var app = builder.Build();

app.MapGet("/visit", (Kettle kettle, Cup cup, Cup sameCup, Napkin first, Napkin second) =>
    $"чайник {kettle.Id}, чашка {cup.Id} и снова {sameCup.Id}, салфетки {first.Id} и {second.Id}");

app.Run();

class Kettle { static int _made; public int Id { get; } = ++_made; }
class Cup { static int _made; public int Id { get; } = ++_made; }
class Napkin { static int _made; public int Id { get; } = ++_made; }
---
GET /visit
GET /visit
```

```text output
GET /visit
200 OK
чайник 1, чашка 1 и снова 1, салфетки 1 и 2

GET /visit
200 OK
чайник 1, чашка 2 и снова 2, салфетки 3 и 4
```

Смотри на номера. Чайник везде первый. Чашка в запросе одна, даже если попросить дважды, а у следующего гостя уже другая. Салфетки все разные.

```pairs asp-q-081
Какой срок выбрать?
Общий кэш курсов валют = singleton
Подключение к базе на время запроса = scoped
Лёгкий помощник без состояния = transient
> Правило на каждый день: сомневаешься, бери scoped. Запросы не увидят данных друг друга.
```

## Чужие данные

Вот что бывает, когда чашку сделали общей.

```aspnet run
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<Basket>();
var app = builder.Build();

app.MapGet("/add/{item}", (string item, Basket basket) =>
{
    basket.Items.Add(item);
    return $"В корзине: {string.Join(", ", basket.Items)}";
});

app.Run();

class Basket { public List<string> Items { get; } = []; }
---
GET /add/tea
GET /add/cocoa
```

```text output
GET /add/tea
200 OK
В корзине: tea

GET /add/cocoa
200 OK
В корзине: tea, cocoa
```

Второй гость пришёл за какао и увидел чужой чай. С `AddScoped` у каждого запроса своя корзина. А чтобы она жила между запросами, её хранят в базе и привязывают к пользователю.

## Ловушка для scoped

Singleton живёт дольше всех. Если он возьмёт себе scoped службу, чашка первого гостя останется у чайника навсегда. ASP.NET Core умеет такое замечать.

```aspnet run crash
var builder = WebApplication.CreateBuilder(new WebApplicationOptions { EnvironmentName = "Development" });
builder.Services.AddScoped<Cup>();
builder.Services.AddSingleton<Kettle>();
var app = builder.Build();
app.Run();

class Cup;
class Kettle(Cup cup) { public Cup Kept => cup; }
---
GET /
```

Проверка включена в окружении **Development**, то есть у тебя на компьютере. «Cannot consume scoped service from singleton»: долгожителю нельзя держать короткоживущего.

```quiz asp-q-082
Singleton всё-таки нуждается в scoped службе, например раз в час читает базу. Как быть?
- [x] Взять `IServiceScopeFactory` и открывать свою область на каждое чтение
- [ ] Сделать базу singleton
- [ ] Отключить проверку
> `using var scope = factory.CreateScope()` создаёт маленький «запрос» посреди долгой работы. После неё всё закрывается само.
```

```compare aspnet
builder.Services.AddScoped<Cup>();
=== express
app.use((req, res, next) => { req.cup = new Cup(); next(); });
> Привычный приём «положить в `req`» заменяет scoped служба: создаётся один раз на запрос и убирается после него.
=== fastapi
CupDep = Annotated[Cup, Depends(get_cup)]
> Зависимость и так живёт один запрос: повторная просьба вернёт тот же объект.
=== django
def view(request):
    cup = Cup()
> В Django объект на запрос создают в самой функции. Здесь его выдаёт контейнер, и все службы запроса видят один и тот же.
=== spring
@Component @RequestScope class Cup { }
> В Spring по умолчанию всё singleton. Здесь срок называют при каждой регистрации, случайно не получится.
```

```work
Ошибка, которая видна только под нагрузкой
Singleton с обычным `List` или `Dictionary` внутри проходит все ручные проверки: запросы идут по одному. На живом сервере их сотни разом, и коллекция ломается раз в неделю, ночью. Поэтому к singleton на ревью всегда один вопрос: «Что будет, если сюда придут двое одновременно?»
```

## Что запомнить

- Singleton один на всех, scoped на запрос, transient на просьбу.
- Данные пользователя никогда не кладут в singleton.
- Долгожитель не держит короткоживущих.
