# Ответы и статусы

Пустой ответ с кодом 200 обманывает: «всё хорошо, вот ничего». Программа по ту сторону читает сначала **статус**, а уже потом данные.

## Архив Горизонта

Кай спросил у архива карточку 404. Окошко открылось, оттуда выглянула пустая рука и сделала «ну вот». Иона увидела и покраснела: «Мы так больше не отвечаем».

## Results

```aspnet run
var app = WebApplication.CreateBuilder(args).Build();

Dictionary<int, string> books = new() { [1] = "Устройство депо", [2] = "Лоция" };

app.MapGet("/books/{id}", (int id) =>
    books.TryGetValue(id, out string? title)
        ? Results.Ok(new { id, title })
        : Results.NotFound());

app.Run();
---
GET /books/2
GET /books/9
```

```text output
GET /books/2
200 OK
{"id":2,"title":"Лоция"}

GET /books/9
404 Not Found
```

Класс **`Results`** собирает ответ целиком: статус, данные и заголовки.

- `Results.Ok(данные)`: **200**, вот что просили.
- `Results.Created(адрес, данные)`: **201**, создано, и вот где лежит.
- `Results.NoContent()`: **204**, сделано, рассказывать нечего.
- `Results.BadRequest(почему)`: **400**, запрос составлен неверно.
- `Results.NotFound()`: **404**, такого нет.
- `Results.Conflict(почему)`: **409**, мешает то, что уже есть.

```pairs asp-q-041
Что ответить?
Книгу добавили = 201 Created
Книгу удалили, показать нечего = 204 No Content
Книги с таким номером нет = 404 Not Found
Книга с таким номером уже есть = 409 Conflict
> Первая цифра говорит главное: 2 получилось, 4 ошибся тот, кто спросил, 5 сломался сервер.
```

## Создали: скажи где

```aspnet run
var app = WebApplication.CreateBuilder(args).Build();

Dictionary<int, string> books = new() { [1] = "Устройство депо" };

app.MapPost("/books", (Book book) =>
{
    if (book.Title.Length == 0) return Results.BadRequest("Нужно название");
    if (!books.TryAdd(book.Id, book.Title)) return Results.Conflict($"Номер {book.Id} занят");
    return Results.Created($"/books/{book.Id}", book);
});

app.Run();

record Book(int Id, string Title);
---
POST /books
{"id": 2, "title": "Лоция"}

POST /books
{"id": 1, "title": "Лоция"}

POST /books
{"id": 3, "title": ""}
```

```text output
POST /books
201 Created
Location: /books/2
{"id":2,"title":"Лоция"}

POST /books
409 Conflict
"Номер 1 занят"

POST /books
400 Bad Request
"Нужно название"
```

У ответа 201 есть заголовок **`Location`**: адрес новой вещи. По нему приложение сразу её откроет.

```quiz asp-q-042
Удалили книгу, показывать нечего. Какой ответ честнее?
- [x] `Results.NoContent()`
- [ ] `Results.Ok("")`
- [ ] `Results.NotFound()`
> 204 значит «сделано, тела нет». 200 с пустой строкой заставит гадать, а 404 соврёт.
```

## Типы вместо обещаний

`Results.Ok(...)` прячет, что внутри. **`TypedResults`** говорит об этом компилятору.

```aspnet run
using Microsoft.AspNetCore.Http.HttpResults;

var app = WebApplication.CreateBuilder(args).Build();

app.MapGet("/books/{id}", Results<Ok<Book>, NotFound> (int id) =>
    id == 1 ? TypedResults.Ok(new Book(1, "Лоция")) : TypedResults.NotFound());

app.Run();

record Book(int Id, string Title);
---
GET /books/1
GET /books/2
```

```text output
GET /books/1
200 OK
{"id":1,"title":"Лоция"}

GET /books/2
404 Not Found
```

Запись `Results<Ok<Book>, NotFound>` читается так: либо 200 с книгой, либо 404. Вернёшь что-то третье, и код не соберётся. Эти же типы попадут в описание API, которое читают другие программы.

```compare aspnet
return Results.Created($"/books/{book.Id}", book);
=== express
res.status(201).location(`/books/${book.id}`).json(book);
> Ответ возвращают, а не отправляют. Забыть `return` и ответить дважды не получится.
=== fastapi
@app.post("/books", status_code=201)
def create(book: Book, response: Response):
    response.headers["Location"] = f"/books/{book.id}"
> Код удачи пишут в декораторе, а ошибку бросают: `raise HTTPException(404)`.
=== django
return JsonResponse(book, status=201, headers={"Location": f"/books/{id}"})
> У каждого статуса своя функция, поэтому числа в коде почти не встретишь.
=== spring
return ResponseEntity.created(URI.create("/books/" + id)).body(book);
> `Results` это тот же `ResponseEntity`, только короче.
```

```work
Статус читают не люди
По статусам считают тревоги: выросла доля пятисотых, дежурному звонят ночью. Поэтому ответ `200` с текстом «ошибка» внутри прячет поломку от всех, кто за ней следит. И наоборот: 500 на опечатку пользователя поднимет дежурного зря. Выбирай статус так, будто от него зависит чей-то сон.
```

## Что запомнить

- Сначала статус, потом данные.
- 201 вместе с `Location`, 204 без тела, 404 когда нет, 409 когда занято.
- `TypedResults` проверяет ответы компилятором.
