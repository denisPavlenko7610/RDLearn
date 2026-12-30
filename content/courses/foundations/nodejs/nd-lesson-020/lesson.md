# Выпуск и мягкая остановка

Новая версия выходит несколько раз в неделю, а то и в день. Каждый раз старый процесс останавливают. Если просто выдернуть шнур, кто-то потеряет заказ. Сервер должен уметь **попрощаться**.

## Архив Горизонта

Рен закрывал столовую ровно в девять. Выключал свет. В 21:01 Кай сидел в темноте с супом и не знал, где рот. Теперь Рен сначала вешает табличку «закрыто», ждёт последнего едока и только потом щёлкает выключателем.

## Сигнал

Перед остановкой процесс получает **`SIGTERM`**: «заканчивай». На это дают время, обычно 10–30 секунд. Потом приходит `SIGKILL`, и это уже шнур из розетки.

```javascript run
import { createServer } from 'node:http';

const server = createServer((request, response) => {
    setTimeout(() => response.end('суп доели'), 30);
});
server.listen(3000);

process.on('SIGTERM', () => {
    console.log('табличка «закрыто»');
    server.close(() => {
        console.log('свет выключен');
        process.exit(0);
    });
});

const supper = fetch('http://localhost:3000').then(answer => answer.text());
await new Promise(done => setTimeout(done, 10));
process.kill(process.pid, 'SIGTERM');
console.log(await supper);
```

```text output
табличка «закрыто»
суп доели
свет выключен
```

**`server.close`** не пускает новых и ждёт тех, кто уже внутри. Есть тонкость: браузер держит соединение открытым и после ответа, про запас. Поэтому во время прощания отвечают с заголовком `Connection: close`, иначе сервер ждёт ещё несколько секунд пустой стул.

```order nd-q-201
Как прощается сервер
1. Проверка готовности отвечает 503, и новых гостей к нам не ведут
2. `server.close()`: доделываем начатое
3. Закрываем базу и очереди
4. `process.exit(0)`
> И ещё страховка: таймер, который выйдет сам, если кто-то завис. Его ставят с `unref()`, чтобы он не держал процесс.
```

## Живой и готовый

```javascript run
import express from 'express';

const app = express();
let isReady = false;
app.get('/live', (request, response) => response.send('жив'));
app.get('/ready', (request, response) => response.status(isReady ? 200 : 503).send(isReady ? 'готов' : 'ещё нет'));

const server = app.listen(3000);
const ask = async path => (await fetch(`http://localhost:3000${path}`)).status;
console.log(await ask('/live'), await ask('/ready'));
isReady = true;
console.log(await ask('/live'), await ask('/ready'));
server.close();
```

```text output
200 503
200 200
```

```quiz nd-q-202
База легла на минуту. Что должен ответить `/live`?
- [ ] 503, база же не работает
- [x] 200: процесс жив, а вот `/ready` скажет 503
- [ ] Ничего
> По `/live` решают, не убить ли процесс. Перезапуск сервера базу не поднимет, а гостей станет ждать ещё дольше.
```

## Все ядра

Один процесс это одно ядро. На сервере с восемью запускают несколько **одинаковых** процессов. Чаще всего это делают контейнеры, а внутри одной машины модуль `node:cluster` или программа PM2.

```bug nd-q-203
После запуска в трёх копиях гости то вошли, то вышли.
---
const sessions = new Map(); <-
app.post('/login', (request, response) => {
    const id = randomUUID();
    sessions.set(id, request.body.name);
    response.cookie('sid', id).send('привет');
});
> У каждой копии своя память. Вошёл в первую, второй запрос попал в третью, а там его не знают. Общее хранят снаружи: в Redis или в базе.
```

```pairs nd-q-204
Перед выпуском и зачем
NODE_ENV=production = Express прячет стек ошибок и работает быстрее
npm ci --omit=dev = без лишних пакетов
пользователь node в Docker = не от имени root
engines в package.json = все на одной версии Node.js
> И один пункт без слов: проверь, что резервная копия базы восстанавливается.
```

```compare express
process.on('SIGTERM', () => server.close());
=== aspnet
app.Lifetime.ApplicationStopping.Register(() => log.LogInformation("закрываемся"));
> Ждёт начатые запросы сам, срок задаёт `ShutdownTimeout`.
=== fastapi
fastapi run main.py
> Uvicorn сам поймает `SIGTERM`, доделает запросы и вызовет код после `yield` в `lifespan`.
=== django
gunicorn station.wsgi --graceful-timeout 30
> Прощается не Django, а сервер перед ним.
=== spring
server.shutdown=graceful
> Одна строка настроек, в новых версиях так по умолчанию.
```

```work
Маленький Dockerfile
Берут `node:26-slim`, сначала копируют `package*.json` и делают `npm ci`, потом код: так пакеты не ставятся заново при каждой правке. Запускают прямо `CMD ["node", "server.js"]`, а не `npm start`: `npm` не всегда передаёт `SIGTERM` дальше, и твоё вежливое прощание никто не услышит.
```

## Что запомнить

- На `SIGTERM`: не пускать новых, доделать начатое, закрыть базу.
- `/live` про процесс, `/ready` про готовность принимать гостей.
- Память процесса не общая: сессии и кэш снаружи.
