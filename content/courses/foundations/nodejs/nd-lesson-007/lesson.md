# События: EventEmitter

Сервер, файл, поток, сам `process`: почти всё в Node.js умеет сообщать о себе **событиями**. Устроено это просто, и ты можешь сделать так же.

## Архив Горизонта

Мира объявляла обед лично каждому. К последнему она приходила на ужин. Ей подарили рупор. Теперь она кричит один раз. Рен слышит даже то, что объявят завтра.

## Рупор

```javascript run
import { EventEmitter } from 'node:events';

const kitchen = new EventEmitter();

kitchen.on('обед', dish => console.log('Кай бежит за блюдом:', dish));
kitchen.once('обед', () => console.log('Вера идёт один раз'));

console.log('начало');
kitchen.emit('обед', 'борщ');
kitchen.emit('обед', 'каша');
console.log('ушёл ли кто-то на танцы:', kitchen.emit('танцы'));
```

```text output
начало
Кай бежит за блюдом: борщ
Вера идёт один раз
Кай бежит за блюдом: каша
ушёл ли кто-то на танцы: false
```

- **`on`** подписывает, **`once`** на один раз, **`off`** отписывает.
- **`emit`** зовёт всех **сразу**, по порядку, и ждёт каждого. Никакой очереди тут нет.
- `emit` возвращает, был ли хоть один слушатель.

```predict nd-q-071
Слушатель спит. Кто первый?
---
import { EventEmitter } from 'node:events';
const bell = new EventEmitter();
bell.on('звонок', async () => {
    console.log('встаю');
    await null;
    console.log('встала');
});
bell.emit('звонок');
console.log('урок начался');
= встаю
= урок начался
= встала
> `emit` вызвал слушателя, но обещание никто не дождался. Асинхронных слушателей `emit` не ждёт.
```

## Имя error особенное

```javascript run crash
import { EventEmitter } from 'node:events';

const oven = new EventEmitter();
oven.on('готово', () => console.log('пирог'));
oven.emit('error', new Error('пригорел'));
console.log('сюда не дойдём');
```

Если на `error` никто не подписан, ошибка **роняет программу**. Специально: молчать о беде нельзя.

```quiz nd-q-072
Сервер иногда падает со словами `Unhandled 'error' event`. Что сделать?
- [ ] Обернуть весь файл в `try/catch`
- [x] Подписаться на `error` у того объекта, который сообщает: у потока, сокета, сервера
- [ ] Перезапускать каждый час
> `try/catch` ловит только то, что случилось внутри него сейчас. Событие придёт позже, из цикла.
```

## Событие как обещание

```javascript run
import { EventEmitter, once } from 'node:events';

const ship = new EventEmitter();
setTimeout(() => ship.emit('причалил', 'док 4'), 10);

const [dock] = await once(ship, 'причалил');
console.log('встречаем:', dock);
```

```text output
встречаем: док 4
```

`once` из модуля превращает событие в обещание, а событие `error` в отказ.

```bug nd-q-073
Память растёт с каждым запросом.
---
app.get('/news', (request, response) => {
    news.on('fresh', item => response.write(item)); <-
    response.flushHeaders();
});
> Гость ушёл, а слушатель остался. Отпишись, когда соединение закрылось: `request.on('close', () => news.off('fresh', send))`.
```

```compare javascript
kitchen.on('lunch', dish => eat(dish));
=== typescript
const kitchen = new EventEmitter<{ lunch: [dish: string] }>();
> Можно описать, какие события бывают и что в них лежит.
=== python
kitchen.connect(eat)
> Встроенного нет, берут `blinker` или пишут список функций сами.
=== csharp
kitchen.Lunch += dish => Eat(dish);
> События встроены в язык, подписка через `+=`.
=== java
kitchen.addListener(dish -> eat(dish));
> Чаще всего обычный список слушателей.
=== kotlin
kitchen.lunches.collect { dish -> eat(dish) }
> Поток событий `SharedFlow` из корутин.
=== swift
for await dish in kitchen.lunches { eat(dish) }
> События удобно читать как `AsyncStream`.
=== rust
while let Ok(dish) = lunches.recv().await { eat(dish); }
> Канал `broadcast` из Tokio: каждому своя копия.
=== go
for dish := range lunches { eat(dish) }
> Канал вместо события.
=== php c cpp
kitchen.lunch.connect(eat);
> В C++ это сигналы Qt или Boost, в PHP диспетчер событий из Symfony.
```

```work
Когда события, а когда вызов
Событие хорошо, когда отправителю **всё равно**, кто слушает: «заказ оплачен», а почта, склад и статистика разберутся. Если нужен ответ или порядок, пиши обычный вызов. Программа, где всё сделано событиями, похожа на дом с общим чатом: все всё слышат и никто не отвечает.
```

## Что запомнить

- `emit` вызывает слушателей сразу и по порядку.
- На `error` подписываются всегда.
- Подписался в запросе, отпишись при закрытии.
