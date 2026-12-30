# Полный набор действий

Почти любое API умеет четыре вещи: **создать, прочитать, изменить, удалить**. По-английски Create, Read, Update, Delete, сокращённо **CRUD**. Соберём его целиком.

## Архив Горизонта

Меню «Кофейни у путей» Сэм пишет мелом. Какао подорожало, стёр, написал, чихнул, и нет половины меню. «Мне бы доску, которая помнит», говорит Сэм в меловом облаке.

## Пять адресов

```diagram
Приложение <actor> | хочет меню | клиент
/menu <step> | GET список, POST новое | вся коллекция
/menu/2 <step> | GET, PUT, DELETE | одно блюдо
Меню <data> | словарь в памяти | данные
---
Приложение -> /menu: коллекция
Приложение -> /menu/2: одна вещь
/menu -> Меню: читает и добавляет
/menu/2 -> Меню: меняет и удаляет
---
1. Приложение > /menu: POST, создать какао
2. /menu > Меню: сохранить под новым номером
3. Приложение > /menu/2: PUT, новая цена
4. /menu/2 > Меню: заменить запись
> Коллекция это один адрес, вещь в ней это тот же адрес с номером. Что делать, говорит метод.
```

## Целиком

```aspnet run
var app = WebApplication.CreateBuilder(args).Build();

Dictionary<int, Dish> menu = new() { [1] = new(1, "Чай", 30) };
int lastId = 1;

app.MapGet("/menu", () => menu.Values);

app.MapGet("/menu/{id}", (int id) =>
    menu.TryGetValue(id, out Dish? dish) ? Results.Ok(dish) : Results.NotFound());

app.MapPost("/menu", (NewDish input) =>
{
    Dish dish = new(++lastId, input.Name, input.Price);
    menu[dish.Id] = dish;
    return Results.Created($"/menu/{dish.Id}", dish);
});

app.MapPut("/menu/{id}", (int id, NewDish input) =>
{
    if (!menu.ContainsKey(id)) return Results.NotFound();
    menu[id] = new(id, input.Name, input.Price);
    return Results.NoContent();
});

app.MapDelete("/menu/{id}", (int id) => menu.Remove(id) ? Results.NoContent() : Results.NotFound());

app.Run();

record Dish(int Id, string Name, int Price);
record NewDish(string Name, int Price);
---
POST /menu
{"name": "Какао", "price": 60}

PUT /menu/2
{"name": "Какао", "price": 65}

GET /menu
DELETE /menu/1
GET /menu/1
```

```text output
POST /menu
201 Created
Location: /menu/2
{"id":2,"name":"Какао","price":60}

PUT /menu/2
204 No Content

GET /menu
200 OK
[{"id":1,"name":"Чай","price":30},{"id":2,"name":"Какао","price":65}]

DELETE /menu/1
204 No Content

GET /menu/1
404 Not Found
```

Номер выдаёт **сервер**, поэтому у нового блюда отдельный тип `NewDish` без `Id`. Иначе кто-нибудь пришлёт свой номер и затрёт чужое.

```quiz asp-q-051
Почему `POST` принимает `NewDish`, а не `Dish`?
- [x] Номер назначает сервер, приложению его присылать незачем
- [ ] `Dish` нельзя прочитать из JSON
- [ ] Так запрос быстрее
> На входе только то, что разрешено прислать. Этот приём ещё вернётся под именем DTO.
```

## Повторить без страха

Сеть обрывается, и приложение повторяет запрос. Что будет?

```aspnet run
var app = WebApplication.CreateBuilder(args).Build();

List<string> orders = [];
string table = "свободен";

app.MapPost("/orders", (Order order) => { orders.Add(order.Name); return $"Заказов: {orders.Count}"; });
app.MapPut("/table", (Order order) => { table = order.Name; return $"Столик: {table}"; });

app.Run();

record Order(string Name);
---
POST /orders
{"name": "Какао"}
POST /orders
{"name": "Какао"}
PUT /table
{"name": "Мира"}
PUT /table
{"name": "Мира"}
```

```text output
POST /orders
200 OK
Заказов: 1

POST /orders
200 OK
Заказов: 2

PUT /table
200 OK
Столик: Мира

PUT /table
200 OK
Столик: Мира
```

Два `POST` дали два какао. Два `PUT` оставили столик за Мирой, как и один. Такое свойство называют **идемпотентностью**: повтор ничего не портит. У `GET`, `PUT` и `DELETE` оно есть, у `POST` нет.

```quiz asp-q-052
Кнопку «Оплатить» нажали дважды, ушло два `POST /payments`. Чем это грозит?
- [x] Двумя платежами: `POST` не идемпотентен
- [ ] Ничем, второй запрос сервер отбросит
- [ ] Ошибкой 404
> Поэтому к платежам добавляют ключ операции: сервер видит знакомый ключ и возвращает прежний ответ.
```

```compare aspnet
app.MapDelete("/menu/{id}", (int id) =>
    menu.Remove(id) ? Results.NoContent() : Results.NotFound());
=== express
app.delete('/menu/:id', (req, res) =>
  res.sendStatus(menu.delete(+req.params.id) ? 204 : 404));
> Номер приходит числом, превращать его через `+` не нужно.
=== fastapi
@app.delete("/menu/{id}", status_code=204)
def delete(id: int):
    if menu.pop(id, None) is None: raise HTTPException(404)
> Те же пять адресов. Частичную правку собирают через `model_dump(exclude_unset=True)`.
=== django
class MenuViewSet(viewsets.ModelViewSet):
    queryset = Dish.objects.all()
    serializer_class = DishSerializer
> Django REST Framework делает пять адресов одним классом. Здесь их пишут явно, зато видно каждый ответ.
=== spring
@DeleteMapping("/menu/{id}")
ResponseEntity<Void> remove(@PathVariable int id) {
  return menu.remove(id) != null ? noContent().build() : notFound().build();
}
> Логика та же, а словарь в памяти работает и там, и тут только до перезапуска.
```

```work
Память забывает
Словарь живёт, пока работает программа: перезапуск, и меню пустое. А ещё запросы приходят одновременно, и два потока сломают обычный `Dictionary`. В учебном коде этого не видно. В рабочем данные лежат в базе, а для памяти берут `ConcurrentDictionary`.
```

## Что запомнить

- Коллекция `/menu`, вещь `/menu/2`, действие говорит метод.
- Номер выдаёт сервер, на вход отдельный тип.
- `PUT` и `DELETE` можно повторить, `POST` нельзя.
