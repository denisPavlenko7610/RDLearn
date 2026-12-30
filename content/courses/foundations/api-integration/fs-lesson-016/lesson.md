# Весь путь целиком

Страница проверена, сервер проверен. А вместе они не работают: поле называется по-разному. Такую беду ловит только **сквозной тест**, который проходит весь путь: кнопка, запрос, сервер, база, экран.

## Архив Горизонта

Даша проверила кнопку: нажимается. Проверила двигатель: гудит. Нажала кнопку, и поехал соседний поезд. Провода были отличные, каждый по отдельности.

## Три слоя проверок

```diagram
Сквозной тест <step> | редко и медленно | Playwright
Тест API <step> | часто | xUnit и WebApplicationFactory
Тест страницы <step> | очень часто | Vitest и подменённый сервер
---
Сквозной тест -> Тест API
Тест API -> Тест страницы
---
1. Сквозной тест > Тест API: нашёл беду? Повтори её здесь
2. Тест API > Тест страницы: договор верен, значит, дело в экране
> Сверху один-два пути, без которых всё зря: войти, заказать, оплатить. Остальное ниже, там быстрее.
```

Сквозной тест читается как рассказ о человеке:

```typescript
import {expect, test} from '@playwright/test';

test('человек заказывает какао и видит его после обновления', async ({page}) => {
    await page.goto('/');
    await page.getByLabel('Напиток').fill('какао');
    await page.getByRole('button', {name: 'Заказать'}).click();
    await expect(page.getByRole('listitem')).toHaveText('какао');
    await page.reload();
    await expect(page.getByRole('listitem')).toHaveText('какао');
});
```

Последние две строки самые ценные. Без обновления тест не заметит, что заказ остался только на экране.

```quiz fs-q-161
Почему кнопку ищут по имени, а не по классу `.btn-7`?
- [ ] Так короче
- [x] Человек видит слово «Заказать», а класс поменяется при первой уборке
- [ ] Классы Playwright не видит
> Заодно проверяется, что у кнопки вообще есть имя. Его слышат и те, кто пользуется программой чтения.
```

## Проверка сервера без сети

```csharp
public class OrdersTests(WebApplicationFactory<Program> factory) : IClassFixture<WebApplicationFactory<Program>>
{
    [Fact]
    public async Task Order_is_saved()
    {
        var client = factory.CreateClient();
        var created = await client.PostAsJsonAsync("/api/orders", new { drink = "какао" });
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var orders = await client.GetFromJsonAsync<Order[]>("/api/orders");
        Assert.Contains(orders!, order => order.Drink == "какао");
    }
}
```

## Собираем всё вместе

Вот приложение, где есть почти всё из курса. Поломай его: нажми дважды, закажи суп, удали строку.

```html run
<form><input name="drink" placeholder="Что сварить?" aria-label="Напиток" required><button>Заказать</button></form>
<p id="note" role="status"></p>
<ul id="orders"></ul>

<script type="module">
    const form = document.querySelector('form');
    const note = document.querySelector('#note');
    let orders = [];

    function draw() {
        document.querySelector('#orders').replaceChildren(...orders.map(order => {
            const item = Object.assign(document.createElement('li'), {textContent: `${order.drink} `});
            item.append(Object.assign(document.createElement('button'), {textContent: '×', onclick: () => remove(order)}));
            return item;
        }));
    }

    async function api(url, method = 'GET', body) {
        const headers = body && {'Content-Type': 'application/json'};
        const response = await fetch(url, {method, headers, body: body && JSON.stringify(body)});
        const answer = response.status === 204 ? null : await response.json();
        if (!response.ok) throw new Error(answer?.title ?? 'Сервер не отвечает');
        return answer;
    }

    async function remove(order) {
        const before = orders;
        orders = orders.filter(item => item !== order);
        draw();
        try {
            await api(`/api/orders/${order.id}`, 'DELETE');
        } catch (error) {
            orders = before;
            draw();
            note.textContent = error.message;
        }
    }

    form.addEventListener('submit', async event => {
        event.preventDefault();
        const button = form.querySelector('button');
        button.disabled = true;
        note.textContent = '';
        try {
            orders = [...orders, await api('/api/orders', 'POST', {drink: form.elements.drink.value})];
            draw();
            form.reset();
        } catch (error) {
            note.textContent = error.message;
        } finally {
            button.disabled = false;
        }
    });

    orders = await api('/api/orders');
    draw();
</script>
<!-- server.js -->
const wait = ms => new Promise(done => setTimeout(done, ms));
let orders = [{id: 1, drink: 'какао'}, {id: 2, drink: 'компот директора'}];

export default async function (request) {
    await wait(400);
    if (request.method === 'GET') return Response.json(orders);
    if (request.method === 'DELETE') {
        const id = Number(request.url.split('/').at(-1));
        if (id === 2) return Response.json({title: 'Компот директора не трогать'}, {status: 409});
        orders = orders.filter(order => order.id !== id);
        return new Response(null, {status: 204});
    }
    const {drink} = await request.json();
    if (drink === 'суп') return Response.json({title: 'Суп это не напиток'}, {status: 400});
    const order = {id: Date.now(), drink};
    orders.push(order);
    return Response.json(order, {status: 201});
}
```

```pairs fs-q-162
Где в этом приложении урок
кнопка выключается на время отправки = форма, которую жмут дважды
строка исчезает до ответа и возвращается = оптимистичное обновление
текст отказа приходит с сервера = ошибки ProblemDetails
одна функция `api` на все запросы = общий договор
> Не хватает входа, живых новостей и ключа идемпотентности. Добавь их, и приложение можно показывать.
```

```compare react
render(<Orders />);
await userEvent.click(screen.getByRole('button', {name: 'Заказать'}));
=== angular
await render(Orders, {providers: [provideHttpClient()]});
await userEvent.click(screen.getByRole('button', {name: 'Заказать'}));
> Testing Library одна на всех, меняется только запуск.
=== vue
render(Orders);
await userEvent.click(screen.getByRole('button', {name: 'Заказать'}));
> Поэтому навык тестов переезжает между фреймворками целиком.
```

```work
Что положить в портфолио
Одно законченное приложение лучше пяти начатых. Возьми список заказов, вход, живое обновление и выложи по адресу, который открывается. В README напиши, как запустить одной командой, и приложи пару скриншотов. На собеседовании попросят рассказать путь запроса от клика до базы. Теперь ты знаешь его целиком.
```

## Что запомнить

- Сквозных тестов мало, но они проходят весь путь.
- После действия обнови страницу: сохранилось ли на самом деле?
- Одно законченное приложение говорит о тебе больше пяти начатых.
