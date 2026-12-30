# Метро, лифт и плохая связь

У тебя на столе связь отличная. У человека метро, лифт и чужой Wi-Fi. Запрос ушёл, ответа нет. Дошёл он или нет? Страница не знает, и это главная трудность.

## Архив Горизонта

Рен заказал один двигатель. Ответа не было, он заказал ещё раз. И ещё. В ангаре теперь три двигателя, а связь, как выяснилось, терялась только на обратном пути.

## Повтор с паузой

```html run
<button>Узнать погоду</button>
<p></p>

<script type="module">
    const pause = ms => new Promise(done => setTimeout(done, ms));

    async function fetchWithRetry(url, options = {}, tries = 4) {
        for (let attempt = 1; ; attempt++) {
            try {
                const response = await fetch(url, {...options, signal: AbortSignal.timeout(1000)});
                if (response.status < 500 || attempt === tries) return response;
            } catch (error) {
                if (attempt === tries) throw error;
            }
            await pause(200 * 2 ** attempt + Math.random() * 100);
        }
    }

    document.querySelector('button').onclick = async () => {
        document.querySelector('p').textContent = 'Спрашиваю…';
        const response = await fetchWithRetry('/api/weather');
        document.querySelector('p').textContent = (await response.json()).sky;
    };
</script>
<!-- server.js -->
const wait = ms => new Promise(done => setTimeout(done, ms));
let count = 0;

export default async function () {
    count++;
    if (count % 4 === 1) return Response.error();
    if (count % 4 === 2) return Response.json({}, {status: 503});
    if (count % 4 === 3) await wait(3000);
    return Response.json({sky: 'ясно'});
}
```

В списке запросов видны три разные беды: нет связи, `503` и молчание. Каждая следующая пауза вдвое длиннее. Случайная добавка разводит тысячи страниц по времени, чтобы они не ударили в сервер разом.

**`AbortSignal.timeout`** обрывает слишком долгое ожидание. Сам `fetch` готов ждать минутами.

```quiz fs-q-141
Сервер ответил `400`. Повторять?
- [ ] Да, вдруг пройдёт
- [x] Нет: тот же запрос получит тот же отказ
- [ ] Да, но с паузой
> Коды `4xx` говорят об ошибке в самом запросе. Исключение `429`: подожди столько, сколько сказано в `Retry-After`.
```

## Ключ идемпотентности

`GET` повторять безопасно. А `POST` заказа? Дадим заказу **ключ**. Его создаёт страница, один на намерение, а не на попытку:

```aspnet run
var app = WebApplication.CreateBuilder(args).Build();
Dictionary<string, Order> done = [];

app.MapPost("/api/orders", (NewOrder order, HttpRequest request) =>
{
    string? key = request.Headers["Idempotency-Key"];
    if (string.IsNullOrEmpty(key)) return Results.Problem("Нужен Idempotency-Key", statusCode: 400);
    if (done.TryGetValue(key, out var saved)) return Results.Ok(saved);
    var created = new Order(done.Count + 1, order.Item);
    done[key] = created;
    return Results.Created($"/api/orders/{created.Id}", created);
});
app.Run();

record NewOrder(string Item);
record Order(int Id, string Item);
---
POST /api/orders
Idempotency-Key: a1

{"item":"двигатель"}

POST /api/orders
Idempotency-Key: a1

{"item":"двигатель"}

POST /api/orders
Idempotency-Key: b2

{"item":"двигатель"}
```

```text output
POST /api/orders
201 Created
Location: /api/orders/1
{"id":1,"item":"двигатель"}

POST /api/orders
200 OK
{"id":1,"item":"двигатель"}

POST /api/orders
201 Created
Location: /api/orders/2
{"id":2,"item":"двигатель"}
```

Повтор с тем же ключом вернул тот же заказ. Новый ключ означает: да, я правда хочу второй двигатель.

```bug fs-q-142
Ключ есть, а заказы всё равно двоятся. Почему?
---
async function send(order) {
    const headers = {'Idempotency-Key': crypto.randomUUID()}; <-
    return fetchWithRetry('/api/orders', {method: 'POST', headers, body: JSON.stringify(order)});
}
button.onclick = () => send(order);
> Повторы внутри `fetchWithRetry` прикрыты, но каждый новый клик создаёт новый ключ. Ключ рождается вместе с заполненной формой и живёт до успеха.
```

```pairs fs-q-143
Можно ли повторить не думая
GET /orders = да, он только читает
PUT /orders/7/address = да, адрес станет тем же
DELETE /orders/7 = да, второй раз удалять нечего
POST /orders = только с ключом идемпотентности
> Такие запросы называют идемпотентными: сколько ни повтори, итог один.
```

```compare react
new QueryClient({defaultOptions: {queries: {retry: 3}, mutations: {retry: 0}}});
> Чтение повторяется само, изменения нет. Разумно.
=== angular
http.get('/api/weather').pipe(timeout(1000), retry({count: 3, delay: (error, n) => timer(200 * 2 ** n)}))
> RxJS умеет и повторы, и растущие паузы.
=== vue
const {data} = useFetch('/api/weather', {timeout: 1000});
> Повторы добавляют сами или берут из библиотеки запросов.
```

```work
Совсем без сети
Полевые приложения складывают действия в очередь, в `IndexedDB`, и шлют, когда сеть вернулась. Ключ идемпотентности там обязателен. Событие `online` ненадёжно: Wi-Fi есть, интернета нет. На сервере ключ хранят в базе рядом с заказом, под уникальным индексом: две попытки могут прийти одновременно.
```

## Что запомнить

- Повторяют пропавшую сеть, молчание и коды `5xx`.
- Паузы растут, а к ним добавляют случайность.
- Повтор изменений безопасен с ключом идемпотентности.
