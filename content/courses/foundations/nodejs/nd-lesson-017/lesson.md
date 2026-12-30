# Ответ, который не кончается

Обычный ответ приходит целиком. Но отчёт на сто тысяч строк, прогресс загрузки или слова нейросети хочется видеть **сразу**, по мере готовности. Ответ это поток, и держать его открытым можно сколько угодно.

## Архив Горизонта

Иона каждые пять секунд спрашивала реактор: «Ты в порядке?» Реактор отвечал: «Да». К вечеру он ответил: «Был». Теперь реактор сам пишет, когда что-то случится. Обоим легче.

## По кусочкам

```javascript run
import { createServer } from 'node:http';
import { setTimeout as wait } from 'node:timers/promises';

const server = createServer(async (request, response) => {
    response.setHeader('Content-Type', 'text/plain; charset=utf-8');
    for (const word of ['суп', 'каша', 'компот']) {
        response.write(`${word}\n`);
        await wait(5);
    }
    response.end();
});
server.listen(3000);

const answer = await fetch('http://localhost:3000');
console.log(answer.headers.get('transfer-encoding'));
const decoder = new TextDecoder();
for await (const chunk of answer.body) console.log('пришло:', decoder.decode(chunk, { stream: true }).trim());
server.close();
```

```text output
chunked
пришло: суп
пришло: каша
пришло: компот
```

`Content-Length` мы не знаем, поэтому ответ едет кусками: `Transfer-Encoding: chunked`.

## Новости от сервера

**SSE** (Server-Sent Events) это договор о таком потоке: строки `data: …`, а между сообщениями пустая строка. В браузере его читает готовый `EventSource`, он сам переподключается.

```javascript run
import express from 'express';

const app = express();
app.get('/reactor', (request, response) => {
    response.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
    let degrees = 300;
    const timer = setInterval(() => {
        degrees += 5;
        response.write(`event: heat\ndata: ${JSON.stringify({ degrees })}\n\n`);
    }, 5);
    request.on('close', () => {
        clearInterval(timer);
        console.log('слушатель ушёл, таймер выключен');
    });
});
const server = app.listen(3000);

const stop = new AbortController();
const answer = await fetch('http://localhost:3000/reactor', { signal: stop.signal });
let count = 0;
try {
    for await (const chunk of answer.body) {
        console.log(Buffer.from(chunk).toString().trim());
        if (++count === 2) stop.abort();
    }
} catch (error) {
    console.log(error.name);
}
await new Promise(done => setTimeout(done, 20));
server.close();
```

```text output
event: heat
data: {"degrees":305}
event: heat
data: {"degrees":310}
слушатель ушёл, таймер выключен
AbortError
```

```bug nd-q-171
Через сутки сервер съел всю память, хотя гостей трое.
---
app.get('/news', (request, response) => {
    response.set('Content-Type', 'text/event-stream');
    setInterval(() => response.write('data: жив\n\n'), 1000); <-
});
> Гость закрыл вкладку, а таймер остался. Каждое обновление страницы добавляет ещё один. Сохрани таймер и выключи по `request.on('close', …)`.
```

```pairs nd-q-172
Что нужно и чем сделать
сервер шлёт новости, клиент молчит = SSE
оба говорят когда хотят, чат или игра = WebSocket
спросить раз в минуту = обычный запрос
большой файл = pipeline из потока
> Начинают с самого простого, что подходит. WebSocket сложнее: ему нужны свои проверки входа, переподключение и пинги.
```

## Всем сразу

```diagram
Событие <actor> | заказ готов
Рупор <step> | EventEmitter

Гость 1 <step> | открытый ответ
Гость 2 <step> | открытый ответ
---
Событие -> Рупор: emit
Рупор -> Гость 1: write
Рупор -> Гость 2: write
---
1. Событие > Рупор: повар нажал «готово»
2. Рупор > Гость 1: пишем в его ответ
3. Рупор > Гость 2: и в его
> Когда серверов несколько, рупор живёт снаружи: Redis Pub/Sub или брокер.
```

```quiz nd-q-173
В бою за nginx сообщения приходят пачкой раз в минуту. Почему?
- [ ] SSE так устроен
- [x] nginx копит ответ в буфере
- [ ] Node.js экономит трафик
> Отправь заголовок `X-Accel-Buffering: no` или выключи `proxy_buffering`. Сжатие ответа тоже любит копить.
```

```compare express
response.write(`data: ${text}\n\n`);
=== aspnet
return TypedResults.ServerSentEvents(ReadHeat(token));
> Отдаёшь `IAsyncEnumerable`, формат собирает сам.
=== fastapi
@app.get("/events", response_class=EventSourceResponse)
async def events() -> AsyncIterable[Event]: yield Event(text=text)
> Формат `data: …` собирать не нужно, просто отдавай объекты.
=== django
return StreamingHttpResponse(events(), content_type="text/event-stream")
> Для долгих соединений нужен асинхронный сервер.
=== spring
SseEmitter emitter = new SseEmitter(); emitter.send(heat);
> Готовый объект, есть и реактивный `Flux`.
```

```work
Так говорят нейросети
Слова в чате с нейросетью появляются по одному именно через такой поток. Сервер получает кусочки от модели и сразу переписывает их в свой ответ. Важная мелочь: если человек нажал «стоп», отмени и запрос к модели, передав ей свой `AbortSignal`. Иначе она договорит в пустоту, а платить тебе.
```

## Что запомнить

- `write` отправляет кусок сразу, `end` заканчивает.
- SSE: `data: …` и пустая строка, для новостей в одну сторону.
- На `close` выключи таймеры и подписки.
