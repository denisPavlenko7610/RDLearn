# Grid: строки и столбцы

Flexbox раскладывает по одной линии. Когда важны и строки, и столбцы, берут сетку.

## Архив Горизонта

Аравинд натягивает нитки над макетом. «Три улицы вдоль, две поперёк. Дома потом сами найдут свои клетки».

## Столбцы

```html run
<style>
    .map {
        display: grid;
        grid-template-columns: [[1fr 1fr 1fr|200px 1fr|1fr 2fr]];
        gap: [[12px|0|32px]];
    }
    .map div { padding: 20px; background: slateblue; color: white; }
</style>
<div class="map">
    <div>Порт</div>
    <div>Центр</div>
    <div>Холмы</div>
    <div>Парк</div>
    <div>Депо</div>
</div>
```

`fr` это доля свободного места. `1fr 2fr` делит его на треть и две трети. Столбцов назвали три, а элементов пять: остальные сами перешли на новую строку.

Одинаковые столбцы пишут короче: `repeat(3, 1fr)`.

## Сетка, которая считает сама

```html run resize
<style>
    .map {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
        gap: 12px;
    }
    .map div { padding: 20px; background: teal; color: white; }
</style>
<div class="map">
    <div>Порт</div>
    <div>Центр</div>
    <div>Холмы</div>
    <div>Парк</div>
</div>
```

Эта строка читается так: поставь столько столбцов, сколько поместится, каждый не уже 150 пикселей, остаток раздай поровну. Подвигай ширину: число столбцов меняется само.

```quiz html-q-151
Чем сетка из `auto-fit` отличается от ряда с переносом?
- [x] Столбцы ровные и в последней строке
- [ ] Она работает быстрее
- [ ] Ей не нужен `gap`
> Во flex последняя одинокая карточка растянется на всю ширину. В сетке она останется в своём столбце.
```

## План страницы словами

```html run
<style>
    body {
        display: grid;
        grid-template-columns: 120px 1fr;
        grid-template-areas:
            "head head"
            "side main"
            "foot foot";
        gap: 8px;
    }
    header { grid-area: head; background: gold; }
    aside { grid-area: side; background: lavender; }
    main { grid-area: main; background: honeydew; }
    footer { grid-area: foot; background: silver; }
</style>
<header>Шапка</header>
<main>Содержание<br>в две строки</main>
<aside>Меню</aside>
<footer>Подвал</footer>
```

План нарисован прямо в стилях. Попробуй поменять `side` и `main` местами.

```pairs
Flex или grid?
Кнопки в шапке = flex в один ряд
Галерея карточек = grid с auto-fit
Шапка, меню, содержание, подвал = grid с областями
Иконка рядом с текстом = flex и align-items
> Одна линия — flex, строки и столбцы вместе — grid.
```

```bug
Карточка должна занять два столбца, а стоит в одном. Где ошибка?
---
.map { display: grid; grid-template-columns: repeat(3, 1fr); }
.wide { grid-row: span 2; } <-
> `grid-row` растягивает вниз. Вширь тянет `grid-column: span 2`.
```

```work
subgrid выравнивает карточки между собой
Заголовки карточек разной длины, а картинки под ними должны начинаться на одной линии. Раньше это считали скриптом. Теперь карточка берёт строки у общей сетки: `grid-template-rows: subgrid`. Свойство работает во всех современных браузерах, и целый класс хитростей ушёл в прошлое.
```

## Что запомнить

- `grid-template-columns` задаёт столбцы, `fr` делит свободное место.
- `repeat(auto-fit, minmax(150px, 1fr))` сама выбирает число столбцов.
- `grid-column: span 2` занимает два столбца.
