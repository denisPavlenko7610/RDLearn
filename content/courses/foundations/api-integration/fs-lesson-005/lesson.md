# Форма, которую жмут дважды

Человек заполнил форму и нажал кнопку. Полсекунды тишины, и он нажмёт ещё раз. Потом ещё. На сервере уже три заказа, а виноват никто.

## Архив Горизонта

Сэм повесил кнопку «Заказать какао». Кнопка молчала, и Рен нажал шесть раз, для надёжности. Шесть чашек он выпил сам и двое суток объяснял двигателям смысл жизни.

## Отправляем JSON

```html run
<form>
    <label>Напиток <input name="drink" value="какао" required></label>
    <label>Чашек <input name="count" type="number" value="2" min="1"></label>
    <button>Заказать</button>
</form>
<p id="answer" aria-live="polite"></p>

<script type="module">
    const form = document.querySelector('form');
    const button = form.querySelector('button');
    const answer = document.querySelector('#answer');

    form.addEventListener('submit', async event => {
        event.preventDefault();
        button.disabled = true;
        button.textContent = 'Отправляю…';
        try {
            const {drink, count} = Object.fromEntries(new FormData(form));
            const response = await fetch('/api/orders', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({drink, count: Number(count)}),
            });
            if (!response.ok) throw new Error(`Код ${response.status}`);
            const order = await response.json();
            answer.textContent = `Заказ № ${order.id} готовится`;
        } catch {
            answer.textContent = 'Не отправилось. Всё, что ты ввёл, на месте.';
        } finally {
            button.disabled = false;
            button.textContent = 'Заказать';
        }
    });
</script>
<!-- server.js -->
let last = 0;
const wait = ms => new Promise(done => setTimeout(done, ms));

export default async function (request) {
    const order = await request.json();
    await wait(900);
    return Response.json({id: ++last, ...order}, {status: 201});
}
```

- Слушаем **`submit`** формы, а не `click` кнопки: форму отправляют и клавишей Enter.
- `preventDefault` не даёт браузеру уйти на другую страницу.
- Поля формы это всегда строки. Число превращаем сами: `Number(count)`.
- `finally` вернёт кнопку и после удачи, и после беды.

```quiz fs-q-051
Почему кнопку возвращают в `finally`, а не в конце `try`?
- [x] После ошибки человек тоже должен суметь нажать ещё раз
- [ ] `finally` работает быстрее
- [ ] Иначе не сработает `await`
> Без `finally` после первой же ошибки форма мертва до обновления страницы.
```

## Что принимает сервер

```aspnet run
var app = WebApplication.CreateBuilder(args).Build();
var last = 0;

app.MapPost("/api/orders", (NewOrder order) =>
{
    var created = new Order(++last, order.Drink, order.Count);
    return Results.Created($"/api/orders/{created.Id}", created);
});
app.Run();

record NewOrder(string Drink, int Count);
record Order(int Id, string Drink, int Count);
---
POST /api/orders
Content-Type: application/json

{"drink":"какао","count":2}

POST /api/orders
Content-Type: application/json

{"drink":"какао","count":"две"}
```

```text output
POST /api/orders
201 Created
Location: /api/orders/1
{"id":1,"drink":"какао","count":2}

POST /api/orders
400 Bad Request
```

Второй запрос получил `400`: из слова «две» число не сделать. До твоего кода он не дошёл.

```order fs-q-052
Расставь по порядку жизнь одного нажатия
1. Отменить обычную отправку браузера
2. Выключить кнопку
3. Отправить запрос и дождаться ответа
4. Показать результат
5. Включить кнопку
> Кнопку выключают до запроса. Иначе второе нажатие успеет проскочить.
```

```bug fs-q-053
Сервер отвечает 415 Unsupported Media Type. Чего ему не хватило?
---
await fetch('/api/orders', {
    method: 'POST',
    body: JSON.stringify(order), <-
});
> Рядом с телом нет заголовка `Content-Type: application/json`. Без него строка уходит как обычный текст.
```

Выключенная кнопка спасает от второго клика, но не от повтора из-за плохой связи. Для этого есть **ключ идемпотентности**, до него дойдём в конце курса.

```compare react
const [error, submit, isPending] = useActionState(sendOrder, null);
<form action={submit}><button disabled={isPending}>Заказать</button></form>
=== angular
<button [disabled]="sending()" (click)="send()">Заказать</button>
> Флаг хранят в сигнале, а отправляет служба через `HttpClient`.
=== vue
<form @submit.prevent="send"><button :disabled="sending">Заказать</button></form>
> `.prevent` вызывает `preventDefault` за тебя.
```

```work
Не теряй то, что человек набрал
Самая злая форма очищается после ошибки. Поля чистят только после удачного ответа. Длинный текст, вроде письма, сохраняют черновиком в `localStorage`: закрытая вкладка тогда не трагедия. А после удачи уводят на страницу заказа, чтобы обновление не отправило его снова.
```

## Что запомнить

- Слушай `submit`, а не `click`.
- Кнопку выключают до запроса, включают в `finally`.
- Поля чистят только после удачи.
