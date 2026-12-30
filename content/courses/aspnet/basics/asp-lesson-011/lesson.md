# Группы адресов и фильтры

Адресов двадцать, начинаются одинаково, и к половине нужна одна и та же проверка. **Группа** убирает повтор в адресах, **фильтр** в проверках.

## Архив Горизонта

Правило «не есть над книгой» Иона клеила на каждую книгу. На восьмисотой кончился клей. Тогда Кай молча взял последний листок и повесил его на дверь читального зала.

## Общее начало

```aspnet run
var app = WebApplication.CreateBuilder(args).Build();

RouteGroupBuilder books = app.MapGroup("/api/books");
books.MapGet("/", () => new[] { "Лоция", "Сигналы" });
books.MapGet("/{id:int}", (int id) => $"Книга {id}");

app.Run();
---
GET /api/books
GET /api/books/7
```

```text output
GET /api/books
200 OK
["Лоция","Сигналы"]

GET /api/books/7
200 OK
Книга 7
```

**`MapGroup`** возвращает группу с общим началом адреса. Поменять `/api/books` на `/api/v2/books` теперь можно в одном месте.

Группы часто уносят в отдельный файл, чтобы `Program.cs` остался коротким.

```aspnet run
var app = WebApplication.CreateBuilder(args).Build();

app.MapBooks();
app.Run();

static class BookEndpoints
{
    public static void MapBooks(this WebApplication app)
    {
        var books = app.MapGroup("/books");
        books.MapGet("/{id:int}", GetBook);
    }

    private static string GetBook(int id) => $"Книга {id}";
}
---
GET /books/3
```

```text output
GET /books/3
200 OK
Книга 3
```

Вместо функции на месте передали имя метода. Так читать легче, и метод можно проверить тестом.

## Фильтр

**Фильтр** работает вокруг функции, когда параметры уже прочитаны.

```aspnet run
var app = WebApplication.CreateBuilder(args).Build();

var books = app.MapGroup("/books").AddEndpointFilter(async (context, next) =>
{
    int id = context.GetArgument<int>(0);
    if (id <= 0) return Results.BadRequest($"Номер {id} не бывает");
    return await next(context);
});

books.MapGet("/{id:int}", (int id) => $"Книга {id}");
books.MapDelete("/{id:int}", (int id) => $"Книга {id} списана");

app.Run();
---
GET /books/4
GET /books/-2
DELETE /books/0
```

```text output
GET /books/4
200 OK
Книга 4

GET /books/-2
400 Bad Request
"Номер -2 не бывает"

DELETE /books/0
400 Bad Request
"Номер 0 не бывает"
```

Фильтр висит на группе и действует на оба адреса. Функции остались без проверок и делают своё.

```pairs asp-q-111
Что выбрать?
Записать каждый запрос приложения = middleware
Проверить номер книги у пяти адресов = фильтр на группе
Дать адресам общее начало = MapGroup
> Middleware видит только «сырой» запрос. Фильтр видит уже готовые параметры функции.
```

```quiz asp-q-112
Фильтр не вызвал `next`. Что будет?
- [x] Функция не выполнится, ответом станет то, что вернул фильтр
- [ ] Функция выполнится, но без параметров
- [ ] Сервер вернёт 500
> Как и в middleware: не позвали следующего, значит путь закончился здесь.
```

```compare aspnet
var books = app.MapGroup("/books").AddEndpointFilter(CheckId);
books.MapGet("/{id:int}", GetBook);
=== express
const books = express.Router();
books.get('/:id', checkId, getBook);
app.use('/books', books);
> `Router` это группа. Проверку вешают сразу на всю группу, а не на каждый адрес.
=== fastapi
books = APIRouter(prefix="/books", dependencies=[Depends(check_id)])
app.include_router(books)
> `APIRouter` это группа, а общая зависимость играет роль фильтра.
=== django
urlpatterns = [path("books/", include("books.urls"))]
@check_id
def get_book(request, id): ...
> `include` это `MapGroup`, а декоратор это фильтр.
=== spring
@RestController @RequestMapping("/books")
class BookController { @GetMapping("/{id}") String get(@PathVariable int id) { ... } }
> Общее начало даёт группа, а не класс. Роль перехватчика играет фильтр.
```

```work
Когда группа становится проектом
Удобный порядок для среднего API: папка на каждую тему, а в ней файл с методом `MapBooks`, службы и типы запросов. Человек, который чинит книги, открывает одну папку, а не пять слоёв. На группу же вешают вход, ограничение частоты и описание для документации: `books.RequireAuthorization()` закроет сразу всё.
```

## Что запомнить

- `MapGroup` даёт общее начало адреса.
- Фильтр видит готовые параметры, middleware сырой запрос.
- Правило на группе действует на все её адреса.
