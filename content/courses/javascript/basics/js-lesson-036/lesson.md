# Несколько дел сразу

Страница грузит профиль, заказы и новости. По очереди это три секунды, вместе одна. Дела независимы, зачем им ждать друг друга?

## Архив Горизонта

Мира собирает сводки с постов. «Раньше обзванивала по одному. Пока дойду до последнего, у первого уже всё поменялось».

## Все вместе

```javascript run
const wait = (ms, value) => new Promise(resolve => setTimeout(() => resolve(value), ms));

const [roof, gate] = await Promise.all([
    wait(20, "крыша: ясно"),
    wait(10, "вход: тихо"),
]);

console.log(roof);
console.log(gate);
```

```text output
крыша: ясно
вход: тихо
```

Оба ожидания начались сразу, ответы пришли в порядке списка, а не в порядке готовности.

```diagram
Мира <actor> | ждёт сводки

крыша <step> | 20 мс
вход <step> | 10 мс
причал <step> | 15 мс

Promise.all <data> | все три ответа
---
Мира -> крыша
Мира -> вход
Мира -> причал
крыша -> Promise.all
вход -> Promise.all
причал -> Promise.all
---
1. Мира > крыша: Три звонка сделаны сразу, никто никого не ждёт.
2. вход > Promise.all: Первым ответил вход, но ответ ждёт остальных.
3. крыша > Promise.all: Последней ответила крыша. Теперь есть всё.
> Время равно самому долгому ответу, а не сумме.
```

```bug
Запросы идут по очереди, хотя не зависят друг от друга. Какая строка заставляет ждать лишнее?
---
const user = await loadUser();
const news = await loadNews(); <-
show(user, news);
> Новости начнут грузиться только после пользователя. `Promise.all([loadUser(), loadNews()])` запустит оба сразу.
```

## Если кто-то отказал

`Promise.all` падает с первой же ошибкой. Когда нужны и удачные ответы, берут `allSettled`:

```javascript run
const results = await Promise.allSettled([
    Promise.resolve("вход: тихо"),
    Promise.reject(new Error("крыша молчит")),
]);

for (const result of results) {
    console.log(result.status, result.value ?? result.reason.message);
}
```

```text output
fulfilled вход: тихо
rejected крыша молчит
```

```pairs
Какой способ подойдёт?
Без любого ответа страницы нет = Promise.all
Показать виджеты, которые загрузились = Promise.allSettled
Не ждать дольше секунды = Promise.race с таймером
Хватит первого ответившего сервера = Promise.any
> `race` берёт первого закончившего, даже с ошибкой. `any` ждёт первого успешного.
```

```predict js-q-361
Что появится?
---
const later = (ms, value) => new Promise(resolve => setTimeout(() => resolve(value), ms));
const all = await Promise.all([later(20, "а"), later(5, "б"), "в"]);
const first = await Promise.race([later(20, "а"), later(5, "б")]);
console.log(all.join(""), first);
= абв б
> Порядок в `all` от списка. Обычное значение «в» тоже подошло. А `race` отдал самого быстрого.
```

```quiz js-q-362
Нужно отправить тысячу писем. Почему не `Promise.all` на всю тысячу?
- [x] Тысяча запросов разом перегрузит сервер или упрётся в лимит
- [ ] `Promise.all` принимает не больше ста
- [ ] Ответы перепутаются
> Отправляют пачками по 10–20: следующая начинается, когда закончилась предыдущая.
```

```compare javascript
const [user, news] = await Promise.all([loadUser(), loadNews()]);
=== typescript
const [user, news] = await Promise.all([loadUser(), loadNews()]);
> Запись та же, TypeScript ещё и помнит тип каждого ответа.
=== python
user, news = await asyncio.gather(load_user(), load_news())
> `gather` это `all`, а `return_exceptions=True` это `allSettled`.
=== java
CompletableFuture.allOf(user, news).join();
> Ответы приходят сразу массивом, доставать их через `join()` по одному не нужно.
=== csharp
await Task.WhenAll(userTask, newsTask);
> `WhenAll` это `all`, `WhenAny` это `race`. Ответы разных типов приходят одним массивом.
=== cpp
auto user = std::async(loadUser);
auto news = std::async(loadNews);
show(user.get(), news.get());
> Потоки не создаются: ждут сеть и таймеры, а код выполняется по очереди.
=== c
pthread_create(&a, NULL, load_user, NULL);
pthread_create(&b, NULL, load_news, NULL);
> Потоков и блокировок нет: ожидание идёт в стороне, код выполняется по очереди.
=== php
[$user, $news] = await(all([loadUser(), loadNews()]));
> Библиотека не нужна, `Promise.all` встроен в язык.
=== go
go func() { users <- loadUser() }()
go func() { news <- loadNews() }()
> Вместо горутин и каналов один вызов, а ошибка любого сразу отклоняет всё.
=== kotlin
val user = async { loadUser() }
val news = async { loadNews() }
show(user.await(), news.await())
> Обещания начинают работать без `async { }`, но при ошибке одного остальные не отменятся.
=== swift
async let user = loadUser()
async let news = loadNews()
show(try await user, try await news)
> Вместо `async let` список обещаний, и при ошибке одного остальные не отменятся.
=== rust
let (user, news) = tokio::try_join!(load_user(), load_news())?;
> `try_join!` это `Promise.all`, только остальные запросы не отменятся.
```

```work
Таймаут нужен каждому запросу
Сервер завис, и страница крутит кружок вечно. Поэтому запросу дают срок. Для `fetch` есть готовое: `AbortSignal.timeout(5000)` не только перестаёт ждать, но и отменяет сам запрос. `race` с таймером только перестаёт ждать, а запрос продолжает работать впустую.
--- javascript
const response = await fetch("/api/news", { signal: AbortSignal.timeout(5000) });
```

## Что запомнить

- Независимые дела запускают вместе через `Promise.all`.
- `allSettled` ждёт всех и показывает, кто справился.
- Время равно самому долгому делу, а не сумме.
