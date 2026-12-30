# HTTP-сервер из коробки

Чтобы ответить браузеру, не нужны ни Express, ни nginx. Модуль **`node:http`** уже внутри. Всё, что делают большие библиотеки, стоит на нём, поэтому один раз смотрим без украшений.

## Архив Горизонта

Мира поставила у двери швейцара. Стучат, он отвечает. «Чай есть?» «Есть, двести». «А слоны?» «Четыреста четыре». Рен полчаса спрашивал про слонов. Швейцар ни разу не сорвался.

## Первый ответ

Сервер и гость живут в одном файле: `fetch` стучится к нам же.

```javascript run
import { createServer } from 'node:http';

const server = createServer((request, response) => {
    response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end(`Ты просил ${request.method} ${request.url}`);
});
server.listen(3000);

const answer = await fetch('http://localhost:3000/tea?hot=1');
console.log(answer.status, await answer.text());
server.close();
```

```text output
200 Ты просил GET /tea?hot=1
```

- Функция вызывается на **каждый** запрос.
- `writeHead` пишет код и заголовки, **`end`** заканчивает ответ. Без `end` гость будет ждать вечно.
- `listen(3000)` занимает порт. В своём Node.js программа теперь не закончится сама: сервер ждёт гостей.

```diagram
Браузер <actor> | fetch
Сервер <step> | createServer
Обработчик <step> | твоя функция
---
Браузер -> Сервер: запрос
Сервер -> Обработчик: request, response
Обработчик -> Сервер: end
Сервер -> Браузер: ответ
---
1. Браузер > Сервер: GET /tea приходит на порт 3000
2. Сервер > Обработчик: разобрал заголовки и зовёт функцию
3. Обработчик > Сервер: writeHead и end
4. Сервер > Браузер: код, заголовки, тело
> Тело запроса в этот момент может ещё ехать: его читают отдельно.
```

## Адреса и коды

```javascript run
import { createServer } from 'node:http';

const server = createServer((request, response) => {
    const { pathname, searchParams } = new URL(request.url, 'http://localhost');
    const send = (status, body) => {
        response.writeHead(status, { 'Content-Type': 'application/json' });
        response.end(JSON.stringify(body));
    };

    if (pathname === '/tea' && request.method === 'GET') return send(200, { cup: searchParams.get('size') ?? 'средняя' });
    if (pathname === '/tea') return send(405, { error: 'только GET' });
    send(404, { error: 'слонов нет' });
});
server.listen(3000);

for (const [path, method] of [['/tea?size=большая', 'GET'], ['/tea', 'DELETE'], ['/слоны', 'GET']]) {
    const answer = await fetch(`http://localhost:3000${path}`, { method });
    console.log(answer.status, await answer.json());
}
server.close();
```

```text output
200 { cup: 'большая' }
405 { error: 'только GET' }
404 { error: 'слонов нет' }
```

```quiz nd-q-111
Адрес известен, а метод не тот. Какой код честнее?
- [ ] 404
- [x] 405
- [ ] 200 с текстом «нельзя»
> 405 говорит: место верное, действие не то. Вежливо добавить заголовок `Allow: GET`.
```

## Тело приходит кусками

```javascript run
import { createServer } from 'node:http';

const server = createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const order = JSON.parse(Buffer.concat(chunks).toString());
    response.writeHead(201);
    response.end(`Несу: ${order.drink}`);
});
server.listen(3000);

const answer = await fetch('http://localhost:3000/orders', { method: 'POST', body: JSON.stringify({ drink: 'какао' }) });
console.log(answer.status, await answer.text());
server.close();
```

```text output
201 Несу: какао
```

```bug nd-q-112
Программа падает: `Cannot set headers after they are sent to the client`.
---
createServer((request, response) => {
    if (request.url === '/tea') response.end('чай'); <-
    response.writeHead(404);
    response.end('нет');
});
> После первого `end` код пошёл дальше. Поставь `return` перед ответом. Это самая частая ошибка в серверах на Node.js.
```

```compare express
createServer((request, response) => response.end('tea')).listen(3000);
=== aspnet
app.Run(async context => await context.Response.WriteAsync("tea"));
> Самый нижний уровень. Сервер Kestrel уже внутри.
=== fastapi
async def app(scope, receive, send): …
> Ниже FastAPI лежит договор ASGI: словарь запроса и две функции, чтобы читать и отвечать.
=== django
def app(environ, start_response): …
> Ниже Django лежит договор WSGI: функция получает словарь запроса.
=== spring
HttpServer.create(new InetSocketAddress(3000), 0);
> В самой Java есть простой сервер, а Spring берёт Tomcat.
```

```work
Предел на всё
Голый сервер верит всем. Гость может слать тело на десять гигабайт или по байту в минуту. Поэтому ставят предел размера тела, `server.requestTimeout` и `server.headersTimeout`. Перед Node.js обычно стоит nginx или облачный балансировщик: он держит HTTPS и отсекает лишнее.
```

## Что запомнить

- Одна функция на все запросы: смотри `method` и `url`.
- Каждый запрос заканчивай `end`, и ровно один раз.
- Тело это поток, его собирают из кусков.
