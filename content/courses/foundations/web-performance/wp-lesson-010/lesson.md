# Выключай за собой свет

Страница открыта с утра и к обеду тормозит. Ничего не изменилось, но что-то копится: таймеры, подписки, забытые окна. А ещё есть события, которые случаются сотни раз в секунду.

## Архив Горизонта

Даша зажигала лампу в каждой комнате и шла дальше. К вечеру станцию было видно из космоса. Прилетели гости, решили, что праздник, и съели запас печенья.

## Частые события

Прокрутка, движение мыши и ввод сыплют события горстями. Поводи мышью по полю:

```html run
<div id="field">Поводи здесь мышью или пальцем</div>
<p>Событий: <b id="all">0</b>. С throttle: <b id="some">0</b>. С debounce: <b id="last">0</b></p>
<style>#field { height: 110px; display: grid; place-items: center; background: gold; color: black; touch-action: none; }</style>

<script type="module">
    const add = id => () => { document.querySelector(id).textContent++; };

    function throttle(action, ms) {
        let next = 0;
        return () => {
            if (performance.now() < next) return;
            next = performance.now() + ms;
            action();
        };
    }

    function debounce(action, ms) {
        let timer;
        return () => {
            clearTimeout(timer);
            timer = setTimeout(action, ms);
        };
    }

    const field = document.querySelector('#field');
    field.addEventListener('pointermove', add('#all'));
    field.addEventListener('pointermove', throttle(add('#some'), 200));
    field.addEventListener('pointermove', debounce(add('#last'), 300));
</script>
```

- **throttle**: не чаще, чем раз в N миллисекунд. Для прокрутки и перетаскивания.
- **debounce**: когда человек остановился. Для поиска и сохранения.

```pairs wp-q-101
Кого позвать
поиск по мере ввода = debounce, спросить после паузы
индикатор «прочитано 40%» = throttle, показывать по дороге
черновик письма = debounce, но хотя бы раз в минуту
одно нажатие «Купить» = никого, просто выключить кнопку
> Debounce ждёт конца, а throttle рассказывает по дороге.
```

## Что держит память

Мусор убирает сам браузер, но только то, до чего **никто не дотягивается**. Держат обычно трое:

- **таймер** `setInterval`, который забыли остановить;
- **слушатель** на `window` или `document` из закрытого окна;
- **хранилище** вроде `Map`, куда складывают и никогда не убирают.

Удобно выключать всё разом через один **`AbortController`**:

```javascript
function openPanel() {
    const life = new AbortController();
    const {signal} = life;
    window.addEventListener('resize', place, {signal});
    document.addEventListener('keydown', onKey, {signal});
    const timer = setInterval(refresh, 1000);
    signal.addEventListener('abort', () => clearInterval(timer));
    return () => life.abort();
}
```

```bug wp-q-102
Окно открыли и закрыли десять раз. Теперь каждое нажатие Escape срабатывает десятикратно. Какая строка не убирает за собой?
---
function close() {
    panel.remove();
    document.removeEventListener('keydown', event => closeOnEscape(event)); <-
}
> Это новая функция, браузер такую не знает и никого не снимет. Нужна та же самая, что отдавали в `addEventListener`, или `signal`.
```

```quiz wp-q-103
Кэш на `Map` растёт бесконечно. Что проще всего?
- [ ] Перезагружать страницу раз в час
- [x] Ограничить размер и выбрасывать самое старое
- [ ] Заменить `Map` на массив
> `Map` помнит порядок добавления, поэтому самый старый ключ это `map.keys().next().value`.
```

```compare react
useEffect(() => {
    const timer = setInterval(refresh, 1000);
    return () => clearInterval(timer);
}, []);
=== angular
interval(1000).pipe(takeUntilDestroyed()).subscribe(refresh);
> Подписка закончится вместе с компонентом.
=== vue
const timer = setInterval(refresh, 1000);
onUnmounted(() => clearInterval(timer));
> VueUse делает это сам: `useIntervalFn(refresh, 1000)`.
```

```work
Как поймать утечку
Открой **DevTools → Memory**, сними снимок. Открой и закрой окно десять раз, сними второй. В сравнении ищи то, чего стало ровно на десять больше. Помогает фильтр `Detached`: это элементы, которых нет на странице, но кто-то их держит. Браузер покажет цепочку, кто именно.
```

## Что запомнить

- throttle рассказывает по дороге, debounce ждёт конца.
- Включил таймер или слушатель, сразу реши, кто выключит.
- Хранилищу нужен предел.
