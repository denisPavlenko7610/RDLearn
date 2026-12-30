# Сервер заговорил первым

В обычном HTTP сервер отвечает, только когда спросили. Для чата, хода загрузки и живых цен нужна связь, где он говорит сам.

## Архив Горизонта

Мира каждую минуту спрашивала маяк: «Корабль видно?» Маяк каждую минуту отвечал: «Нет». На третий день маяк спросил, видно ли ей корабль. Мира обиделась. Корабль проплыл.

## SSE: сервер рассказывает

**Server-Sent Events** это обычный ответ, который не заканчивается. Функция отдаёт события через `yield`.

```fastapi run
import asyncio
from collections.abc import AsyncIterable

from fastapi import FastAPI
from fastapi.sse import EventSourceResponse
from pydantic import BaseModel

app = FastAPI()


class Progress(BaseModel):
    percent: int


@app.get("/upload", response_class=EventSourceResponse)
async def upload() -> AsyncIterable[Progress]:
    for percent in (30, 70, 100):
        print("грузим…")
        await asyncio.sleep(0.05)
        yield Progress(percent=percent)
---
GET /upload
```

```text output
GET /upload
грузим…
200 OK
Content-Type: text/event-stream; charset=utf-8
Cache-Control: no-cache
грузим…
data: {"percent":30}
грузим…
data: {"percent":70}
data: {"percent":100}
```

Каждое событие уходит сразу, не дожидаясь остальных. В браузере их ловят две строки: `new EventSource("/upload")` и обработчик `onmessage`. Если связь порвалась, браузер подключится **сам**. Так приходят по словам и ответы нейросетей.

```quiz pw-q-211
Нужно показывать ход загрузки. Клиент только слушает. Что проще?
- [x] SSE
- [ ] WebSocket
- [ ] Спрашивать каждую секунду
> Это обычный HTTP: работают куки, заголовки и привычные прокси.
```

## WebSocket: говорят оба

Когда писать хочет и клиент, открывают **WebSocket**: один звонок, и дальше обе стороны говорят, когда хотят.

```fastapi run
from fastapi import FastAPI, WebSocket, WebSocketDisconnect

app = FastAPI()


@app.websocket("/lighthouse")
async def talk(socket: WebSocket):
    await socket.accept()
    await socket.send_text("маяк на связи")
    try:
        while True:
            word = await socket.receive_text()
            await socket.send_text(f"вижу: {word[::-1]}")
    except WebSocketDisconnect:
        print("собеседник ушёл")
---
WS /lighthouse
корабль
туман
```

```text output
WS /lighthouse
101 Switching Protocols
← маяк на связи
→ корабль
← вижу: ьлбарок
→ туман
← вижу: намут
связь закрыта страницей
собеседник ушёл
```

В уроке строки под `WS` это сообщения страницы: `→` прислали, `←` ответили.

- Сначала **`accept()`**, до него говорить нельзя.
- Цикл крутится, пока собеседник на связи.
- Уход бросает **`WebSocketDisconnect`**: тут убирают за гостем.

```order pw-q-212
Жизнь одного вебсокета
1. Клиент просит перейти на WebSocket
2. Сервер принимает: `accept()`
3. Обе стороны шлют сообщения
4. Связь рвётся: `WebSocketDisconnect`
5. Соединение убирают из списка
> Забудешь последний шаг, и сервер будет писать призракам.
```

## Рассказать всем

Чат держит список открытых соединений и пишет каждому.

```python
class Room:
    def __init__(self):
        self.members: set[WebSocket] = set()

    async def say(self, text: str) -> None:
        for member in list(self.members):
            await member.send_text(text)
```

```bug pw-q-213
Серверов стало два, и половина чата не видит вторую. Что не так?
---
app = FastAPI()
members: set[WebSocket] = set() <-

async def say(text: str):
    for member in list(members): await member.send_text(text)
> Список живёт в памяти одного процесса. Сообщение передают через Redis Pub/Sub, а каждый сервер рассылает его своим.
```

```compare fastapi
@app.websocket("/lighthouse")
async def talk(socket: WebSocket): ...
=== aspnet
app.MapHub<LighthouseHub>("/lighthouse");
> SignalR сам выбирает способ связи, переподключается и умеет группы.
=== express
io.on('connection', socket => socket.on('word', reply));
> Берут отдельную библиотеку: `ws` или Socket.IO.
=== django
class Lighthouse(AsyncWebsocketConsumer): ...
> Нужен пакет Channels и сервер ASGI.
=== spring
@MessageMapping("/word") @SendTo("/topic/lighthouse")
> Обычно поверх WebSocket ставят протокол STOMP.
```

```work
Связь, которая молчит
Телефон ушёл в лифт, а сервер думает, что гость на месте. Поэтому стороны шлют **ping** раз в полминуты и рвут то, что не отвечает. Токен проверяют до `accept()`: браузер не умеет слать свой заголовок в вебсокет, поэтому берут куку или одноразовый билет в адресе. И у каждого соединения есть предел сообщений в секунду.
```

## Что запомнить

- SSE: сервер рассказывает, клиент слушает, это обычный HTTP.
- WebSocket: говорят оба, после `accept()`.
- Ушедших убирают, а несколько серверов связывают через Redis.
