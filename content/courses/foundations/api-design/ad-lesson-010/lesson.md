# Кто пришёл и сколько ему можно

Открытая дверь удобна всем, включая тех, кому сюда не надо. API спрашивает три вещи: **кто ты**, **что тебе можно** и **не слишком ли часто ты стучишь**.

## Архив Горизонта

Роботу-садовнику дали ключ от всего: «чтобы не бегать». Он полил сад, коридор, библиотеку и главный сервер. Очень старался. Теперь его ключ открывает кран. Один кран.

## Чем представиться

```pairs ad-q-101
Кто стучит и что ему дать
сайт или приложение, где вошёл человек = OAuth 2.0: короткий токен от его имени
сервер партнёра = ключ API или токен самого сервиса
скрипт коллеги = личный токен с узкими правами и сроком
открытая погода = можно без входа, но с ограничением частоты
> Ключ, как и токен, шлют в заголовке, а не в адресе: адреса оседают в журналах.
```

## Что именно можно

Права называют парой «вещь и действие»: `orders:read`, `orders:write`. Их называют **scopes**.

```javascript run
const keys = {
    'k-garden': { name: 'садовник', scopes: ['tap:open'] },
    'k-shop': { name: 'магазин', scopes: ['orders:read', 'orders:write'] },
};

function check(key, need) {
    const owner = keys[key];
    if (!owner) return 401;
    return owner.scopes.includes(need) ? 200 : 403;
}

console.log(check('k-garden', 'tap:open'));
console.log(check('k-garden', 'server:water'));
console.log(check('nope', 'tap:open'));
```

```text output
200
403
401
```

```bug ad-q-102
Магазин увидел чужие заказы, хотя право orders:read у него честное.
---
app.get('/orders/:id', need('orders:read'), async (request, response) => {
    const order = await db.orders.find(request.params.id); <-
    response.json(order);
});
> Право читать заказы не значит «все заказы». Проверяй владельца: `find({ id, shopId: request.shop.id })`. Это самая частая дыра в API, её называют BOLA.
```

## Не так часто

**Ведро с жетонами**: в ведре до 10 жетонов, каждую секунду капает новый. Запрос забирает один. Пусто, значит, подожди.

```javascript run
const bucket = { tokens: 3, size: 3, perSecond: 1, at: 0 };

function allow(now) {
    bucket.tokens = Math.min(bucket.size, bucket.tokens + (now - bucket.at) * bucket.perSecond);
    bucket.at = now;
    if (bucket.tokens < 1) return false;
    bucket.tokens -= 1;
    return true;
}

console.log([0, 0, 0, 0, 1, 1].map(second => (allow(second) ? 'да' : '429')).join(' '));
```

```text output
да да да 429 да 429
```

Короткий всплеск проходит, а долгий поток упирается в скорость.

```quiz ad-q-103
Клиент получил 429. Как ему узнать, когда можно снова?
- [ ] Пробовать каждую секунду
- [x] Посмотреть заголовок `Retry-After`
- [ ] Написать в поддержку
> Сервер знает ответ, пусть и скажет: `Retry-After: 30`. Вежливые клиенты прибавляют к паузе немного случайности, чтобы не вернуться всем разом.
```

```compare express
app.use(rateLimit({ windowMs: 60_000, limit: 100 }));
=== aspnet
builder.Services.AddRateLimiter(o => o.AddFixedWindowLimiter("api",
    w => { w.PermitLimit = 100; w.Window = TimeSpan.FromMinutes(1); }));
> Встроено. Отказ по умолчанию 503, поменяй `RejectionStatusCode` на 429.
=== fastapi
@limiter.limit("100/minute")
> Пакет SlowAPI. Счётчики на несколько серверов держат в Redis.
=== django
"DEFAULT_THROTTLE_RATES": {"user": "100/min"}
> Счётчики лежат в кэше. С кэшем в памяти у каждого процесса они свои.
=== spring
bucket.tryConsume(1)
> Обычно берут библиотеку Bucket4j или шлюз перед приложением.
```

```work
Ключ утечёт
Не «если», а «когда»: его забудут в открытом репозитории. Готовятся заранее. У ключа узнаваемое начало, вроде `hz_live_`, и сканеры находят его сами. В базе лежит только хэш. У каждого клиента два места для ключей, чтобы поменять старый без остановки. И кнопка «отозвать», которая работает сразу.
```

## Что запомнить

- 401: не знаю тебя. 403: тебе нельзя. 429: слишком часто.
- Право на действие не заменяет проверку владельца.
- Ограничение говорит, когда вернуться.
