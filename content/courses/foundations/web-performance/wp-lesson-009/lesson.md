# Сто тысяч строк, а видно двадцать

Каждая строка на странице стоит памяти и времени, даже если её никто не видит. Тысяча строк ещё терпима. На десяти тысячах страница начинает задумываться перед каждым шагом.

## Архив Горизонта

Веру попросили показать архив. Она принесла его весь. Посетитель хотел одну справку и теперь живёт между буквами «К» и «Л». Письма ему носят.

## Рисуем только окно

Прокрути список. В нём сто тысяч папок, а элементов на странице всего пара десятков:

```html run
<div id="view"><div id="full"><div id="window"></div></div></div>
<p>Элементов на странице: <b id="count"></b></p>
<style>
    #view { height: 240px; overflow: auto; border: 1px solid gray; }
    #full { position: relative; }
    #window { position: absolute; left: 0; right: 0; }
    #window div { height: 30px; line-height: 30px; padding: 0 8px; border-bottom: 1px solid #ddd; box-sizing: border-box; }
</style>

<script type="module">
    const total = 100_000;
    const rowHeight = 30;
    const view = document.querySelector('#view');
    const rows = document.querySelector('#window');
    document.querySelector('#full').style.height = `${total * rowHeight}px`;

    function draw() {
        const first = Math.max(0, Math.floor(view.scrollTop / rowHeight) - 3);
        const last = Math.min(total, first + Math.ceil(view.clientHeight / rowHeight) + 6);
        rows.style.transform = `translateY(${first * rowHeight}px)`;
        rows.innerHTML = Array.from({length: last - first}, (item, index) => `<div>Папка № ${first + index + 1}</div>`).join('');
        document.querySelector('#count').textContent = rows.children.length;
    }

    view.onscroll = draw;
    draw();
</script>
```

Приём называется **виртуализация**. Три части:

- **Полная высота**: пустой блок высотой во весь список, чтобы полоса прокрутки не врала.
- **Окно**: только видимые строки, сдвинутые на своё место.
- **Запас**: несколько строк сверху и снизу, чтобы при прокрутке не мелькала пустота.

```fill wp-q-091
Прокрутили на 900 пикселей, строка высотой 30. С какой строки начать?
---
const first = [[Math.floor(scrollTop / rowHeight)|Math.floor(scrollTop * rowHeight)]];
> 900 / 30 = 30. Тридцать строк уже ушли вверх, начинаем с тридцать первой, её номер в массиве 30.
```

## Сначала попробуй проще

Виртуализация ломает поиск по странице (Ctrl+F) и печать: нарисованного мало. Поэтому сначала спроси, нужны ли человеку сто тысяч строк. Чаще нужны поиск, фильтр и страницы.

Иногда хватает одной строки CSS:

```css
.row { content-visibility: auto; contain-intrinsic-size: auto 60px; }
```

Браузер не станет считать строки за экраном, но в странице они есть, и поиск их найдёт. `contain-intrinsic-size` это обещанная высота, иначе полоса прокрутки будет прыгать.

```pairs wp-q-092
Что выбрать
триста строк = просто нарисовать
пять тысяч карточек с картинками = content-visibility и loading="lazy"
сто тысяч строк журнала = виртуализация
сто тысяч товаров в магазине = поиск, фильтр и страницы
> Последнему никакая скорость не поможет: столько человек всё равно не посмотрит.
```

```quiz wp-q-093
Поле в строке теряет введённый текст, если прокрутить туда и обратно. Почему?
- [x] Строку удалили и нарисовали заново, а текст жил только в ней
- [ ] Браузер очищает поля при прокрутке
- [ ] Сработал `content-visibility`
> В виртуальном списке всё важное хранят в данных, а не в самой строке.
```

```compare react
const rows = useVirtualizer({count: 100_000, getScrollElement: () => view.current, estimateSize: () => 30});
=== angular
<cdk-virtual-scroll-viewport itemSize="30"><p *cdkVirtualFor="let row of rows">{{ row }}</p></cdk-virtual-scroll-viewport>
> Это часть Angular CDK, отдельно искать не надо.
=== vue
const {list, containerProps, wrapperProps} = useVirtualList(rows, {itemHeight: 30});
> Функция из VueUse. Для строк разной высоты берут TanStack Virtual.
```

```work
Ключи важнее, чем кажутся
Список тормозит и без ста тысяч строк. Частые причины: ключ по номеру вместо `id`, и при вставке сверху перерисовываются все; новая функция в каждой строке; сортировка при каждом вводе буквы. Сначала смотрят в профиль, кто перерисовался и зачем, и только потом тащат библиотеку.
```

## Что запомнить

- Рисуют видимые строки и небольшой запас.
- Полная высота держит честную полосу прокрутки.
- Сначала попробуй поиск, страницы и `content-visibility`.
