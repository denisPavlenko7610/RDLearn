# Кэш и метка версии

Клиент каждую минуту просит меню, а оно не меняется неделями. Можно каждый раз слать всё заново. А можно ответить одной строкой: «у тебя свежее». Для этого у ответа есть **метка**, `ETag`.

## Архив Горизонта

Кай и Вера правили одно меню. Кай убрал суп. Вера в это время добавила компот и сохранила старый лист. Суп вернулся. Кай убрал его снова. К вечеру суп снился обоим. Повар варил, не задавая вопросов.

## Не менялось

Сервер отдаёт меню и метку. В следующий раз клиент присылает метку обратно в `If-None-Match`.

```javascript run
let menu = { dishes: ['суп', 'чай'], version: 4 };

function get(headers) {
    const etag = `"v${menu.version}"`;
    if (headers['If-None-Match'] === etag) return { status: 304 };
    return { status: 200, etag, body: menu.dishes.join(', ') };
}

const first = get({});
console.log(first.status, first.body, first.etag);
console.log(get({ 'If-None-Match': first.etag }).status);
menu = { dishes: ['чай'], version: 5 };
console.log(get({ 'If-None-Match': first.etag }).status);
```

```text output
200 суп, чай "v4"
304
200
```

**304** значит «возьми своё, оно свежее». Тела в таком ответе нет.

```pairs ad-q-071
Заголовок и просьба к кэшу
Cache-Control: max-age=60 = минуту можно не спрашивать
Cache-Control: no-cache = хранить можно, но каждый раз спрашивай
Cache-Control: no-store = не хранить вовсе
Cache-Control: private = хранить только в браузере этого человека
> `no-cache` звучит как «не хранить», а значит «проверяй». На этом ошибаются даже опытные.
```

```bug ad-q-072
Гость вошёл и увидел чужой профиль.
---
app.get('/me', (request, response) => {
    response.set('Cache-Control', 'public, max-age=300'); <-
    response.json(profile(request.user));
});
> `public` разрешил общему кэшу перед сервером сохранить ответ и отдать его соседу. Личное отмечают `private` или `no-store`.
```

## Не затереть чужое

Та же метка спасает от истории с супом. При записи клиент говорит: «меняй, только если версия всё ещё моя». Это заголовок `If-Match`.

```diagram #3
Кай <actor> | читал версию 4
Меню <step> | сейчас версия 4
Вера <actor> | читала версию 4
---
Кай -> Меню: PUT, If-Match "v4"
Вера -> Меню: PUT, If-Match "v4"
---
1. Кай > Меню: метка совпала, суп убран, теперь версия 5
2. Вера > Меню: метка устарела, ответ 412
3. Вера: перечитала меню, увидела правку Кая и добавила компот
> Никто не ждал и ничего не блокировал. Это **оптимистичная блокировка**: спорят редко, а спор сразу видно.
```

```quiz ad-q-074
Правка пришла вообще без `If-Match`, а меню редактируют многие. Что ответить?
- [ ] 200 и записать
- [x] 428, попросить прислать метку
- [ ] 500
> 428 Precondition Required придуман для этого. Молча записать значит вернуть суп.
```

```compare express
app.set('etag', 'strong');
if (request.get('If-Match') !== etag) return response.sendStatus(412);
=== aspnet
return TypedResults.Ok(menu); // + app.UseOutputCache()
> `OutputCache` хранит ответы на сервере. Версию строки для записи даёт EF Core: `IsRowVersion()`.
=== fastapi
if request.headers.get("If-Match") != etag: raise HTTPException(412)
> Сам FastAPI `ETag` для JSON не считает.
=== django
@condition(etag_func=menu_etag)
> Один декоратор проверяет и `If-None-Match`, и `If-Match`.
=== spring
return ResponseEntity.ok().eTag("v4").body(menu);
> `ShallowEtagHeaderFilter` посчитает метку сам, но ответ всё равно соберётся целиком.
```

```work
Откуда взять метку
Самое простое: номер версии или время изменения строки в базе. Хэш ответа тоже годится, но чтобы его посчитать, ответ нужно собрать, и сэкономится только сеть. Для картинок и скриптов хэш кладут прямо в имя файла и разрешают хранить год: поменялся файл, поменялось и имя.
```

## Что запомнить

- `ETag` плюс `If-None-Match`: не слать одно и то же.
- `ETag` плюс `If-Match`: не затереть чужую правку.
- Личные ответы никогда не `public`.
