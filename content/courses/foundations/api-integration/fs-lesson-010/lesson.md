# Бесконечная лента с концом

В базе сто тысяч записей, на экран помещается десять. Всё сразу слать нельзя, поэтому список отдают **страницами**. На экране они склеиваются в ленту, и склеивать надо без швов.

## Архив Горизонта

Иона читала журнал маяка с последней страницы. Пока листала, ветер вклеил новую. Все страницы съехали на одну, и запись о чайке она прочла дважды. Чайка в восторге.

## Почему номер страницы врёт

```aspnet run
var app = WebApplication.CreateBuilder(args).Build();
List<Note> notes = [.. Enumerable.Range(1, 6).Select(id => new Note(id, $"запись {id}"))];

app.MapPost("/api/notes", (Note note) => { notes.Add(note); });
app.MapGet("/api/by-page", (int page) =>
    notes.OrderByDescending(note => note.Id).Skip((page - 1) * 2).Take(2).Select(note => note.Id));
app.MapGet("/api/by-cursor", (int? before) =>
{
    var part = notes.Where(note => before is null || note.Id < before)
        .OrderByDescending(note => note.Id).Take(3).ToList();
    var items = part.Take(2).Select(note => note.Id).ToList();
    return new { items, next = part.Count > 2 ? items[^1] : (int?)null };
});
app.Run();

record Note(int Id, string Text);
---
GET /api/by-page?page=1
GET /api/by-cursor
POST /api/notes
{"id":7,"text":"ветер вклеил новую"}

GET /api/by-page?page=2
GET /api/by-cursor?before=5
```

```text output
GET /api/by-page?page=1
200 OK
[6,5]

GET /api/by-cursor
200 OK
{"items":[6,5],"next":5}

POST /api/notes
200 OK

GET /api/by-page?page=2
200 OK
[5,4]

GET /api/by-cursor?before=5
200 OK
{"items":[4,3],"next":3}
```

С номером страницы запись 5 пришла дважды: новая сдвинула всех. **Курсор** говорит иначе: «дай то, что старше записи 5». Сдвиг ему не страшен.

Сервер берёт на одну запись больше, чем отдаёт. Лишняя отвечает на вопрос «есть ли ещё?», и считать все сто тысяч не нужно.

## Лента на странице

```html run
<ul id="feed"></ul>
<p id="end">Загружаю…</p>
<style>li { height: 4.5rem; }</style>

<script type="module">
    const end = document.querySelector('#end');
    let next = '';
    let busy = false;

    async function loadMore() {
        if (busy || next === null) return;
        busy = true;
        const page = await (await fetch(`/api/notes?before=${next}`)).json();
        document.querySelector('#feed').append(...page.items.map(note =>
            Object.assign(document.createElement('li'), {textContent: note.text})));
        next = page.next;
        busy = false;
        if (next === null) {
            end.textContent = 'Это всё';
            watcher.disconnect();
        }
    }

    const watcher = new IntersectionObserver(([entry]) => entry.isIntersecting && loadMore());
    watcher.observe(end);
</script>
<!-- server.js -->
const wait = ms => new Promise(done => setTimeout(done, ms));

export default async function (request) {
    await wait(400);
    const before = Number(new URL(request.url).searchParams.get('before')) || 21;
    const ids = [1, 2, 3, 4, 5].map(step => before - step).filter(id => id > 0);
    return Response.json({
        items: ids.map(id => ({id, text: `Запись ${id}`})),
        next: ids.at(-1) > 1 ? ids.at(-1) : null,
    });
}
```

**`IntersectionObserver`** сообщает, что элемент показался на экране. Следим за последней строкой: увидели её, грузим дальше. Флаг `busy` не даёт спросить одно и то же дважды.

```quiz fs-q-101
Человек открыл запись из середины ленты и вернулся. Он снова наверху. Что поможет?
- [x] Хранить загруженные страницы и место прокрутки
- [ ] Грузить сразу всё
- [ ] Увеличить страницу до ста записей
> Кэш страниц из прошлых уроков решает и это. Не выйдет, тогда честнее кнопка «Показать ещё».
```

```pairs fs-q-102
Что выбрать для списка
лента новостей = курсор и подгрузка при прокрутке
таблица заказов у бухгалтера = номера страниц и точное число
результаты поиска = страница в адресе, чтобы ссылкой поделиться
десять тысяч строк на экране = рисовать только видимые
> Бухгалтеру нужна страница 14, а не ощущение полёта.
```

```compare react
const {data, fetchNextPage, hasNextPage} = useInfiniteQuery({queryKey: ['notes'], queryFn, getNextPageParam: page => page.next, initialPageParam: null});
=== angular
@defer (on viewport) { <app-next-page /> } @placeholder { <p>Загружаю…</p> }
> Блок загрузится, когда покажется на экране.
=== vue
useIntersectionObserver(end, ([entry]) => entry.isIntersecting && loadMore());
> Наблюдатель из VueUse сам отключится вместе с компонентом.
```

```work
Подвал, до которого не дойти
Бесконечная лента прячет подвал сайта: контакты убегают вместе с ней. И клавиатурой её не пройти до конца. Частый компромисс такой: две порции грузятся сами, дальше кнопка «Показать ещё». Длинные списки ещё и рисуют частями: библиотека держит в странице только видимые строки.
```

## Что запомнить

- Номер страницы съезжает, курсор нет.
- Сервер берёт на одну запись больше и знает, есть ли ещё.
- Флаг `busy` спасает от двойной загрузки.
