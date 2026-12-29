# Flexbox: всё в один ряд

Логотип слева, меню справа, всё на одной линии. Раньше на это уходил вечер и три хитрости. Теперь одна строка.

## Архив Горизонта

Рен развешивает инструменты на рейке. «Рейка одна, крючки двигаются. Хочешь — все слева, хочешь — поровну. Главное, не прибивать каждый гвоздями».

## Рейка и крючки

```html run
<style>
    .row {
        display: flex;
        flex-direction: [[row|column|row-reverse]];
        justify-content: [[flex-start|center|space-between|flex-end]];
        align-items: [[stretch|center|flex-end]];
        gap: [[8px|0|32px]];
        height: 160px;
        background: lavender;
    }
    .row div { padding: 12px; background: slateblue; color: white; }
    .row .tall { font-size: 32px; }
</style>
<div class="row">
    <div>Ключ</div>
    <div class="tall">Молот</div>
    <div>Плоскогубцы</div>
</div>
```

`display: flex` пишут **родителю**, а встают в ряд его прямые дети.

- `justify-content` раздаёт место вдоль ряда.
- `align-items` выравнивает поперёк.
- `gap` это промежуток только между элементами, по краям его нет.

Выбери `column` и посмотри, как «вдоль» и «поперёк» поменялись местами.

```pairs
Что написать?
Логотип слева, кнопка справа = justify-content: space-between
Иконка и текст на одной линии = align-items: center
Промежуток между кнопками = gap: 12px
Элементы друг под другом = flex-direction: column
> Сначала направление, потом всё остальное: от него зависит, что считать «вдоль».
```

```bug
Кнопки не встали в ряд. Где должно быть это свойство?
---
<style>
    .menu button { display: flex; } <-
</style>
<div class="menu">
    <button>Да</button>
    <button>Нет</button>
</div>
> `flex` пишут рейке, а не крючкам: `.menu { display: flex; }`.
```

## Точно посередине

```html run
<style>
    .stage {
        display: flex;
        justify-content: center;
        align-items: center;
        height: 140px;
        background: midnightblue;
        color: gold;
    }
</style>
<div class="stage">Мы открыты</div>
```

Знаменитая задача «поставить по центру» решается двумя строками.

```quiz html-q-131
Почему `align-items: center` не сдвинул элементы по вертикали?
- [x] Высота ряда равна высоте элементов, двигаться некуда
- [ ] Он работает только с текстом
- [ ] Нужен `!important`
> Без своей высоты ряд обтягивает содержимое. Свободного места нет, и выравнивать нечего.
```

```work
Flex почти в каждом компоненте
Кнопка с иконкой, шапка, строка таблицы, карточка с ценой внизу: открой любой сайт в инструментах браузера, и увидишь десятки `display: flex`. Рядом с ним инструменты показывают значок: нажми, и линии ряда нарисуются поверх страницы. Так ищут, кто на самом деле занял место.
```

## Что запомнить

- `display: flex` пишут родителю.
- `justify-content` вдоль, `align-items` поперёк.
- `gap` между элементами вместо отступов у каждого.
