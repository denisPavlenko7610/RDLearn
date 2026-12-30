# Где рождается страница

React, Angular и Vue по умолчанию присылают почти пустой HTML и скрипт. Экран рисуется, когда скрипт приехал. Человек ждёт, а поисковик и предпросмотр ссылки в чате иногда не дожидаются совсем.

## Архив Горизонта

Аравинд заказал торт. Приехали мука, яйца и записка: «Соберите сами». Гости ждали три часа. Торт получился отличный, но праздновали его уже следующий день рождения.

## Четыре способа

- **CSR**: HTML собирает браузер. Просто, но первый экран поздно. Хорош для кабинета за входом.
- **SSR**: сервер собирает HTML на каждый запрос. Видно быстро, но серверу работа.
- **SSG**: HTML готов ещё при сборке сайта. Быстрее не бывает, если страница одна для всех.
- **Острова**: готовый HTML, а живые только отдельные куски вроде корзины.

После SSR страницу «оживляют»: скрипт находит готовые теги и подключает обработчики. Это **гидратация**. Подвигай ползунок и посмотри, кто когда виден и когда слышит:

```html run
<label>Скрипт весит <input type="range" id="size" min="50" max="1000" value="400" step="50"> <b id="kb"></b> КБ</label>
<table>
    <tr><th></th><th>Видно</th><th>Слышит клики</th></tr>
    <tr><th>CSR</th><td id="csr-see"></td><td id="csr-hear"></td></tr>
    <tr><th>SSR</th><td id="ssr-see"></td><td id="ssr-hear"></td></tr>
    <tr><th>SSG</th><td id="ssg-see"></td><td id="ssg-hear"></td></tr>
</table>
<style>td, th { padding: 4px 12px; border: 1px solid #bbb; }</style>

<script type="module">
    const size = document.querySelector('#size');
    const show = (id, ms) => { document.querySelector(id).textContent = `${(ms / 1000).toFixed(1)} с`; };

    function draw() {
        const script = size.value * 5;
        const data = 300;
        document.querySelector('#kb').textContent = size.value;
        show('#csr-see', 200 + script + data);
        show('#csr-hear', 200 + script + data);
        show('#ssr-see', 200 + data);
        show('#ssr-hear', 200 + data + script);
        show('#ssg-see', 200);
        show('#ssg-hear', 200 + script);
    }
    size.oninput = draw;
    draw();
</script>
```

Между «видно» и «слышит» прячется обидный промежуток: кнопка есть, а клик пропадает. Чем меньше скрипта, тем он короче.

```pairs wp-q-151
Что выбрать
блог, справка, страница товара = SSG
лента, своя для каждого = SSR
кабинет с графиками за входом = CSR
статья с одной живой картой = острова
> В одном приложении они уживаются: выбирают для каждой страницы отдельно.
```

```bug wp-q-152
После загрузки React ругается: «Hydration failed». Какая строка расходится с сервером?
---
function Greeting() {
    const time = new Date().toLocaleTimeString(); <-
    return <p>Доброе утро! Сейчас {time}</p>;
}
> На сервере было одно время, в браузере другое. То же самое бывает с `Math.random()` и `localStorage`. Такое показывают после первой отрисовки.
```

## Расскажи о себе

```html
<title>Билеты на Маяк | Станция Горизонт</title>
<meta name="description" content="Поезда каждый час, чай включён.">
<link rel="canonical" href="https://horizon.example/lighthouse">
<meta property="og:title" content="Билеты на Маяк">
<meta property="og:image" content="https://horizon.example/og/lighthouse.png">
```

`title` и `description` видны в поиске, `og:` рисует карточку ссылки в чатах. **`canonical`** называет главный адрес, если у страницы их несколько. А ещё поисковику нужны обычные ссылки `<a href>`: по кнопкам он не ходит.

```quiz wp-q-153
Каталог в сто страниц открывается только кнопкой «Показать ещё». Что увидит поисковик?
- [ ] Все сто
- [x] Первую: нажимать кнопки он не станет
- [ ] Ничего
> Дай ссылки `?page=2`, а кнопка пусть перехватывает их и подгружает на месте.
```

```compare react
export const metadata = {title: 'Билеты на Маяк'};
> Это Next.js. В React 19 можно писать `<title>` прямо в компоненте.
=== angular
export const serverRoutes = [{path: 'help', renderMode: RenderMode.Prerender}, {path: '**', renderMode: RenderMode.Server}];
> Режим отрисовки выбирают для каждого маршрута.
=== vue
export default defineNuxtConfig({routeRules: {'/help': {prerender: true}, '/me': {ssr: false}}});
> Правила по адресам есть в Nuxt.
```

```work
SSR не бесплатный
Сервер теперь надо кормить, обновлять и защищать, а код обязан работать и без `window`. Поэтому начинают с вопроса: ищут ли эту страницу в поиске и делятся ли ссылкой? Для внутренней панели ответ «нет», и CSR отлично живёт годами. Для магазина первый экран это деньги.
```

## Что запомнить

- Одинаковое для всех собирают заранее, личное на сервере или в браузере.
- Гидратация оживляет готовый HTML, и чем меньше скрипта, тем быстрее.
- У страницы есть `title`, описание и настоящие ссылки.
