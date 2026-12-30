# Данные из запроса

Запрос несёт данные в трёх местах: после знака `?`, в **заголовках** и в **теле**. Функция просит то, что ей нужно, а достаёт сам ASP.NET Core. Это называется **binding**, связывание.

## Архив Горизонта

Зоя принимает заявки на груз по радио. «Тимур. Нет, не тигр. Тимур!» В журнале уже есть заявка от тигра. Груз: ящик гаек, получатель неизвестен.

## После знака вопроса

```aspnet run
var app = WebApplication.CreateBuilder(args).Build();

app.MapGet("/search", (string from, string? to, int limit = 10) =>
    $"Из {from} в {to ?? "любую сторону"}, не больше {limit}");

app.Run();
---
GET /search?from=Порт&to=Маяк&limit=3
GET /search?from=Порт
GET /search
```

```text output
GET /search?from=Порт&to=Маяк&limit=3
200 OK
Из Порт в Маяк, не больше 3

GET /search?from=Порт
200 OK
Из Порт в любую сторону, не больше 10

GET /search
400 Bad Request
```

Параметра `from` в адресе маршрута нет, значит искать его надо в **строке запроса**, после `?`.

Тип решает, обязателен ли он. `string` обязателен: без него ответ **400**. `string?` может отсутствовать. У `limit` есть значение по умолчанию.

```quiz asp-q-031
Функция `(int page, string? sort)`. Пришёл `GET /list?sort=name`. Что ответит сервер?
- [x] 400: страница обязательна
- [ ] Возьмёт `page` равным 0
- [ ] 404: нет такого адреса
> `int` без вопросика и без значения по умолчанию обязателен. Нужен необязательный, пиши `int?` или `int page = 1`.
```

## Тело запроса

Создают что-то обычно через `POST`, а данные кладут в **тело** в виде JSON. Класс или `record` в параметрах означает «собери меня из тела».

```aspnet run
var app = WebApplication.CreateBuilder(args).Build();

app.MapPost("/cargo", (Cargo cargo) =>
    $"Принято: {cargo.Name}, {cargo.Weight} кг, срочно: {cargo.Urgent}");

app.Run();

record Cargo(string Name, int Weight, bool Urgent = false);
---
POST /cargo
{"name": "Гайки", "weight": 40, "urgent": true}

POST /cargo
{"name": "Чай", "weight": 2}

POST /cargo
{"name": "Чай", "weight": "много"}
```

```text output
POST /cargo
200 OK
Принято: Гайки, 40 кг, срочно: True

POST /cargo
200 OK
Принято: Чай, 2 кг, срочно: False

POST /cargo
400 Bad Request
```

Имена полей сошлись, хотя регистр разный. Пропущенное `urgent` взяло значение по умолчанию. А вес «много» в `int` не помещается, и сервер вернул 400 до твоего кода.

## Заголовок и всё вместе

Откуда брать, можно сказать явно. Для этого есть атрибуты: `[FromHeader]`, `[FromQuery]`, `[FromBody]`, `[FromRoute]`.

```aspnet run
using Microsoft.AspNetCore.Mvc;

var app = WebApplication.CreateBuilder(args).Build();

app.MapPut("/cargo/{id}", (int id, bool notify, Cargo cargo,
    [FromHeader(Name = "X-Station")] string station) =>
    $"Станция {station} меняет груз {id} на {cargo.Name}, сообщить: {notify}");

app.Run();

record Cargo(string Name);
---
PUT /cargo/7?notify=true
X-Station: North
{"name": "Лампы"}
```

```text output
PUT /cargo/7?notify=true
200 OK
Станция North меняет груз 7 на Лампы, сообщить: True
```

```pairs asp-q-032
Откуда придёт значение? Маршрут `/cargo/{id}`, метод `PUT`
int id = из пути адреса
bool notify = из строки запроса после «?»
Cargo cargo = из тела запроса
[FromHeader] string station = из заголовка
> Простой тип есть в маршруте, значит путь, нет, значит строка запроса. Сложный тип берут из тела.
```

```compare aspnet
app.MapPost("/cargo", (Cargo cargo, int limit) => cargo.Name);
=== express
app.use(express.json());
app.post('/cargo', (req, res) => res.send(req.body.name));
> Подключать разбор JSON не надо. И приходит не «какой-то объект», а `Cargo`: неверный вес отсеется раньше функции.
=== fastapi
@app.post("/cargo")
def cargo(cargo: Cargo, limit: int): return cargo.name
> Почти слово в слово: модель берётся из тела, простой тип из строки запроса.
=== django
def cargo(request):
    data = json.loads(request.body)
    return HttpResponse(data["name"])
> Разбирать тело руками не придётся: опиши `record`, и он заполнится сам.
=== spring
@PostMapping("/cargo")
String add(@RequestBody Cargo cargo, @RequestParam int limit) { return cargo.name(); }
> Аннотации обычно не нужны: сложный тип берётся из тела, простой из строки запроса.
```

```work
Сверяй с тем, что пришло на самом деле
Самая частая загадка в первые недели: «поле всегда пустое». Почти всегда виноваты имена: в JSON `cargoName`, а в классе `Name`. Открой вкладку Network, посмотри на настоящее тело запроса и сравни по буквам. Второй виновник это забытый заголовок `Content-Type: application/json`: без него сервер ответит 415.
```

## Что запомнить

- Простой тип ищут в пути и после `?`, сложный в теле.
- `string` обязателен, `string?` нет.
- Неподходящие данные дают 400 без твоего кода.
