# Картинки по размеру

Картинки обычно весят больше всего остального вместе. И чаще всего именно картинка это LCP. Значит, начинать надо с неё.

## Архив Горизонта

Кай нарисовал афишу размером с дом, чтобы было видно с орбиты. Повесили её в телефоне. Телефон открыл афишу к вечеру и попросился на пенсию.

## Место, очередь, вес

```html run
<h1>Галерея станции</h1>
<img src="/examples/station.svg" alt="Станция ночью" width="400" height="220" fetchpriority="high">
<p>Ниже висят остальные работы Кая.</p>
<img src="/examples/lamp.svg" alt="Лампа над столом" width="160" height="160" loading="lazy">
<img src="/examples/cocoa.svg" alt="Кружка какао" width="160" height="160" loading="lazy">
```

- **`width` и `height`** занимают место заранее. Картинка приедет, а текст не прыгнет. Размер на экране всё равно решает CSS.
- **`fetchpriority="high"`** у главной картинки: эта важнее соседних.
- **`loading="lazy"`** у тех, что ниже экрана: загрузятся, когда человек до них долистает.

```bug wp-q-031
LCP стал хуже на секунду после «ускорения». Какая строка виновата?
---
<h1>Концерт на крыше</h1>
<img src="/poster.avif" alt="Афиша концерта" width="800" height="400" loading="lazy"> <-
<img src="/map.avif" alt="Как пройти" width="800" height="400" loading="lazy">
> Афиша видна сразу, а её попросили не спешить. Ленивыми делают только те картинки, которых на первом экране нет.
```

## Одна картинка, несколько размеров

```html
<img
    src="/poster-800.jpg"
    srcset="/poster-400.avif 400w, /poster-800.avif 800w, /poster-1600.avif 1600w"
    sizes="(max-width: 600px) 100vw, 800px"
    width="800" height="400" alt="Афиша концерта">
```

**`srcset`** перечисляет файлы и их ширину. **`sizes`** говорит, сколько места картинка займёт: на телефоне всю ширину, иначе 800 пикселей. Выбирает сам браузер. Он знает плотность экрана, а ты нет.

Посчитаем за него:

```html run
<label>Ширина места: <input id="slot" type="range" min="200" max="900" value="360"></label> <span id="size"></span><br>
<label>Плотность экрана: <input id="dpr" type="range" min="1" max="3" value="2"></label> <span id="times"></span>
<p>Нужно точек: <b id="need"></b>. Браузер возьмёт: <b id="file"></b></p>

<script type="module">
    const slot = document.querySelector('#slot');
    const dpr = document.querySelector('#dpr');
    const show = (id, text) => { document.querySelector(id).textContent = text; };

    function choose() {
        const need = slot.value * dpr.value;
        const width = [400, 800, 1600].find(item => item >= need) ?? 1600;
        show('#size', `${slot.value} px`);
        show('#times', `×${dpr.value}`);
        show('#need', need);
        show('#file', `poster-${width}.avif`);
    }

    slot.oninput = choose;
    dpr.oninput = choose;
    choose();
</script>
```

```pairs wp-q-032
Какой формат взять
фотография = AVIF, запасной WebP или JPEG
логотип, значок, схема = SVG
снимок экрана с текстом = WebP без потерь или PNG
длинная анимация = видео MP4, а не GIF
> AVIF часто вдвое легче JPEG того же качества. GIF на десять мегабайт это видео, которое не знает, что оно видео.
```

```quiz wp-q-033
На телефоне картинка занимает 390 пикселей, плотность экрана 3. Какой файл возьмёт браузер из 400, 800 и 1600?
- [ ] 400: места всего 390
- [ ] 800: посередине
- [x] 1600: нужно 1170 точек, и меньше не хватает
> Место умножают на плотность. Поэтому `sizes` с честной шириной так важен: ошибся вдвое, и телефон качает вчетверо больше.
```

```compare react
<Image src="/poster.jpg" alt="Афиша" width={800} height={400} priority />
> Это компонент Next.js: он сам сделает размеры и форматы. В чистом React пишут `<img>`.
=== angular
<img ngSrc="/poster.jpg" alt="Афиша" width="800" height="400" priority>
> `NgOptimizedImage` ещё и ругается, если забыть размеры.
=== vue
<NuxtImg src="/poster.jpg" alt="Афиша" width="800" height="400" sizes="100vw sm:800px" />
> Это модуль Nuxt. В чистом Vue пишут обычный `<img>`.
```

```work
Руками никто не режет
Размеры и форматы делает сервис картинок или сборка: ты кладёшь один большой оригинал, а адрес вида `/img/poster?w=800` отдаёт готовый файл. От тебя нужны `sizes` и `alt`. И проверка на входе: однажды редактор загрузит фото с камеры на 18 мегабайт. Обязательно загрузит.
```

## Что запомнить

- `width` и `height` держат место, пока картинка едет.
- Главной дают `fetchpriority="high"`, нижним `loading="lazy"`.
- Размер выбирает браузер из `srcset`, а `sizes` помогает ему.
