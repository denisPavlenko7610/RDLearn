# Страница звонит серверу

Страница живёт в браузере, данные живут на сервере. Между ними один и тот же разговор: запрос, ответ, код, JSON. Ты уже видел обе стороны по отдельности, теперь соединим.

## Архив Горизонта

Кай рисовал меню столовой по памяти. Память у Кая художественная: там третий год подают жареных драконов. Повар попросил спрашивать у кухни. Кай спросил: «Драконы есть?» Кухня ответила `404`.

## Сторона сервера

```aspnet run
var app = WebApplication.CreateBuilder(args).Build();

app.MapGet("/api/menu", () => new[]
{
    new Dish(1, "Суп", 40m),
    new Dish(2, "Компот", 15m),
});
app.Run();

record Dish(int Id, string Name, decimal Price);
---
GET /api/menu

GET /api/dragons
```

```text output
GET /api/menu
200 OK
[{"id":1,"name":"Суп","price":40},{"id":2,"name":"Компот","price":15}]

GET /api/dragons
404 Not Found
```

Имена полей стали с маленькой буквы: `Name` ушло как **`name`**. Так принято в JavaScript, и ASP.NET Core переводит сам.

## Сторона страницы

В уроках сервер живёт в той же странице, в файле `server.js`. Он отвечает как настоящий, а под примером видны все запросы.

```html run
<h2>Меню</h2>
<ul id="menu"></ul>

<script type="module">
    const response = await fetch('/api/menu');
    const dishes = await response.json();

    const items = dishes.map(({name, price}) => {
        const item = document.createElement('li');
        item.textContent = `${name}, ${price} грн`;
        return item;
    });
    document.querySelector('#menu').replaceChildren(...items);
</script>
<!-- server.js -->
export default function (request) {
    return Response.json([
        {id: 1, name: 'Суп', price: 40},
        {id: 2, name: 'Компот', price: 15},
    ]);
}
```

- **`fetch`** отправляет запрос. Первый `await` ждёт заголовки и код.
- **`response.json()`** дочитывает тело, поэтому тоже ждёт.
- `textContent` вставляет текст как текст. Имя блюда из базы не станет кусочком HTML, даже если очень захочет.

```diagram
Страница <actor> | рисует | браузер
fetch <step> | носит туда и обратно | HTTP
ASP.NET Core <step> | отдаёт данные | сервер
---
Страница -> fetch
fetch -> ASP.NET Core
---
1. Страница > fetch: дай меню
2. fetch > ASP.NET Core: GET /api/menu
3. ASP.NET Core > fetch: 200 и JSON
4. fetch > Страница: список блюд, рисуй
> Сервер не знает, как выглядит меню. Страница не знает, где оно лежит.
```

## Код ответа надо проверять самому

```html run
<button>Найти дракона</button>
<p></p>

<script type="module">
    document.querySelector('button').onclick = async () => {
        const response = await fetch('/api/dragons');
        document.querySelector('p').textContent = response.ok
            ? 'Есть!'
            : `Нет. Код ${response.status}`;
    };
</script>
<!-- server.js -->
export default () => Response.json({title: 'Not Found'}, {status: 404});
```

```quiz fs-q-011
Сервер ответил `500`. Что сделает `await fetch(...)`?
- [ ] Бросит исключение
- [x] Спокойно вернёт ответ, где `ok` равно `false`
- [ ] Повторит запрос
> `fetch` бросает только тогда, когда ответа нет совсем: пропала сеть или запрос отменили.
```

```compare react
useEffect(() => {
    fetch('/api/menu').then(r => r.json()).then(setDishes);
}, []);
=== angular
menu = httpResource<Dish[]>(() => '/api/menu');
> Ресурс сам хранит данные, загрузку и ошибку, а код 500 считает ошибкой.
=== vue
const dishes = ref([]);
onMounted(async () => { dishes.value = await (await fetch('/api/menu')).json(); });
> Загрузку запускают, когда компонент появился.
```

```work
Где живёт адрес сервера
В коде пишут `/api/menu`, без имени сервера: тогда страница одинаково работает у тебя, на тестовом стенде и у людей. Если адрес всё-таки другой, его берут из настройки сборки, например `import.meta.env.VITE_API_URL`. Вписанный в код `localhost:5000` рано или поздно доезжает до людей.
```

## Что запомнить

- `fetch` ждёт ответ, `response.json()` ждёт тело.
- `fetch` не ругается на 404 и 500, смотри на `response.ok`.
- Данные вставляют через `textContent`.
