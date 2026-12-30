# Контроллеры

Кроме `MapGet` в ASP.NET Core есть второй способ, старше и строже: **контроллеры**. В половине вакансий код написан именно так, поэтому уметь надо оба.

## Архив Горизонта

Пульт управления Кая разросся: провода от лифтов, насосов и света лежат вперемешку. Кай потянул за синий и выключил музыку в кофейне. Сэм вышел с чашкой и долгим взглядом. Кай пошёл собирать шкафы: каждому делу свой.

## Класс вместо россыпи

```aspnet run
using Microsoft.AspNetCore.Mvc;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();
var app = builder.Build();
app.MapControllers();
app.Run();

[ApiController]
[Route("api/[controller]")]
public class LiftsController : ControllerBase
{
    [HttpGet]
    public string[] GetAll() => ["Главный", "Грузовой"];

    [HttpGet("{id:int}")]
    public string Get(int id) => $"Лифт {id}";

    [HttpPost("{id:int}/stop")]
    public string Stop(int id) => $"Лифт {id} остановлен";
}
---
GET /api/lifts
GET /api/lifts/2
POST /api/lifts/2/stop
```

```text output
GET /api/lifts
200 OK
["Главный","Грузовой"]

GET /api/lifts/2
200 OK
Лифт 2

POST /api/lifts/2/stop
200 OK
Лифт 2 остановлен
```

- **`AddControllers`** и **`MapControllers`** включают поиск таких классов. Перечислять их не надо.
- **`[Route("api/[controller]")]`** задаёт общее начало. Вместо `[controller]` подставится имя класса без слова Controller.
- **`[HttpGet("{id:int}")]`** добавляет хвост адреса и метод.
- Метод контроллера называют **действием**, action.

```quiz asp-q-171
Класс `StationsController`, маршрут `[Route("[controller]")]`, метод с `[HttpGet("{id}")]`. Какой адрес?
- [x] `GET /stations/5`
- [ ] `GET /stationscontroller/5`
- [ ] `GET /5`
> Слово Controller отбрасывается, а регистр в адресе не важен.
```

## Службы через конструктор

```aspnet run
using Microsoft.AspNetCore.Mvc;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();
builder.Services.AddSingleton<LiftPark>();
var app = builder.Build();
app.MapControllers();
app.Run();

public class LiftPark
{
    public int CountMoving() => 2;
}

[ApiController, Route("lifts")]
public class LiftsController(LiftPark park) : ControllerBase
{
    [HttpGet("moving")]
    public string Moving() => $"Едут: {park.CountMoving()}";
}
---
GET /lifts/moving
```

```text output
GET /lifts/moving
200 OK
Едут: 2
```

Контроллер создаётся **заново на каждый запрос**. Поле внутри него не доживёт до следующего: хранить данные в контроллере нельзя, для этого есть службы.

```bug
Счётчик визитов всегда показывает 1. Почему?
---
public class VisitsController : ControllerBase
{
    private int _count; <-
    [HttpGet] public int Next() => ++_count;
}
> На каждый запрос новый контроллер, и поле снова ноль. Счётчик должен жить в singleton службе.
```

## Что выбрать

```pairs asp-q-172
Подбери к проекту
Маленькая служба на десять адресов = Minimal API
Большой старый проект с фильтрами и страницами = контроллеры
Новый проект, команда выбирает = Minimal API с группами
> Возможности почти сравнялись. Важнее, чтобы в проекте был один стиль, а не два.
```

```compare aspnet
[HttpGet("{id:int}")]
public string Get(int id) => $"Лифт {id}";
=== express
class LiftsController { get = (req, res) => res.send(`Лифт ${req.params.id}`); }
router.get('/:id', lifts.get);
> Маршрут написан прямо над методом, отдельного списка адресов нет.
=== fastapi
router = APIRouter(prefix="/lifts")

@router.get("/{id}")
def get(id: int): return f"Лифт {id}"
> Классов-контроллеров нет: тему собирает роутер с функциями.
=== django
class LiftViewSet(viewsets.ViewSet):
    def retrieve(self, request, pk): return Response(f"Лифт {pk}")
> Контроллер это ViewSet, а методы и адреса называют сами.
=== spring
@RestController @RequestMapping("/api/lifts")
class LiftsController { @GetMapping("/{id}") String get(@PathVariable int id) { ... } }
> Почти один в один: `[ApiController]` это `@RestController`, `[HttpGet]` это `@GetMapping`.
```

```work
Толстый контроллер
Главная болезнь: в действии двести строк, и там запросы к базе, расчёты, письма. Такой код не проверить без запуска всего сервера. Правило, которое спрашивают на собеседованиях: действие принимает запрос, зовёт одну службу и выбирает статус. Если в нём появился цикл, скорее всего, он заблудился.
```

## Что запомнить

- Адреса одной темы живут в классе с `[ApiController]`.
- Контроллер живёт один запрос, данные хранят службы.
- Действие короткое: принять, позвать службу, ответить.
