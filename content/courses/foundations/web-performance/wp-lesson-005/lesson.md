# Чтобы ничего не прыгало

Человек целится в кнопку. Сверху приезжает баннер, всё съезжает, и палец попадает в «Удалить». Это и есть **CLS**, сдвиг раскладки. Лечится он почти всегда одинаково: место занимают заранее.

## Архив Горизонта

Лада повесила в вагоне полку и сказала коту, что она для книг. Кот прилёг. Книги приехали через час и подвинули кота на пол. С тех пор кот резервирует места заранее, везде и собой.

## Место до приезда

Нажми «Загрузить» слева и справа и следи за кнопкой «Купить»:

```html run
<div class="pair">
    <section>
        <h3>Как попало</h3>
        <div class="banner"></div>
        <p>Билет до Маяка <button>Купить</button></p>
    </section>
    <section>
        <h3>Место занято</h3>
        <div class="banner reserved"></div>
        <p>Билет до Маяка <button>Купить</button></p>
    </section>
</div>
<button id="load">Загрузить баннеры</button>
<style>
    .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .reserved { min-height: 90px; background: #e4e7ef; border-radius: 8px; }
    .banner span { display: grid; place-items: center; height: 90px; background: gold; color: black; border-radius: 8px; }
</style>

<script type="module">
    document.querySelector('#load').onclick = () => {
        setTimeout(() => {
            document.querySelectorAll('.banner').forEach(banner => {
                banner.innerHTML = '<span>Какао со скидкой!</span>';
            });
        }, 600);
    };
</script>
```

Серое место справа это **скелет**. Он говорит «тут что-то будет» и держит высоту.

```pairs wp-q-051
Как занять место
картинка = атрибуты width и height
видео или карта = aspect-ratio: 16 / 9
баннер, который может не приехать = min-height и скелет
сообщение об успехе = поверх страницы, а не над текстом
> Всё, что появляется после первого кадра, должно прийти на готовое место.
```

Сдвиг прощают, если человек сам его вызвал: нажал «Показать ещё», и список вырос. На это даётся полсекунды.

```quiz wp-q-052
Меню выезжает сбоку. Чем его двигать?
- [ ] `left`
- [ ] `margin-left`
- [x] `transform: translateX(…)`
> `transform` двигает готовую картинку элемента. Соседи остаются на местах, и раскладку браузер не пересчитывает.
```

## Шрифт, который опоздал

Свой шрифт это файл, и он едет. Пока его нет, браузер выбирает: спрятать текст или показать запасным. Скажи ему сразу:

```css
@font-face {
    font-family: 'Station';
    src: url('/fonts/station.woff2') format('woff2');
    font-display: swap;
    unicode-range: U+0400-04FF, U+0020-007F;
}

@font-face {
    font-family: 'Station Fallback';
    src: local('Arial');
    size-adjust: 106%;
}

body { font-family: 'Station', 'Station Fallback', sans-serif; }
```

- **`font-display: swap`**: сначала запасной, потом замена. Текст виден всегда.
- **`size-adjust`** подгоняет запасной под размер своего. При замене строки не прыгают.
- **`unicode-range`** и формат WOFF2: качаем только нужные буквы.

```bug wp-q-053
Текст статьи пропадает на три секунды, потом появляется. Какая строка виновата?
---
@font-face {
    font-family: 'Station';
    src: url('/fonts/station.woff2') format('woff2');
    font-display: block; <-
}
> `block` прячет текст и ждёт шрифт до трёх секунд. Читать надо сейчас, а красиво можно чуть позже.
```

```compare react
{banner ? <Banner data={banner} /> : <div className="skeleton" />}
=== angular
@defer { <app-banner /> } @placeholder (minimum 300ms) { <div class="skeleton"></div> }
> `minimum` не даёт скелету мигнуть на долю секунды.
=== vue
<Banner v-if="banner" :data="banner" /><div v-else class="skeleton"></div>
> Высоту скелета задают такой же, как у готового блока.
```

```work
Сначала спроси, нужен ли шрифт
Системный шрифт весит ноль и готов сразу. Если свой всё-таки нужен, хватает двух начертаний, а не девяти. Переменный шрифт держит все толщины в одном файле. Сдвиги ищут в **DevTools → Performance**: виновный подсвечен фиолетовым. И проверяют на медленной сети, на быстрой прыжков не видно.
```

## Что запомнить

- Место занимают до приезда содержимого.
- Двигают через `transform`, а не через `left` и отступы.
- Текст виден всегда: `font-display: swap` и подогнанный запасной шрифт.
