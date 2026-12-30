# Express: маршруты и цепочка

**Express** это тонкая обёртка над `node:http`. Он даёт две вещи: удобные **маршруты** и **цепочку** шагов, через которую идёт каждый запрос. Больше тут учить почти нечего.

## Архив Горизонта

На входе станции очередь: один смотрит билет, второй греет, третий наливает чай. Рен прошёл её четыре раза. Билет один, а чая четыре. Иона предложила помечать.

## Маршруты

Это настоящий Express 5, прямо в уроке.

```javascript run
import express from 'express';

const app = express();
const rooms = [{ id: 1, name: 'рубка' }, { id: 2, name: 'сад' }];

app.get('/rooms', (request, response) => response.json(rooms));
app.get('/rooms/:id', (request, response) => {
    const room = rooms.find(one => one.id === Number(request.params.id));
    if (!room) return response.status(404).json({ error: 'нет комнаты' });
    response.json(room);
});

const server = app.listen(3000);
for (const path of ['/rooms', '/rooms/2', '/rooms/9']) {
    const answer = await fetch(`http://localhost:3000${path}`);
    console.log(answer.status, await answer.json());
}
server.close();
```

```text output
200 [ { id: 1, name: 'рубка' }, { id: 2, name: 'сад' } ]
200 { id: 2, name: 'сад' }
404 { error: 'нет комнаты' }
```

```pairs nd-q-121
Адрес /rooms/7?floor=2 и где это в Express
request.params.id = '7', кусок самого адреса
request.query.floor = '2', после знака вопроса
request.body = то, что прислали внутри запроса
request.get('Authorization') = заголовок
> `params` и `query` всегда строки, как и всё, что приходит из адреса.
```

## Цепочка

**Middleware** это функция, которая стоит на пути запроса. Она делает своё и зовёт **`next()`**. Не позвала, цепочка кончилась.

```javascript run
import express from 'express';

const app = express();

app.use((request, response, next) => {
    console.log('пришли:', request.method, request.path);
    next();
});

const needTicket = (request, response, next) => {
    if (request.get('X-Ticket') !== 'tea') return response.status(401).send('Без билета нельзя');
    request.guest = 'Иона';
    next();
};

app.get('/garden', needTicket, (request, response) => response.send(`Заходи, ${request.guest}`));

const server = app.listen(3000);
for (const headers of [{}, { 'X-Ticket': 'tea' }]) {
    const answer = await fetch('http://localhost:3000/garden', { headers });
    console.log(answer.status, await answer.text());
}
server.close();
```

```text output
пришли: GET /garden
401 Без билета нельзя
пришли: GET /garden
200 Заходи, Иона
```

```diagram
Запрос <actor> | GET /garden
Журнал <step> | app.use
Билет <step> | needTicket

Ответ <step> | обработчик
Отказ <step> | 401
---
Запрос -> Журнал: идёт первым
Журнал -> Билет: next()
Билет -> Отказ: билета нет
Билет -> Ответ: next()
---
1. Запрос > Журнал: записали, кто пришёл
2. Журнал > Билет: передали дальше
3. Билет > Ответ: билет верный, работаем
4. Билет > Отказ: билета нет, цепочка кончилась здесь
> Порядок строк в файле и есть порядок шагов.
```

```bug nd-q-122
Страница крутится и не открывается, ошибок нет.
---
app.use((request, response, next) => {
    console.log(request.url); <-
});
app.get('/', (request, response) => response.send('чай'));
> Шаг напечатал и замолчал: нет `next()`. До обработчика запрос не дошёл, и ответа не будет никогда.
```

```quiz nd-q-123
Проверка входа написана **после** маршрута `/secret`. Что будет?
- [ ] Express сам поставит её вперёд
- [x] `/secret` откроется всем
- [ ] Ошибка при запуске
> Запрос идёт сверху вниз и останавливается на первом ответе. Охрана после двери никого не охраняет.
```

```compare express
app.use(log); app.get('/rooms/:id', needTicket, showRoom);
=== aspnet
app.Use(Log); app.MapGet("/rooms/{id}", ShowRoom).RequireAuthorization();
> Та же цепочка и тоже по порядку. Продолжение зовут через `await next(context)`.
=== fastapi
app.add_middleware(LogMiddleware)
@app.get("/rooms/{id}", dependencies=[Depends(need_ticket)])
> Общее для всех в middleware, избирательное в зависимостях.
=== django
MIDDLEWARE = ["station.middleware.Log"]
> Список классов в настройках, порядок тоже важен. Вход проверяет `@login_required`.
=== spring
http.authorizeHttpRequests(rules -> rules.anyRequest().authenticated());
> Цепочка фильтров, а для своих шагов есть `HandlerInterceptor`.
```

```work
Готовые шаги
Свои шаги пишут редко: почти всё есть. `helmet` ставит защитные заголовки, `cors` пускает чужие сайты, `morgan` или `pino-http` ведут журнал, `express-rate-limit` не даёт стучать слишком часто. Кроме Express часто встретишь **Fastify**: он быстрее и сам проверяет данные. А в больших командах **NestJS**, внутри у него тот же Express.
```

## Что запомнить

- Маршрут: метод, образец адреса, функция.
- Шаг цепочки зовёт `next()` или отвечает сам.
- Порядок строк это порядок проверок.
