# Дорога до первого кадра

Браузер получил HTML, но экран ещё белый. Он чего-то ждёт. Узнаешь чего, и страница появится раньше, хотя ни один файл не стал меньше.

## Архив Горизонта

Арсен не открывал станцию, пока не приедут все: пассажиры, буфет и духовой оркестр. Оркестр опаздывал. Пассажиры разошлись. Оркестр сыграл для буфета.

## Как рождается кадр

```diagram
HTML <data> | первым пришёл | текст
DOM <step> | дерево тегов | что на странице
CSS <data> | второй файл | стили
Кадр <step> | место и краски | то, что видно
---
HTML -> DOM: разбор
CSS -> Кадр
DOM -> Кадр
---
1. HTML > DOM: читаю сверху вниз
2. DOM > Кадр: дерево готово, но жду стили
3. CSS > Кадр: стили пришли, рисую
> Без стилей браузер рисовать не станет: показать голый текст и тут же переодеть было бы хуже.
```

Стили **блокируют отрисовку**. А обычный `<script src>` в `<head>` **останавливает разбор**: вдруг он что-то допишет в страницу. Весь HTML ниже ждёт, пока скрипт скачается и выполнится.

Поиграй с галочками. Меньше синего ожидания, раньше зелёная черта:

```html run
<label><input type="checkbox" id="defer"> скрипту добавили defer</label><br>
<label><input type="checkbox" id="preload"> картинке добавили preload</label>
<div id="chart"></div>
<p id="total"></p>
<style>
    #chart { margin-top: 12px; border-left: 2px solid gray; }
    .bar { height: 22px; margin: 4px 0; background: cornflowerblue; color: black; white-space: nowrap; }
    .bar.done { background: mediumseagreen; width: 4px; }
</style>

<script type="module">
    const defer = document.querySelector('#defer');
    const preload = document.querySelector('#preload');

    function draw() {
        const script = {name: 'app.js', start: 200, end: 1100};
        const css = {name: 'site.css', start: 200, end: 600};
        const first = defer.checked ? css.end : Math.max(css.end, script.end);
        const imageStart = preload.checked ? 200 : first;
        const image = {name: 'hero.avif', start: imageStart, end: imageStart + 700};
        const main = Math.max(first, image.end);
        const bars = [{name: 'index.html', start: 0, end: 200}, css, script, image];
        const toBar = ({name, start, end}) =>
            `<div class="bar" style="margin-left:${start / 5}px;width:${(end - start) / 5}px">${name}</div>`;
        const mark = (time, text) => `<div class="bar done" style="margin-left:${time / 5}px">&nbsp; ${text}</div>`;
        document.querySelector('#chart').innerHTML =
            bars.map(toBar).join('') + mark(first, 'первый кадр') + mark(main, 'главная картинка');
        document.querySelector('#total').textContent = `Первый кадр: ${first} мс. Главная картинка: ${main} мс.`;
    }

    defer.onchange = draw;
    preload.onchange = draw;
    draw();
</script>
```

- **`defer`**: качай рядом, выполни, когда HTML прочитан. Порядок скриптов сохранится. `type="module"` ведёт себя так же.
- **`async`**: выполни, как только скачался. Порядка нет, годится для счётчиков.
- **`preload`**: этот файл точно нужен, начни качать сразу.
- **`preconnect`**: поздоровайся с чужим сервером заранее.

```quiz wp-q-021
Сколько файлов стоит пометить `preload`?
- [x] Один или два, без которых нет первого экрана
- [ ] Все, пусть качаются быстрее
- [ ] Ни одного, браузер умнее
> Если важно всё, не важно ничего: файлы начнут отбирать сеть друг у друга.
```

```bug wp-q-022
Страница белая две секунды. Какая строка держит всех?
---
<link rel="stylesheet" href="/site.css">
<script src="https://chat.example/widget.js"></script> <-
<script type="module" src="/app.js"></script>
> Виджет чата нужен одному человеку из ста, а ждут его все. Ему подойдёт `async` или загрузка по клику.
```

```order wp-q-023
Что произойдёт на странице с `defer`
1. Браузер начал читать HTML
2. Скрипт качается рядом, разбор идёт дальше
3. HTML прочитан до конца
4. Скрипт выполнился
5. Сработало событие DOMContentLoaded
> Скрипт с `defer` всегда застанет готовую страницу.
```

```compare react
preload('/hero.avif', {as: 'image'});
> Функция из `react-dom` добавит нужный `<link>` сама.
=== angular
<img ngSrc="/hero.avif" width="800" height="400" priority>
> `priority` включает и `fetchpriority`, и `preload` при отрисовке на сервере.
=== vue
useHead({link: [{rel: 'preload', as: 'image', href: '/hero.avif'}]});
> Это Unhead: сам Vue содержимым `<head>` не занимается.
```

```work
Сборщик уже многое сделал
Vite сам ставит `type="module"`, собирает стили и добавляет `modulepreload`. Поэтому виноват обычно не твой код, а чужой: счётчики, чаты, карты, реклама. Каждый приносит свой скрипт и ещё пять. В **DevTools → Network** отсортируй по домену и спроси команду, кто этим пользуется. Ответ часто «уже никто».
```

## Что запомнить

- CSS держит первый кадр, обычный скрипт держит разбор.
- `defer` и модули не мешают, `async` не ждёт порядка.
- `preload` ставят одному-двум главным файлам.
