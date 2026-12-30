# Четыре лица одного экрана

Макет всегда рисуют с данными. А люди чаще видят остальное: загрузку, пустой список, ошибку. У каждого экрана с сервером **четыре состояния**, и все их надо нарисовать.

## Архив Горизонта

Экран на станции показывал белый прямоугольник. Пассажиры решили, что это искусство, и приходили смотреть. Даша нашла причину: сервер выключен. Выставку закрыли, люди расстроились.

## Одно слово вместо трёх флагов

```html run
<button data-case="ok">Обычный день</button>
<button data-case="empty">Пустой склад</button>
<button data-case="broken">Сервер упал</button>
<section id="screen" aria-live="polite"></section>

<script type="module">
    const screen = document.querySelector('#screen');

    function show(state) {
        const views = {
            loading: () => 'Загружаю…',
            empty: () => 'Деталей пока нет. Закажи первую.',
            error: () => 'Не получилось загрузить. Попробуй ещё раз.',
            ready: () => state.parts.join(', '),
        };
        screen.textContent = views[state.status]();
    }

    async function load(name) {
        show({status: 'loading'});
        try {
            const response = await fetch(`/api/parts?case=${name}`);
            if (!response.ok) throw new Error(`Код ${response.status}`);
            const parts = await response.json();
            show(parts.length ? {status: 'ready', parts} : {status: 'empty'});
        } catch {
            show({status: 'error'});
        }
    }

    document.querySelectorAll('button').forEach(button => {
        button.onclick = () => load(button.dataset.case);
    });
    await load('ok');
</script>
<!-- server.js -->
const wait = ms => new Promise(done => setTimeout(done, ms));

export default async function (request) {
    await wait(600);
    const name = new URL(request.url).searchParams.get('case');
    if (name === 'broken') return Response.json({title: 'Ой'}, {status: 500});
    return Response.json(name === 'empty' ? [] : ['болт', 'гайка', 'линза']);
}
```

Состояние это **одно слово**: `loading`, `empty`, `error` или `ready`. С тремя отдельными флагами однажды окажется, что экран и загружается, и сломан, и готов одновременно.

```quiz fs-q-021
Почему `throw` внутри `try`, если ответ пришёл?
- [x] Чтобы код 500 и пропавшая сеть попали в одно место
- [ ] Иначе `response.json()` не сработает
- [ ] Так быстрее
> `fetch` сам на 500 не ругается. Бросив ошибку, мы обрабатываем обе беды одинаково.
```

## Чтобы не мигало

Если ответ приходит за 50 миллисекунд, надпись «Загружаю…» мелькнёт и испугает. Её показывают с задержкой: ждали дольше 200 мс, тогда и пишем. А на месте будущего списка рисуют **скелет**, серые полоски: страница не прыгает, когда придут данные.

```pairs fs-q-022
Что показать человеку
ответа нет дольше 200 мс = скелет или «Загружаю»
пришёл пустой список = что это значит и что сделать
код 500 или нет сети = извинение и кнопка «Ещё раз»
код 403 = «Сюда нельзя», без кнопки повтора
> Белый экран не подходит ни к одной строке.
```

```bug fs-q-023
Ошибку исправили, данные пришли, а надпись «Не получилось» осталась. Где промах?
---
async function load() {
    try {
        const parts = await getParts();
        list.textContent = parts.join(', ');
    } catch {
        error.hidden = false; <-
    }
}
> Надпись включают, но никто её не выключает. Когда экран рисует одна функция по одному слову, забыть нечего.
```

```compare react
if (status === 'loading') return <Skeleton />;
if (status === 'error') return <Retry onClick={load} />;
return <Parts items={parts} />;
=== angular
@if (parts.isLoading()) { <app-skeleton /> } @else if (parts.error()) { <app-retry /> } @else { … }
> Состояния уже лежат в `httpResource`.
=== vue
<Skeleton v-if="status === 'loading'" />
<Retry v-else-if="status === 'error'" @click="load" />
<Parts v-else :items="parts" />
> Ветки идут цепочкой, показана всегда ровно одна.
```

```work
Как увидеть плохие состояния
В браузере открой **DevTools → Network** и выбери медленную сеть или Offline. Запрос можно заблокировать правой кнопкой. Дизайнера просят рисовать все четыре состояния сразу, а в тестах подменяют ответ сервера. Иначе экран ошибки впервые увидят люди, а не команда.
```

## Что запомнить

- Состояний четыре: загрузка, пусто, ошибка, данные.
- Держи одно слово, а не набор флагов.
- У ошибки есть кнопка, у пустоты есть подсказка.
