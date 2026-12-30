# Адреса, которые можно угадать

API это дверь в программу для других программ. Хорошую дверь открывают не глядя. Поэтому начинают не с кода, а с имён: какие **вещи** есть в системе и какие у них адреса.

## Архив Горизонта

Кай нумеровал двери в порядке вдохновения. За дверью `getStuff2` был чай, за `doIt` пожарный шланг. На второй день кто-то захотел чаю. На третий день мебель сушили.

## Вещи, а не действия

**Ресурс** это вещь: заказ, гость, комната. У списка один адрес, у одной вещи другой.

```pairs ad-q-011
Хочу и куда иду
все заказы = /orders
заказ номер 7 = /orders/7
блюда в заказе 7 = /orders/7/items
заказы гостя 3 = /orders?guest=3
> Коллекция во множественном числе, дальше номер. Отбор уходит в параметры после `?`, а не в новый адрес.
```

```javascript run
const orders = [{ id: 7, guest: 3 }, { id: 8, guest: 5 }];

function get(path) {
    const [, collection, id] = path.split('/');
    if (collection !== 'orders') return { status: 404 };
    if (id === undefined) return { status: 200, body: orders };
    const order = orders.find(one => one.id === Number(id));
    return order ? { status: 200, body: order } : { status: 404 };
}

console.log(JSON.stringify(get('/orders')));
console.log(JSON.stringify(get('/orders/7')));
console.log(JSON.stringify(get('/orders/99')));
```

```text output
{"status":200,"body":[{"id":7,"guest":3},{"id":8,"guest":5}]}
{"status":200,"body":{"id":7,"guest":3}}
{"status":404}
```

```bug ad-q-012
Один человек писал утром, другой после обеда. Какой адрес выбивается?
---
GET  /orders
GET  /orders/7
POST /createNewOrder <-
GET  /guests/3
> Действие уже сказано словом `POST`. Правильно `POST /orders`: положи новый заказ в коллекцию.
```

## Когда действие не помещается

Отменить заказ, повторить оплату, опубликовать статью. Есть два честных способа.

- Поменять поле: `PATCH /orders/7` с телом `{"status": "cancelled"}`.
- Завести вещь: `POST /orders/7/refunds`. Возврат это тоже вещь, у него есть номер, сумма и дата.

```quiz ad-q-013
Покупателю вернули часть денег, потом ещё часть. Какой адрес подойдёт?
- [ ] `POST /refundOrder?id=7`
- [x] `POST /orders/7/refunds`
- [ ] `PATCH /orders/7` с полем `refunded: true`
> Возвратов два, и у каждого своя сумма. Одно поле `true` такое не запомнит, а коллекция запомнит.
```

```compare express
app.get('/orders/:id', (request, response) => response.json(find(request.params.id)));
=== aspnet
app.MapGet("/orders/{id:int}", (int id) => Results.Ok(Find(id)));
> Ограничение `:int` само вернёт 404 на `/orders/abc`.
=== fastapi
@app.get("/orders/{id}")
def order(id: int): return find(id)
> Номер сразу число, а не строка.
=== django
path("orders/<int:id>/", views.order)
> Адреса часто кончаются косой чертой, и сервер перенаправит, если её забыть.
=== spring
@GetMapping("/orders/{id}") Order order(@PathVariable long id) { return find(id); }
> Адрес пишут прямо над методом.
```

```work
Адрес живёт дольше кода
Код перепишут три раза, а адрес останется: его уже вписали в мобильное приложение, в чужую программу и в чью-то закладку. Поэтому имена обсуждают до кода, вслух, с теми, кто будет ими пользоваться. Пятнадцать минут разговора дешевле, чем год жить с `/getStuff2`.
```

## Что запомнить

- Адрес называет вещь, метод называет действие.
- Коллекция во множественном числе, потом номер.
- Отбор живёт в параметрах.
