# Не держи поток

Ожидание Node.js делает прекрасно. А вот **считать** в одном потоке значит держать всех. Одна сортировка на три секунды, и сайт молчит три секунды. У каждого.

## Архив Горизонта

Иона попросила сервер посчитать звёзды. Он сел считать. На кухне не открывался холодильник. Дверь не пускала Рена. Рен три секунды думал, что станция его разлюбила.

## Как это выглядит

```javascript run
const start = Date.now();
setTimeout(() => console.log('Рена пустили?', Date.now() - start < 40 ? 'вовремя' : 'поздно'), 5);

let stars = 0;
while (Date.now() - start < 60) stars++;
console.log('звёзды посчитаны', stars > 0);
```

```text output
звёзды посчитаны true
Рена пустили? поздно
```

Таймер просил 5 мс, а получил 60: поток был занят.

```pairs nd-q-061
Что ты пишешь и чем заменить
readFileSync на каждый запрос = readFile из node:fs/promises
JSON.parse файла в 200 МБ = читать потоком, по строке
цикл на миллионы шагов = рабочий поток
scryptSync при входе = scrypt с обратным вызовом
> Всё, что кончается на `Sync`, хорошо при запуске и плохо внутри запроса.
```

## Порциями

Иногда хватает делать паузы. `setImmediate` отдаёт очередь другим, а потом продолжает.

```javascript run
import { setImmediate as pause } from 'node:timers/promises';

async function sum(numbers) {
    let total = 0;
    for (let index = 0; index < numbers.length; index++) {
        total += numbers[index];
        if (index % 1000 === 999) await pause();
    }
    return total;
}

setImmediate(() => console.log('дверь открылась посреди расчёта'));
console.log('сумма', await sum(Array.from({ length: 5000 }, (_, index) => index)));
```

```text output
дверь открылась посреди расчёта
сумма 12497500
```

## Другой поток

Тяжёлое отдают **рабочему потоку**, `worker_threads`. У него свой цикл и своя память, общаются письмами. В браузере этот пример не запустить, а в твоём Node.js он заработает сразу.

```javascript
// app.js
import { Worker } from 'node:worker_threads';

const worker = new Worker(new URL('./stars.js', import.meta.url), { workerData: 5_000_000 });
worker.on('message', count => console.log('звёзд', count));

// stars.js
import { parentPort, workerData } from 'node:worker_threads';

parentPort.postMessage(countStars(workerData));
```

```quiz nd-q-062
Сервер по ночам делает из тысячи фотографий маленькие. Что лучше?
- [ ] Обернуть цикл в `async`
- [ ] `Promise.all` на тысячу фотографий
- [x] Несколько рабочих потоков, по одному на ядро
> `async` не делает расчёт параллельным: он всё так же идёт в одном потоке. На практике берут готовый пул, например `piscina`.
```

```bug nd-q-063
Функция асинхронная, а сервер всё равно замирает.
---
app.get('/report', async (request, response) => {
    const rows = await loadRows();
    rows.sort(compareVerySlowly); <-
    response.json(rows);
});
> `await` отпускает поток только на время ожидания базы. Сортировка это работа процессора. Пусть сортирует база, у неё для этого индекс.
```

```compare express
const worker = new Worker(new URL('./report.js', import.meta.url));
=== aspnet
var report = await Task.Run(() => Build(rows));
> Просто берёт другой поток из котла. Память общая, поэтому нужны замки.
=== fastapi
report = await run_in_process(build_report, rows)
> Своя обёртка над `ProcessPoolExecutor`. Долгое обычно отдают Celery.
=== django
build_report.delay(rows)
> Тяжёлое отдают отдельному процессу, чаще всего через Celery.
=== spring
@Async CompletableFuture<Report> build() { … }
> Метод уходит в другой поток, ответ вернётся позже.
```

```work
Сначала измерь
Перед тем как рубить код на потоки, смотрят профиль: `node --cpu-prof app.js`, потом файл открывают в Chrome DevTools. Чаще всего виновата не математика, а огромный `JSON.stringify`, жадное регулярное выражение или десять тысяч строк там, где просили двадцать.
```

## Что запомнить

- `async` помогает ждать, а не считать.
- Долгий расчёт дели на порции или отдавай потоку.
- Функции с `Sync` только при запуске.
