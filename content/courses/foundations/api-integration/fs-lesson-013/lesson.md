# Сервер заговорил первым

До сих пор первой всегда говорила страница. Но поезд опоздал сейчас, и ждать вопроса глупо. Можно спрашивать каждые пять секунд, это **опрос**. А можно оставить соединение открытым, и сервер скажет сам.

## Архив Горизонта

ПАССАЖИР СПРАШИВАЛ «УЖЕ?» КАЖДЫЕ ПЯТЬ СЕКУНД. ДЕЛЬТА ОТВЕТИЛА ДЕВЯТЬСОТ РАЗ. НА ДЕВЯТЬСОТ ПЕРВЫЙ ПОЕЗД УШЁЛ, ПОКА ОНИ РАЗГОВАРИВАЛИ.

## Открытая линия

**SSE**, Server-Sent Events, это обычный HTTP-ответ, который не заканчивается. На странице его слушает `EventSource`:

```html run
<ul id="board"></ul>
<p id="state"></p>

<script type="module">
    const board = document.querySelector('#board');
    const state = document.querySelector('#state');
    const news = new EventSource('/api/trains/live');

    news.onopen = () => { state.textContent = 'На связи'; };
    news.onerror = () => { state.textContent = 'Связь пропала, соединяюсь снова…'; };
    news.addEventListener('train', event => {
        const {city, minutes} = JSON.parse(event.data);
        board.append(Object.assign(document.createElement('li'), {
            textContent: `${city}: опоздает на ${minutes} мин`,
        }));
        if (board.children.length === 6) news.close();
    });
</script>
<!-- server.js -->
const wait = ms => new Promise(done => setTimeout(done, ms));
const cities = ['Порт', 'Маяк', 'Обсерватория'];

export default function (request) {
    const last = Number(request.headers.get('Last-Event-ID') ?? 0);
    const encoder = new TextEncoder();
    const body = new ReadableStream({
        async start(controller) {
            for (let id = last + 1; id <= last + 3; id++) {
                await wait(700);
                const data = JSON.stringify({city: cities[id % 3], minutes: id * 2});
                controller.enqueue(encoder.encode(`id: ${id}\nevent: train\ndata: ${data}\n\n`));
            }
            controller.close();
        },
    });
    return new Response(body, {headers: {'Content-Type': 'text/event-stream'}});
}
```

После трёх новостей сервер вешает трубку. Браузер **сам** звонит снова и присылает `Last-Event-ID`: «я остановился на третьей». Поэтому четвёртая новость не потерялась.

## Со стороны ASP.NET Core

В .NET есть готовый `TypedResults.ServerSentEvents(поток)`. Но формат такой простой, что его видно насквозь:

```aspnet run
var app = WebApplication.CreateBuilder(args).Build();

app.MapGet("/api/trains/live", async (HttpResponse response, CancellationToken stop) =>
{
    response.ContentType = "text/event-stream";
    for (var id = 1; id <= 2; id++)
    {
        await Task.Delay(20, stop);
        await response.WriteAsync($"id: {id}\nevent: train\ndata: {{\"minutes\":{id * 2}}}\n\n", stop);
        await response.Body.FlushAsync(stop);
    }
});
app.Run();
---
GET /api/trains/live
```

```text output
GET /api/trains/live
200 OK
Content-Type: text/event-stream
id: 1
event: train
data: {"minutes":2}

id: 2
event: train
data: {"minutes":4}


```

Пустая строка заканчивает новость. `FlushAsync` отправляет её сейчас, а не когда накопится побольше. `stop` сработает, когда человек закроет вкладку.

```quiz fs-q-131
Страница закрылась, а сервер продолжает писать новости. Чего не хватает?
- [x] `CancellationToken` передан не во все ожидания
- [ ] Заголовка `Cache-Control`
- [ ] Метода `close()` на странице
> Без токена на сервере копятся разговоры с людьми, которые давно ушли.
```

## А если говорят оба

```pairs fs-q-132
Что выбрать
табло поездов, новости, процент загрузки = SSE, говорит только сервер
чат, общий документ, игра = WebSocket, говорят оба
чат на .NET с комнатами и повторным входом = SignalR
статус, который меняется раз в час = опрос раз в минуту
> Простое средство раньше сложного. Опрос не стыдный.
```

**SignalR** это библиотека .NET поверх WebSocket. Сервер зовёт функции страницы по имени:

```csharp
public class StationHub : Hub
{
    public Task Say(string text) => Clients.All.SendAsync("said", Context.User?.Identity?.Name, text);
}

builder.Services.AddSignalR();
app.MapHub<StationHub>("/live");
```

```javascript
import {HubConnectionBuilder} from '@microsoft/signalr';

const station = new HubConnectionBuilder().withUrl('/live').withAutomaticReconnect().build();
station.on('said', (name, text) => addMessage(name, text));
await station.start();
await station.invoke('Say', 'Поезд вижу!');
```

```compare react
useEffect(() => {
    const news = new EventSource('/api/live');
    news.onmessage = event => setNews(old => [...old, JSON.parse(event.data)]);
    return () => news.close();
}, []);
=== angular
constructor() {
    const news = new EventSource('/api/live');
    inject(DestroyRef).onDestroy(() => news.close());
}
> Соединение закрывают вместе с компонентом.
=== vue
const {data} = useEventSource('/api/live');
> Функция из VueUse сама закроет линию, когда компонент исчезнет.
```

```work
Новость это повод перечитать
Удобный приём: сервер шлёт не данные, а короткое «заказ 7 изменился». Страница сбрасывает кэш этого заказа и перечитывает его обычным запросом. Одна дорога для данных, права проверяются как всегда. А если серверов несколько, SignalR соединяют через Redis: иначе новость услышат только соседи по серверу.
```

## Что запомнить

- SSE это ответ, который не заканчивается, говорит только сервер.
- `EventSource` сам переподключается и помнит `Last-Event-ID`.
- Линию закрывают вместе с экраном.
