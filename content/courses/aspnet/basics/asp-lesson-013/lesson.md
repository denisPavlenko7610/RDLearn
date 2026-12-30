# Проверка данных

Тип отсеял «много» вместо числа. Но `-3` болта это тоже `int`. Правила о смысле данных описывают отдельно и проверяют **до** того, как функция начнёт работать.

## Архив Горизонта

На склад пришла заявка: болты, минус три штуки, для «     ». Рен принёс на склад три своих болта и попросил расписку. Расписку выдали. На имя «     ».

## Атрибуты и AddValidation

```aspnet run
using System.ComponentModel.DataAnnotations;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddValidation();
builder.Services.AddProblemDetails();
var app = builder.Build();

app.MapPost("/orders", (Order order) => $"{order.Item}: {order.Count} шт.");

app.Run();

public record Order(
    [Required, StringLength(20, MinimumLength = 3)] string Item,
    [Range(1, 100)] int Count,
    [EmailAddress] string? Contact);
---
POST /orders
{"item": "Болт М8", "count": 12}

POST /orders
{"item": "Б", "count": -3, "contact": "рен"}
```

```text output
POST /orders
200 OK
Болт М8: 12 шт.

POST /orders
400 Bad Request
Content-Type: application/problem+json
{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1","title":"One or more validation errors occurred.","status":400,"errors":{"Item":["The field Item must be a string with a minimum length of 3 and a maximum length of 20."],"Count":["The field Count must be between 1 and 100."],"Contact":["The Contact field is not a valid e-mail address."]},"traceId":"request-2"}
```

**`AddValidation`** появился в .NET 10: теперь сервер сам проверяет правила из атрибутов и при ошибке отвечает **400**, не вызывая функцию. В `errors` лежат **все** нарушения сразу, по именам полей. Форма на странице подсветит их за один раз.

- `[Required]`: значение обязано быть, пустая строка не считается.
- `[StringLength]`, `[MinLength]`: длина.
- `[Range(1, 100)]`: границы, обе входят.
- `[EmailAddress]`, `[RegularExpression]`: вид строки.

Типы с правилами делают `public`: иначе проверка их не увидит.

```quiz asp-q-131
Поле `[Range(1, 100)] int Count` в запросе пропустили. Что будет?
- [x] Ошибка: `Count` стал 0, а это меньше 1
- [ ] Всё пройдёт, проверять нечего
- [ ] Сервер подставит 1
> Пропущенное число превращается в 0. Чтобы отличить «не прислали» от «прислали ноль», берут `int?` вместе с `[Required]`.
```

## Правило между полями

Атрибут видит одно поле. Когда поля зависят друг от друга, класс проверяет себя сам: **`IValidatableObject`**.

```aspnet run
using System.ComponentModel.DataAnnotations;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddValidation();
builder.Services.AddProblemDetails();
var app = builder.Build();

app.MapPost("/trips", (Trip trip) => $"Едем с {trip.From} до {trip.To}");

app.Run();

public record Trip(int From, int To) : IValidatableObject
{
    public IEnumerable<ValidationResult> Validate(ValidationContext context)
    {
        if (To <= From)
            yield return new ValidationResult("Прибытие раньше отправления", [nameof(To)]);
    }
}
---
POST /trips
{"from": 9, "to": 12}

POST /trips
{"from": 12, "to": 9}
```

```text output
POST /trips
200 OK
Едем с 9 до 12

POST /trips
400 Bad Request
Content-Type: application/problem+json
{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1","title":"One or more validation errors occurred.","status":400,"errors":{"To":["Прибытие раньше отправления"]},"traceId":"request-2"}
```

## Не всё это проверка формы

«Такой болт кончился» атрибутом не выразить: для этого надо заглянуть на склад. Такие правила живут в службе, а ответом обычно бывает **409** или **422**.

```pairs asp-q-132
Где проверить?
Количество от 1 до 100 = атрибут [Range]
Дата конца позже начала = IValidatableObject
Товар есть на складе = служба, которая знает склад
> Чем меньше нужно знать для проверки, тем раньше её делают.
```

```compare aspnet
public record Order([Required] string Item, [Range(1, 100)] int Count);
=== express
const Order = z.object({ item: z.string().min(1), count: z.number().int().min(1).max(100) });
const result = Order.safeParse(req.body);
> Схема `zod` и тип это одно и то же объявление. Проверку не вызывают руками, она происходит до функции.
=== fastapi
class Order(BaseModel):
    item: str
    count: int = Field(ge=1, le=100)
> Включать проверку не нужно, она работает всегда. Код ошибки 422, а не 400.
=== django
class OrderSerializer(serializers.Serializer):
    item = serializers.CharField()
    count = serializers.IntegerField(min_value=1, max_value=100)
> Вместо `serializer.is_valid()` сервер сам вернёт 400 со списком ошибок.
=== spring
record Order(@NotBlank String item, @Min(1) @Max(100) int count) {}
@PostMapping("/orders") String add(@Valid @RequestBody Order order) { ... }
> Атрибуты почти те же. Отдельная пометка `@Valid` не нужна, хватает `AddValidation`.
```

```work
Проверяют дважды, и это не лишнее
Страница проверяет поля, чтобы человеку было удобно. Сервер проверяет, чтобы данные были верными: запрос можно отправить и без страницы, из терминала. Поэтому слова «на фронте уже проверено» на ревью не принимают. А тексты ошибок пишут для людей: «от 1 до 100», а не «invalid value».
```

## Что запомнить

- `AddValidation` проверяет атрибуты до функции и отвечает 400.
- Связь между полями проверяет `IValidatableObject`.
- Сервер проверяет всё, даже если страница уже проверила.
