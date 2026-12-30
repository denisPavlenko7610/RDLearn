# Не спрашивай дважды

Человек открыл карточку, вернулся, открыл снова. Данные те же, а страница опять показывает «Загружаю…». **Кэш** хранит прошлый ответ и показывает его сразу. Трудное тут одно: понять, когда он устарел.

## Архив Горизонта

Рен спросил у насоса давление и записал на ладони. Удобно, не надо ходить. Через неделю давление на ладони было прежним, а насос давно взлетел. Теперь рядом с цифрой Рен пишет время. Ладони кончаются.

## Маленький кэш

```html run
<button data-id="1">Насос</button> <button data-id="2">Клапан</button>
<p></p>

<script type="module">
    const cache = new Map();
    const freshMs = 5000;

    async function getPart(id) {
        const saved = cache.get(id);
        if (saved && Date.now() - saved.time < freshMs) return saved.part;
        const part = await (await fetch(`/api/parts/${id}`)).json();
        cache.set(id, {part, time: Date.now()});
        return part;
    }

    document.querySelectorAll('button').forEach(button => {
        button.onclick = async () => {
            const part = await getPart(button.dataset.id);
            document.querySelector('p').textContent = `${part.name}: давление ${part.pressure}`;
        };
    });
</script>
<!-- server.js -->
export default request => {
    const isPump = request.url.endsWith('1');
    return Response.json({name: isPump ? 'Насос' : 'Клапан', pressure: Math.round(Math.random() * 90) + 10});
};
```

Нажми «Насос» трижды: запрос один. Подожди пять секунд, и уйдёт новый.

```quiz fs-q-081
Почему нельзя хранить ответ вечно?
- [ ] Закончится память
- [x] На сервере всё изменится, а страница не узнает
- [ ] Браузер запрещает
> Поэтому у кэша всегда два вопроса: сколько ответ свежий и кто его сбросит.
```

## Покажи старое, принеси новое

Лучший приём называется **stale-while-revalidate**: сразу показать сохранённое, а в фоне спросить сервер и тихо заменить. Человек не ждёт, а данные догоняют.

А когда человек сам что-то поменял, старый ответ **сбрасывают**: переименовал насос, значит, и карточка, и список насосов устарели.

```diagram
Экран <actor> | просит насос | страница
Кэш <data> | ответ и время | память страницы
Сервер <step> | знает правду | API
---
Экран -> Кэш
Кэш -> Сервер
---
1. Экран > Кэш: дай насос
2. Кэш > Экран: вот старый, держи пока
3. Кэш > Сервер: что нового?
4. Сервер > Кэш: давление уже 40
5. Кэш > Экран: замени цифру
> Ожидание спрятано, а правда всё равно приходит.
```

## Сервер помогает: ETag

```aspnet run
var app = WebApplication.CreateBuilder(args).Build();

app.MapGet("/api/pumps/1", (HttpRequest request, HttpResponse response) =>
{
    const string version = "\"v5\"";
    response.Headers.ETag = version;
    response.Headers.CacheControl = "no-cache";
    return request.Headers.IfNoneMatch == version
        ? Results.StatusCode(304)
        : Results.Ok(new { name = "Насос", pressure = 40 });
});
app.Run();
---
GET /api/pumps/1

GET /api/pumps/1
If-None-Match: "v5"
```

```text output
GET /api/pumps/1
200 OK
ETag: "v5"
Cache-Control: no-cache
{"name":"Насос","pressure":40}

GET /api/pumps/1
304 Not Modified
ETag: "v5"
Cache-Control: no-cache
```

**ETag** это номер версии ответа. Браузер сам пришлёт его в следующий раз, и сервер ответит `304`: «ничего нового», без тела. `no-cache` значит не «не храни», а «храни, но переспроси».

```pairs fs-q-082
Какой заголовок подойдёт
картинка с хешем в имени = max-age=31536000, immutable
список деталей = no-cache и ETag
личная страница = private, no-cache
номер одноразового кода = no-store
> Имя с хешем меняется вместе с файлом, поэтому хранить его можно хоть год.
```

```compare react
const {data} = useQuery({queryKey: ['part', id], queryFn: () => getPart(id), staleTime: 5_000});
queryClient.invalidateQueries({queryKey: ['part']});
=== angular
part = httpResource(() => `/api/parts/${this.id()}`);
part.reload();
> Большой кэш берут отдельно: у TanStack Query есть версия и для Angular.
=== vue
const {data} = useQuery({key: () => ['part', id.value], query: () => getPart(id.value)});
> Так пишут с Pinia Colada, она живёт рядом с хранилищем Pinia.
```

```work
Свой кэш пишут один раз, чтобы понять
В рабочем проекте берут TanStack Query, RTK Query или Pinia Colada. Там уже есть повторы, общий запрос на двух соседей и обновление при возврате на вкладку. От тебя нужны **ключи**: `['parts', {page: 2}]`. По ключу находят и сбрасывают ответ, так что о ключах договариваются всей командой.
```

## Что запомнить

- Кэш отвечает на два вопроса: сколько свежий и кто сбросит.
- Старое показывают сразу, новое приносят в фоне.
- ETag и `304` экономят тело ответа.
