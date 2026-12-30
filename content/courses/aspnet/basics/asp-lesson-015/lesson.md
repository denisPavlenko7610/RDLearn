# Страницы, поиск и порядок

Адрес `/books` работал отлично, пока книг было сорок. Их стало сорок тысяч, и телефон пассажира задумался навсегда. Длинные списки отдают **страницами**.

## Архив Горизонта

Кто-то попросил «все книги». Архив честно привёз: тележка, вторая, третья. На девятой посетитель сказал, что вообще-то искал кулинарную. Одну. Тонкую.

## Пропустить и взять

```aspnet run
var app = WebApplication.CreateBuilder(args).Build();

string[] books = [.. Enumerable.Range(1, 11).Select(number => $"Том {number:00}")];

app.MapGet("/books", (int page = 1, int size = 4) => new
{
    Items = books.Skip((page - 1) * size).Take(size),
    Page = page,
    Total = books.Length,
    Pages = (books.Length + size - 1) / size
});

app.Run();
---
GET /books
GET /books?page=3
```

```text output
GET /books
200 OK
{"items":["Том 01","Том 02","Том 03","Том 04"],"page":1,"total":11,"pages":3}

GET /books?page=3
200 OK
{"items":["Том 09","Том 10","Том 11"],"page":3,"total":11,"pages":3}
```

`Skip` пропускает прошлые страницы, `Take` берёт одну. Вместе со списком отдают **сколько всего**: без этого приложение не нарисует номера страниц.

```quiz asp-q-151
На странице 10 записей, просят `page=3`. Сколько надо пропустить?
- [x] 20
- [ ] 30
- [ ] 3
> `(3 - 1) * 10`. Первая страница не пропускает ничего.
```

## Всегда одинаковый порядок

Перед `Skip` нужна сортировка, и **полная**: если цены равны, порядок должен решать ещё кто-то. Иначе одна книга покажется дважды, а другая ни разу.

```aspnet run
var app = WebApplication.CreateBuilder(args).Build();

Book[] books = [new(1, "Лоция", 300), new(2, "Азбука", 120), new(3, "Рельсы", 300), new(4, "Маяки", 90)];

app.MapGet("/books", (string? search, string sort = "title") =>
{
    IEnumerable<Book> found = books;
    if (!string.IsNullOrWhiteSpace(search))
        found = found.Where(b => b.Title.Contains(search, StringComparison.OrdinalIgnoreCase));

    IOrderedEnumerable<Book> ordered = sort switch
    {
        "price" => found.OrderBy(b => b.Price),
        "-price" => found.OrderByDescending(b => b.Price),
        _ => found.OrderBy(b => b.Title)
    };
    return ordered.ThenBy(b => b.Id);
});

app.Run();

record Book(int Id, string Title, int Price);
---
GET /books?sort=-price
GET /books?search=а
```

```text output
GET /books?sort=-price
200 OK
[{"id":1,"title":"Лоция","price":300},{"id":3,"title":"Рельсы","price":300},{"id":2,"title":"Азбука","price":120},{"id":4,"title":"Маяки","price":90}]

GET /books?search=а
200 OK
[{"id":2,"title":"Азбука","price":120},{"id":4,"title":"Маяки","price":90}]
```

Условия добавляются по одному, только когда их прислали. `ThenBy(b => b.Id)` ставит точку в любом споре.

```bug
Пользователи жалуются: на второй странице повторяются книги с первой. Где причина?
---
var page2 = books
    .OrderBy(b => b.Price) <-
    .Skip(20)
    .Take(20);
> У многих книг цена одинаковая, и порядок между ними база не обещает. Нужен ещё `ThenBy(b => b.Id)`.
```

## Предел для любопытных

Попросят `size=1000000`, и страницы потеряют смысл. Верхнюю границу ставят всегда.

```aspnet run
var app = WebApplication.CreateBuilder(args).Build();

app.MapGet("/books", ([AsParameters] PageQuery query) => $"пропустить {query.Skip}, взять {query.Take}");

app.Run();

record PageQuery(int Page = 1, int Size = 20)
{
    public int Take => Math.Clamp(Size, 1, 50);
    public int Skip => (Math.Max(Page, 1) - 1) * Take;
}
---
GET /books?page=3
GET /books?page=2&size=1000000
GET /books?page=-5
```

```text output
GET /books?page=3
200 OK
пропустить 40, взять 20

GET /books?page=2&size=1000000
200 OK
пропустить 50, взять 50

GET /books?page=-5
200 OK
пропустить 0, взять 20
```

Атрибут **`[AsParameters]`** собирает параметры запроса в один объект. Правила страниц теперь в одном месте, и ими пользуются все списки.

```compare aspnet
books.OrderBy(b => b.Id).Skip((page - 1) * size).Take(size)
=== express
books.toSorted((a, b) => a.id - b.id).slice((page - 1) * size, page * size)
> `Skip` и `Take` заменяют `slice`. С базой данных они превратятся в `OFFSET` и `LIMIT`.
=== fastapi
select(Book).order_by(Book.id).offset((page - 1) * size).limit(size)
> Та же формула, только запрос пишут на SQLAlchemy.
=== django
Paginator(Book.objects.order_by("id"), size).page(page)
> Готового `Paginator` нет, зато формула короткая и видна целиком.
=== spring
repository.findAll(PageRequest.of(page - 1, size, Sort.by("id")))
> В Spring страницы считают с нуля, здесь номер выбираешь сам. Людям привычнее с единицы.
```

```work
Когда страниц миллион
Пропуск ста тысяч строк тоже работа: база их честно отсчитывает. В бесконечных лентах вместо номера передают последний показанный `id`: «дай двадцать после 5381». Это называется курсор. Он быстрый на любой глубине и не сбивается, когда сверху добавляют новое. Зато на «страницу 17» так не прыгнешь.
```

## Что запомнить

- Страница это `Skip` и `Take` после полной сортировки.
- Вместе со списком отдают общее количество.
- Размер страницы ограничивают сверху.
