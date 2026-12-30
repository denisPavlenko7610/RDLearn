# Методы: что можно повторить

Адрес сказал, **что**. Метод говорит, **что с этим сделать**. И ещё он обещает одну важную вещь: можно ли отправить запрос снова, если ответ потерялся.

## Архив Горизонта

Рен нажал «заказать пиццу», а сеть моргнула. Он нажал ещё раз. И ещё. Пиццы приехали все, сорок две. Дежурный курьер попросил автограф. Три дня станция пахла базиликом.

## Пять слов

```pairs ad-q-021
Метод и его работа
GET = прочитать, ничего не меняя
POST = создать новое в коллекции
PUT = заменить вещь целиком
PATCH = поменять часть вещи
DELETE = убрать
> `GET` ещё и кэшируют все по дороге. Поэтому менять что-то через него нельзя: поисковый робот однажды пройдёт по ссылкам «удалить».
```

## Повторить и не испортить

Запрос **идемпотентный**, если два раза подряд дают то же, что один. «Поставь громкость 5» можно повторять сколько угодно. «Сделай громче» нельзя.

```javascript run
const room = { volume: 3 };
const orders = [];

const put = volume => { room.volume = volume; };
const post = dish => { orders.push(dish); };

for (let attempt = 0; attempt < 3; attempt++) {
    put(5);
    post('пицца');
}

console.log('громкость', room.volume);
console.log('заказов', orders.length);
```

```text output
громкость 5
заказов 3
```

```quiz ad-q-022
Клиент послал запрос и не дождался ответа. Какой запрос можно смело отправить снова?
- [ ] `POST /orders`
- [x] `DELETE /orders/7`
- [ ] `POST /orders/7/refunds`
> Удалённое остаётся удалённым, сколько ни проси. `POST` создаст ещё одну вещь. Как повторять и его, расскажет урок про ключ идемпотентности.
```

```bug ad-q-023
Гость поменял имя, и у него пропал телефон.
---
// хранится: { name: 'Кай', phone: '555' }
await fetch('/guests/3', {
    method: 'PUT', <-
    body: JSON.stringify({ name: 'Кай Второй' })
});
> `PUT` заменяет вещь целиком: не прислал телефон, значит, его больше нет. Для одного поля берут `PATCH`.
```

## Что отвечать

- `GET` вернёт 200 и вещь.
- `POST` вернёт **201** и заголовок `Location` с адресом новой вещи.
- `DELETE` вернёт **204**, тела нет.

```compare express
app.post('/orders', (request, response) => {
    const order = save(request.body);
    response.status(201).location(`/orders/${order.id}`).json(order);
});
=== aspnet
app.MapPost("/orders", (Order order) => TypedResults.Created($"/orders/{Save(order)}", order));
> `Created` сам ставит и код, и заголовок.
=== fastapi
@app.post("/orders", status_code=201)
def create(order: Order, response: Response):
    response.headers["Location"] = f"/orders/{order.id}"
    return order
> Код стоит в декораторе, заголовок кладут в `response`.
=== django
return JsonResponse(order, status=201, headers={"Location": f"/orders/{order['id']}"})
> В Django REST framework это делает готовый `CreateModelMixin`.
=== spring
return ResponseEntity.created(URI.create("/orders/" + saved.id())).body(saved);
> Адрес передают как `URI`.
```

```work
QUERY и длинный поиск
Поиск с сотней условий не лезет в адрес, а `GET` с телом многие серверы выбрасывают. Поэтому часто делают `POST /orders/search` и спокойно живут. В июне 2026 года для таких запросов вышел стандарт на метод `QUERY`, RFC 10008: читает, как `GET`, но принимает тело. Проверь, понимают ли его твой сервер и всё, что стоит перед ним.
```

## Что запомнить

- `GET` ничего не меняет, никогда.
- `GET`, `PUT` и `DELETE` можно повторять, `POST` нельзя.
- `PUT` заменяет всё, `PATCH` часть.
