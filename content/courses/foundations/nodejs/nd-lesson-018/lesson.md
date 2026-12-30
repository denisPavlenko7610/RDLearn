# Тесты из коробки: node:test

Для тестов не нужно ничего ставить: **`node:test`** уже внутри, запускается командой `node --test`. А сервер проверяют честно: поднимают его и стучатся.

## Архив Горизонта

Сэм проверял обед лично. Съедал порцию и ждал час. Жив, значит, можно подавать. Обед подавали холодным, а Сэм стал круглым. Теперь у него есть таблица и термометр.

## Первый тест

```javascript run
import { test } from 'node:test';
import assert from 'node:assert/strict';

const getPrice = cups => cups * 50 * (cups >= 3 ? 0.9 : 1);

test('две чашки без скидки', () => {
    assert.equal(getPrice(2), 100);
});
test('с трёх чашек скидка', () => {
    assert.equal(getPrice(3), 150);
});
```

```text output
✔ две чашки без скидки
✖ с трёх чашек скидка
ℹ tests 2
ℹ pass 1
ℹ fail 1
```

Второй тест честно упал: ждали `150`, а вышло `135`. Ошибка тут в самом тесте, такое тоже бывает.

```pairs nd-q-181
Проверка и что она сравнивает
assert.equal = два простых значения
assert.deepEqual = объекты и массивы по содержимому
assert.throws = функция обязана бросить ошибку
assert.rejects = обещание обязано отказать
> Бери `node:assert/strict`: в нём `equal` это `===`. В старом варианте `'1'` равно `1`.
```

## Сервер на случайном порту

Порт **`0`** значит «любой свободный». Тогда тесты не мешают ни друг другу, ни запущенному сайту.

```javascript run
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from './app.js';

let server;
let base;
before(async () => {
    server = createApp({ find: async id => (id === 1 ? { id, name: 'улун' } : undefined) }).listen(0);
    await new Promise(done => server.once('listening', done));
    base = `http://localhost:${server.address().port}`;
});
after(() => server.close());

test('отдаёт чай', async () => {
    const answer = await fetch(`${base}/teas/1`);
    assert.equal(answer.status, 200);
    assert.deepEqual(await answer.json(), { id: 1, name: 'улун' });
});
test('чужой номер это 404', async () => {
    assert.equal((await fetch(`${base}/teas/7`)).status, 404);
});

// app.js
import express from 'express';

export function createApp(store) {
    const app = express();
    app.get('/teas/:id', async (request, response) => {
        const tea = await store.find(Number(request.params.id));
        if (!tea) return response.sendStatus(404);
        response.json(tea);
    });
    return app;
}
```

```text output
✔ отдаёт чай
✔ чужой номер это 404
ℹ tests 2
ℹ pass 2
ℹ fail 0
```

```quiz nd-q-182
Почему `createApp` не вызывает `listen` сам?
- [ ] Так короче
- [x] Чтобы тест выбрал свой порт и своё хранилище
- [ ] Express это запрещает
> `listen(3000)` живёт в отдельном файле `server.js`, а тест берёт `app.js`.
```

## Дублёры и часы

```javascript run
import { test } from 'node:test';
import assert from 'node:assert/strict';

const remind = (send, minutes) => setTimeout(() => send('пора есть'), minutes * 60_000);

test('напоминает через час', context => {
    context.mock.timers.enable({ apis: ['setTimeout'] });
    const send = context.mock.fn();

    remind(send, 60);
    assert.equal(send.mock.callCount(), 0);

    context.mock.timers.tick(3_600_000);
    assert.deepEqual(send.mock.calls[0].arguments, ['пора есть']);
});
```

```text output
✔ напоминает через час
ℹ tests 1
ℹ pass 1
ℹ fail 0
```

Час прошёл за миг. Дублёры из `context.mock` сами исчезнут после теста.

```bug nd-q-183
Тесты зелёные, но программа `node --test` не заканчивается.
---
before(() => {
    server = createApp(store).listen(0); <-
});
test('отвечает', async () => {
    const { port } = server.address();
    assert.equal((await fetch(`http://localhost:${port}`)).status, 200);
});
> Открытый сервер держит процесс живым. Добавь `after(() => server.close())`.
```

```compare express
const answer = await fetch(`${base}/teas/1`);
=== aspnet
var client = new WebApplicationFactory<Program>().CreateClient();
> Весь сервер поднимется в памяти, без порта.
=== fastapi
response = TestClient(app).get("/teas/1")
> Порт открывать не нужно: клиент зовёт приложение напрямую.
=== django
response = self.client.get("/teas/1")
> Клиент встроен, а база для каждого теста своя и чистая.
=== spring
mockMvc.perform(get("/teas/1")).andExpect(status().isOk());
> `MockMvc` зовёт контроллеры без сети.
```

```work
Какую базу брать в тестах
Массив вместо базы годится для правил. А запросы SQL проверяют на **настоящей** базе того же вида: её на минуту поднимают в Docker, для этого есть `testcontainers`. SQLite вместо PostgreSQL даёт ложное спокойствие: половина запросов у них разная. Вместо `node:test` часто встретишь Vitest или Jest, а мысли там те же.
```

## Что запомнить

- `node --test` и `node:assert/strict` уже есть.
- Приложение отдельно от `listen`, порт `0`.
- Открыл в `before`, закрой в `after`.
