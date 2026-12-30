# ActionResult и проверка сама собой

Действие может вернуть строку или объект, и это всегда 200. А если записи нет? Нужен тип, который умеет и то и другое.

## Архив Горизонта

Вере приносят рапорты: без даты, без номера, один на салфетке. Мира ставит у входа приёмное окно. Оно возвращает рапорт сразу, с пометкой «нет даты». Салфетку приняли: на ней дата была.

## Данные или статус

```aspnet run
using Microsoft.AspNetCore.Mvc;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();
var app = builder.Build();
app.MapControllers();
app.Run();

public record Report(int Id, string Text);

[ApiController, Route("reports")]
public class ReportsController : ControllerBase
{
    private static readonly List<Report> _reports = [new(1, "Насос гудит")];

    [HttpGet("{id:int}")]
    public ActionResult<Report> Get(int id)
    {
        Report? report = _reports.Find(item => item.Id == id);
        if (report is null) return NotFound();
        return report;
    }

    [HttpPost]
    public ActionResult<Report> Add(Report report)
    {
        _reports.Add(report);
        return CreatedAtAction(nameof(Get), new { id = report.Id }, report);
    }
}
---
GET /reports/1
GET /reports/5
POST /reports
{"id": 2, "text": "Лифт задумался"}
```

```text output
GET /reports/1
200 OK
{"id":1,"text":"Насос гудит"}

GET /reports/5
404 Not Found
Content-Type: application/problem+json; charset=utf-8
{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.5","title":"Not Found","status":404,"traceId":"request-2"}

POST /reports
201 Created
Location: http://localhost/reports/2
{"id":2,"text":"Лифт задумался"}
```

**`ActionResult<Report>`** значит «либо рапорт, либо статус». Методы `NotFound()`, `BadRequest()`, `NoContent()`, `Conflict()` дал базовый класс `ControllerBase`.

`CreatedAtAction` сам построил адрес из имени действия. Переименуют маршрут, и `Location` не соврёт.

```quiz asp-q-181
Чем `ActionResult<Report>` лучше простого `IActionResult`?
- [x] Видно, какие данные вернутся, и описание API их узнает
- [ ] Он быстрее
- [ ] `IActionResult` не умеет 404
> `IActionResult` тоже работает, но прячет тип. Без данных, например для 204, хватает и его.
```

## Проверка без единой строки

Атрибут **`[ApiController]`** проверяет данные сам: нарушены правила, действие не выполнится, ответ 400 готов.

```aspnet run
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();
var app = builder.Build();
app.MapControllers();
app.Run();

public class NewReport
{
    [Required(ErrorMessage = "Нужен текст")]
    [MinLength(5, ErrorMessage = "Хотя бы пять букв")]
    public string Text { get; set; } = "";

    [Range(1, 3, ErrorMessage = "Важность от 1 до 3")]
    public int Level { get; set; }
}

[ApiController, Route("reports")]
public class ReportsController : ControllerBase
{
    [HttpPost]
    public string Add(NewReport report) => $"Принят, важность {report.Level}";
}
---
POST /reports
{"text": "Насос гудит", "level": 2}

POST /reports
{"text": "Ой", "level": 9}
```

```text output
POST /reports
200 OK
Принят, важность 2

POST /reports
400 Bad Request
Content-Type: application/problem+json; charset=utf-8
{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1","title":"One or more validation errors occurred.","status":400,"errors":{"Text":["Хотя бы пять букв"],"Level":["Важность от 1 до 3"]},"traceId":"request-2"}
```

`ErrorMessage` задаёт свой текст. Правила те же, что в Minimal API, только `AddValidation` здесь не нужен.

```fill asp-q-182
Действие должно вернуть 404, если рапорта нет. Что дописать?
---
if (report is null) return [[NotFound()|null]];
> `return null` дал бы ответ 204 «пусто», и приложение решило бы, что всё в порядке.
```

```compare aspnet
if (report is null) return NotFound();
return report;
=== express
if (!report) return res.sendStatus(404);
res.json(report);
> `return` тут не украшение: ответ это значение, которое вернул метод.
=== fastapi
if report is None: raise HTTPException(404)
return report
> Вместо `return NotFound()` исключение, а тип результата остаётся чистым: `-> Report`.
=== django
report = get_object_or_404(Report, pk=id)
return Response(ReportSerializer(report).data)
> Готового `get_object_or_404` нет, пишут явную проверку.
=== spring
return reports.findById(id).map(ResponseEntity::ok).orElse(notFound().build());
> `ActionResult<Report>` это `ResponseEntity<Report>`, но рапорт можно вернуть и без обёртки.
```

```work
Один вид ошибок на всю команду
Приложению неудобно, когда проверка отвечает одним образом, а код другим: `{"error": "..."}` против Problem Details. Поэтому и свои ошибки возвращают в стандартном виде: `return Problem(title: "Рапорт закрыт", statusCode: 409)`. Тогда на странице хватает одной функции для показа любых ошибок.
```

## Что запомнить

- `ActionResult<T>` это данные или статус.
- `[ApiController]` сам отвечает 400 на неверные данные.
- `CreatedAtAction` строит адрес новой вещи.
