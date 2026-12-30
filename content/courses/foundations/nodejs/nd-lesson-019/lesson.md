# Ошибки и журнал

Сервер работает, пока ты спишь. Утром скажут: «Вчера не работало». Без журнала останется смотреть друг другу в глаза. С журналом ты откроешь **одну** строку.

## Архив Горизонта

Аравинд вёл журнал так: «23:00. Ой». «23:05. Опять». «23:10. Кажется, прошло». Утром он читал это с интересом. Как детектив без последней страницы. И без первой.

## Два вида ошибок

```pairs nd-q-191
Что случилось и что делать
гость прислал кривой номер = ответить 400 и жить дальше
комнаты нет = ответить 404, это не беда
база не ответила = ответить 503, повторить, записать
опечатка в коде, undefined is not a function = ответить 500, записать и чинить
> Первые две ошибки ожидаемые. Последняя это **баг**: сервер уже не знает, в каком он состоянии.
```

## Ошибка, которую никто не ждал

```javascript run
process.on('uncaughtException', error => {
    console.log('никто не поймал:', error.message);
    process.exit(1);
});
process.on('exit', code => console.log('код', code));

setTimeout(() => {
    throw new Error('пружина');
}, 10);
```

```text output
никто не поймал: пружина
код 1
```

Сюда же попадает обещание, отказ которого никто не ждал. Это последний рубеж: записать и **выйти**. Новый экземпляр поднимет тот, кто следит: Docker, systemd, Kubernetes. Продолжать работу после такого опасно: половина дела уже сделана.

```bug nd-q-192
Письмо не ушло, но в журнале пусто.
---
app.post('/orders', async (request, response) => {
    const order = await save(request.body);
    sendMail(order); <-
    response.status(201).json(order);
});
> Обещание бросили: его отказ никто не ждёт. Либо `await`, либо хотя бы `sendMail(order).catch(error => log.error(…))`. А надёжнее положить письмо в очередь.
```

## Строка, которую найдут

Человеку удобны слова, а поиску нужны **поля**. Поэтому в журнал пишут JSON, одна запись на строку.

```javascript run
import express from 'express';

const log = (level, message, fields) => console.log(JSON.stringify({ level, message, ...fields }));

const app = express();
let last = 0;
app.use((request, response, next) => {
    request.id = request.get('X-Request-Id') ?? `r${++last}`;
    response.set('X-Request-Id', request.id);
    response.on('finish', () => log('info', 'ответ', { id: request.id, path: request.path, status: response.statusCode }));
    next();
});
app.get('/tea', () => {
    throw new Error('чайник пуст');
});
app.use((error, request, response, next) => {
    log('error', error.message, { id: request.id });
    response.status(500).json({ error: 'сломалось', id: request.id });
});

const server = app.listen(3000);
const answer = await fetch('http://localhost:3000/tea');
console.log(await answer.json());
server.close();
```

```text output
{"level":"error","message":"чайник пуст","id":"r1"}
{"level":"info","message":"ответ","id":"r1","path":"/tea","status":500}
{ error: 'сломалось', id: 'r1' }
```

**Номер запроса** есть в каждой строке и в ответе гостю. Гость присылает номер, ты находишь всю историю. Если номер уже пришёл от соседнего сервиса, его передают дальше.

```quiz nd-q-193
Что из этого пишут в журнал?
- [ ] Пароль, который не подошёл
- [ ] Всё тело запроса, чтобы потом разобраться
- [x] Номер запроса, адрес, код ответа и время
> Журнал хранят долго и читают многие. Пароли, карты и письма людей туда не попадают даже «на время».
```

```compare express
log.error({ id, path }, 'чайник пуст');
=== aspnet
logger.LogError(error, "Чайник пуст, запрос {Id}", id);
> Имена в скобках становятся полями. Номер запроса есть сразу: `HttpContext.TraceIdentifier`.
=== fastapi
log.exception("чайник пуст", extra={"id": id})
> Обычный журнал Python. Для JSON берут `structlog`, а номер запроса кладёт middleware.
=== django
logger.exception("чайник пуст", extra={"id": id})
> `exception` сам допишет стек, для JSON берут `structlog`.
=== spring
log.error("чайник пуст, запрос {}", id, error);
> Общие поля кладут в `MDC`, и они попадают в каждую строку.
```

```work
Журнал, метрики, следы
Пишут через **Pino**: он быстрый и сразу даёт JSON. Программа печатает в `stdout`, а собирает и хранит кто-то другой: Loki, Elasticsearch, облако. Стек ошибки шлют в Sentry, он сложит тысячу одинаковых в одну. А путь запроса через пять сервисов рисует OpenTelemetry. Начать хватит Pino и номера запроса.
```

## Что запомнить

- Ожидаемая ошибка это ответ, баг это запись и починка.
- `uncaughtException`: записать и выйти.
- Журнал полями, с номером запроса и без секретов.
