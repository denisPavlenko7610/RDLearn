# Чтобы было видно и не укачивало

Светло-серый текст на белом выглядит благородно. На улице под солнцем он не выглядит никак. А вертящийся фон, который радует тебя, кого-то отправит лежать с головной болью.

## Архив Горизонта

Кай написал объявление белым по белому: «Стильно». Прочли его только привидения. На объявлении было расписание привидений, так что все остались довольны.

## Контраст это число

**Контраст** сравнивает яркость текста и фона: от 1 (не видно) до 21 (чёрное на белом). Правила **WCAG** просят не меньше **4,5** для обычного текста и **3** для крупного и для границ кнопок.

```html run
<label>Текст <input type="color" id="text" value="#9a9a9a"></label>
<label>Фон <input type="color" id="back" value="#ffffff"></label>
<p id="sample">Осторожно, краска</p>
<p>Контраст: <b id="ratio"></b></p>
<style>#sample { padding: 16px; font-size: 16px; border-radius: 8px; }</style>

<script type="module">
    function getLight(color) {
        const [red, green, blue] = [1, 3, 5]
            .map(start => parseInt(color.slice(start, start + 2), 16) / 255)
            .map(part => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4));
        return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    }

    function getContrast(first, second) {
        const [dark, light] = [getLight(first), getLight(second)].toSorted((a, b) => a - b);
        return (light + 0.05) / (dark + 0.05);
    }

    const text = document.querySelector('#text');
    const back = document.querySelector('#back');
    function show() {
        const sample = document.querySelector('#sample');
        sample.style.color = text.value;
        sample.style.background = back.value;
        const ratio = getContrast(text.value, back.value);
        document.querySelector('#ratio').textContent = `${ratio.toFixed(2)} ${ratio >= 4.5 ? '✓ читается' : '✗ мало'}`;
    }
    text.oninput = show;
    back.oninput = show;
    show();
</script>
```

Зелёный весит в формуле больше синего: глаз видит его ярче. Поэтому «на вид темнее» и «посчитал» не одно и то же.

```quiz wp-q-131
Поле с ошибкой отличается только красной рамкой. Кому это не поможет?
- [ ] Всем поможет
- [x] Тем, кто не различает красный и зелёный
- [ ] Только тем, кто не видит экран
> Таких мужчин примерно каждый двенадцатый. Добавь значок или слово: цвет никогда не работает один.
```

## Увеличение и палец

- Размеры текста задают в **`rem`**: человек увеличил шрифт в настройках, и сайт послушался. С `px` он не услышит.
- При увеличении до 200% ничего не должно обрезаться. Поэтому `min-height`, а не `height`.
- **`user-scalable=no`** не пиши: он запрещает приближать страницу пальцами.
- Кнопка под палец не меньше 24 на 24 пикселя, а лучше 44.

## Не укачай

Человек может попросить систему двигать поменьше. Страница узнаёт об этом так:

```css
.card { transition: transform 0.3s; }

@media (prefers-reduced-motion: reduce) {
    .card { transition: none; }
    html { scroll-behavior: auto; }
}
```

```pairs wp-q-132
О чём просит человек
prefers-reduced-motion = поменьше движения
prefers-color-scheme = светлая или тёмная тема
prefers-contrast = поярче отличай текст от фона
forced-colors = цвета выбрал я, не спорь
> Всё это медиазапросы. В коде их читает `matchMedia`.
```

```bug wp-q-133
Человек увеличил шрифт, и кнопка обрезала текст. Какая строка?
---
.button {
    font-size: 1rem;
    padding: 0.5rem 1rem;
    height: 32px; <-
}
> Текст вырос, а высота нет. С `min-height` кнопка подрастёт вместе с ним.
```

```compare react
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
> У Motion, бывшей Framer Motion, есть готовый `useReducedMotion()`.
=== angular
inject(BreakpointObserver).observe('(prefers-reduced-motion: reduce)')
> Служба из CDK умеет любые медиазапросы, не только ширину.
=== vue
const motion = usePreferredReducedMotion();
> Функция из VueUse следит за настройкой и обновляется сама.
```

```work
Цвета проверяют до вёрстки
Контраст дешевле чинить в палитре, чем на сорока страницах. Поэтому пары «текст и фон» проверяют один раз и называют: `text-main` на `surface`. В DevTools наведи на цвет текста, и увидишь число и галочки. А в эмуляции отображения можно посмотреть страницу глазами человека, который не различает цвета.
```

## Что запомнить

- Обычному тексту нужен контраст не меньше 4,5.
- Цвет никогда не работает один: добавь слово или значок.
- Размер в `rem`, движение по просьбе выключается.
