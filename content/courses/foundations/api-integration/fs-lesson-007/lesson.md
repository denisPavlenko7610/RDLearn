# Поиск, который не путается

Человек набирает «мята», и каждая буква улетает запросом. Четыре запроса, четыре ответа, и порядок ответов никто не обещал. Последним может прийти ответ на «м».

## Архив Горизонта

Зоя искала в справочнике мяту. Сначала справочник показал мяту, а через секунду передумал и показал мясорубку. Теперь в теплице растёт мята, а рядом крутится мясорубка. Обеим неловко.

## Гонка своими глазами

Введи «мята» быстро и дождись ответов. Чем короче запрос, тем дольше сервер думает.

```html run
<input placeholder="Что ищем?" aria-label="Поиск">
<p>Показано для: <b></b></p>

<script type="module">
    document.querySelector('input').oninput = async event => {
        const query = event.target.value;
        const response = await fetch(`/api/plants?q=${encodeURIComponent(query)}`);
        document.querySelector('b').textContent = (await response.json()).query;
    };
</script>
<!-- server.js -->
const wait = ms => new Promise(done => setTimeout(done, ms));

export default async function (request) {
    const query = new URL(request.url).searchParams.get('q');
    await wait(2000 - query.length * 400);
    return Response.json({query});
}
```

Это **гонка**: два запроса бегут, и побеждает не последний, а самый медленный.

## Два средства сразу

```html run
<input placeholder="Что ищем?" aria-label="Поиск">
<p>Показано для: <b></b></p>

<script type="module">
    let timer;
    let last = new AbortController();

    document.querySelector('input').oninput = event => {
        clearTimeout(timer);
        last.abort();
        timer = setTimeout(() => search(event.target.value), 300);
    };

    async function search(query) {
        last = new AbortController();
        try {
            const url = `/api/plants?q=${encodeURIComponent(query)}`;
            const response = await fetch(url, {signal: last.signal});
            document.querySelector('b').textContent = (await response.json()).query;
        } catch (error) {
            if (error.name !== 'AbortError') throw error;
        }
    }
</script>
<!-- server.js -->
const wait = ms => new Promise(done => setTimeout(done, ms));

export default async function (request) {
    const query = new URL(request.url).searchParams.get('q');
    await wait(2000 - query.length * 400);
    return Response.json({query});
}
```

- **Debounce**: ждём 300 мс тишины и только потом спрашиваем. Лишних запросов почти нет.
- **`AbortController`** отменяет прошлый запрос. Его ответ больше никогда не придёт на экран.
- Отмена бросает `AbortError`. Это не беда, показывать её не надо.

```quiz fs-q-071
Хватит ли одного debounce, без отмены?
- [ ] Да, запрос же останется один
- [x] Нет: пауза между словами, и два медленных запроса снова бегут рядом
- [ ] Да, если ждать подольше
> Debounce бережёт сервер, а от гонки спасает отмена.
```

```bug fs-q-072
Поиск «C#» всегда находит всё подряд. Какая строка портит запрос?
---
const query = input.value;
const response = await fetch(`/api/books?q=${query}`); <-
const books = await response.json();
> Всё после `#` браузер считает якорем и на сервер не шлёт. Нужен `encodeURIComponent(query)`.
```

## Сервер тоже может бросить

Когда страница отменила запрос, сервер узнаёт об этом через `CancellationToken`:

```csharp
app.MapGet("/api/plants", async (string q, Garden db, CancellationToken stop) =>
    await db.Plants.Where(plant => plant.Name.StartsWith(q)).Take(20).ToListAsync(stop));
```

База перестанет искать то, что уже никому не нужно. `Take(20)` здесь тоже не случайно: на экране поместится десяток.

```compare react
useEffect(() => {
    const stop = new AbortController();
    load(query, stop.signal);
    return () => stop.abort();
}, [query]);
=== angular
query$.pipe(debounceTime(300), switchMap(q => http.get('/api/plants', {params: {q}})))
> `switchMap` сам отменяет прошлый запрос.
=== vue
watch(query, async (value, old, onCleanup) => {
    const stop = new AbortController();
    onCleanup(() => stop.abort());
    await load(value, stop.signal);
});
> `onCleanup` сработает перед следующим поиском и при уходе с экрана.
```

```work
Поиск живёт в адресе
Запрос кладут в адрес страницы: `/plants?q=мята`. Тогда работает кнопка «Назад», а ссылку можно отправить другу. Ещё договариваются о мелочах: с какой буквы искать, что показать при пустой строке, что делать с «ничего не нашлось». Мелочи решают, похож ли поиск на живой.
```

## Что запомнить

- Ответы приходят не в том порядке, в каком ушли запросы.
- Debounce убирает лишнее, `AbortController` убирает старое.
- Текст в адресе всегда проходит через `encodeURIComponent`.
