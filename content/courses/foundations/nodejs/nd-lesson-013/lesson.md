# Тело запроса, проверка и ошибки

Гость может прислать что угодно: пустоту, число вместо имени, минус три чашки. Сервер обязан остаться вежливым и живым. Это три шага: прочитать, проверить, ответить одинаково.

## Архив Горизонта

Рен заказал минус три чая. Касса подумала и выдала ему деньги. Рен заказал ещё. К вечеру он владел буфетом. Вера пришла с калькулятором и очень спокойным лицом.

## Прочитать

`express.json()` сам собирает куски и превращает их в `request.body`. Подключают его **до** маршрутов.

```javascript run
import express from 'express';

const app = express();
app.use(express.json({ limit: '10kb' }));
app.post('/orders', (request, response) => {
    response.status(201).json({ got: request.body });
});

const server = app.listen(3000);
const send = (body, type = 'application/json') =>
    fetch('http://localhost:3000/orders', { method: 'POST', headers: { 'Content-Type': type }, body });

console.log(await (await send('{"drink":"чай","cups":2}')).json());
console.log(await (await send('drink=чай', 'text/plain')).json());
server.close();
```

```text output
{ got: { drink: 'чай', cups: 2 } }
{}
```

```quiz nd-q-131
Почему во второй раз `got` пропал?
- [ ] Express не понимает русские буквы
- [x] Тип не JSON, шаг пропустил тело, и `request.body` остался `undefined`
- [ ] Тело слишком длинное
> `JSON.stringify` выбросил поле со значением `undefined`. Забытый `Content-Type` в `fetch` это вечная загадка новичков.
```

## Проверить

Проверка сразу собирает **все** беды и возвращает чистый объект, где лишнего уже нет.

```javascript run
function readOrder(body) {
    const errors = {};
    const drink = typeof body?.drink === 'string' ? body.drink.trim() : '';
    const cups = body?.cups;
    if (!drink) errors.drink = 'что пьём?';
    if (!Number.isInteger(cups) || cups < 1 || cups > 10) errors.cups = 'от 1 до 10';
    return Object.keys(errors).length ? { errors } : { value: { drink, cups } };
}

console.log(readOrder({ drink: ' чай ', cups: 2, isFree: true }));
console.log(readOrder({ drink: 7, cups: -3 }));
```

```text output
{ value: { drink: 'чай', cups: 2 } }
{ errors: { drink: 'что пьём?', cups: 'от 1 до 10' } }
```

```bug nd-q-132
Гость сделал себя администратором.
---
app.post('/users', async (request, response) => {
    const user = { role: 'guest', ...request.body }; <-
    await save(user);
    response.status(201).json(user);
});
> В теле пришло `"role": "admin"` и перекрыло наше. Бери поля по одному: `const { name, email } = request.body`.
```

## Ошибки в одном месте

Express 5 сам ловит отказ `async`-обработчика. Последним шагом ставят функцию с **четырьмя** параметрами: по ним Express узнаёт обработчик ошибок.

```javascript run
import express from 'express';

class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

const app = express();
app.get('/tea/:id', async (request, response) => {
    if (request.params.id === '9') throw new HttpError(404, 'такого чая нет');
    throw new Error('пароль от базы: мёд');
});
app.use((error, request, response, next) => {
    const status = error.status ?? 500;
    if (status === 500) console.log('в журнал:', error.message);
    response.status(status).json({ error: status === 500 ? 'что-то сломалось' : error.message });
});

const server = app.listen(3000);
for (const id of [9, 1]) {
    const answer = await fetch(`http://localhost:3000/tea/${id}`);
    console.log(answer.status, await answer.json());
}
server.close();
```

```text output
404 { error: 'такого чая нет' }
в журнал: пароль от базы: мёд
500 { error: 'что-то сломалось' }
```

```order nd-q-133
Порядок в файле приложения
1. `express.json()` и журнал
2. маршруты
3. «ничего не нашлось», ответ 404
4. обработчик ошибок с четырьмя параметрами
> Запрос идёт сверху вниз, а ошибка перепрыгивает сразу к последнему.
```

```compare express
app.post('/orders', (request, response) => create(readOrder(request.body)));
=== aspnet
app.MapPost("/orders", (Order order) => Create(order));
> Тело само станет объектом, правила пишут атрибутами `[Range(1, 10)]`.
=== fastapi
@app.post("/orders")
def create(order: Order): …
> Разбирать и проверять тело не нужно: этим занята модель Pydantic.
=== django
form = OrderForm(request.POST); form.is_valid()
> Форма хранит и правила, и ошибки. Для API берут Django REST Framework.
=== spring
@PostMapping("/orders") Order create(@Valid @RequestBody Order order) { … }
> `@Valid` проверит до входа в метод, ошибки собирает `@ControllerAdvice`.
```

```work
Схема вместо горы if
Правила чаще описывают схемой: `z.object({ drink: z.string().min(1), cups: z.int().min(1).max(10) })`. Это **Zod**. Он и проверит, и выбросит лишнее, и даст тип TypeScript, и по нему построят документацию. Проверка в браузере этого не заменяет: её обходят одной командой `curl`.
```

## Что запомнить

- `express.json()` до маршрутов, предел размера сразу.
- Проверяй всё, забирай поля по одному.
- Один обработчик ошибок в конце, секреты только в журнал.
