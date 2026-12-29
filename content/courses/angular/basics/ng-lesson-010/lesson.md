# Рамка с содержимым: ng-content и ng-template

Окно, карточка, панель: рамка одна, внутри каждый раз разное. Передавать разметку строкой через `input` нельзя. Её вставляют **между тегами**.

## Архив Горизонта

Сэм печёт пироги в одной форме. Форма не знает, что внутри, и не спрашивает. Рен однажды положил туда шурупы. Форма не спросила.

## Место для чужой разметки

```angular run
import {Component, input} from '@angular/core';

@Component({
    selector: 'app-card',
    template: `
        <article>
            <header><b>{{ title() }}</b></header>
            <ng-content />
            <footer><ng-content select="[card-footer]">без подписи</ng-content></footer>
        </article>
    `,
    styles: `
        article { border: 1px solid silver; border-radius: 12px; padding: 12px; margin: 8px 0; }
        footer { margin-top: 8px; opacity: .7; }
    `,
})
export class Card {
    readonly title = input('');
}

@Component({
    selector: 'app-root',
    imports: [Card],
    template: `
        <app-card title="Пирог дня">
            <p>Вишня и немного терпения.</p>
            <small card-footer>испёк Сэм</small>
        </app-card>
        <app-card title="Суп">
            <p>Горячий, как вчерашний спор.</p>
        </app-card>
    `,
})
export class App {}
```

**`<ng-content />`** это место, куда встанет всё, что родитель положил между тегами. С **`select`** можно сделать несколько мест: сюда попадёт только подходящий тег. Текст внутри самого `ng-content` запасной, он виден, когда ничего не передали.

```quiz ng-q-101
Разметку для `Card` написали в `App`. Чьи данные видит `{{ price() }}` внутри неё?
- [x] `App`: где написано, оттуда и данные
- [ ] `Card`: там она показана
- [ ] Обоих
> Карточка только ставит готовое на место.
```

## Шаблон, который решает компонент

Список умеет ходить по данным, но не знает, как рисовать строку. Тогда родитель отдаёт **кусок шаблона**, а список вызывает его столько раз, сколько нужно.

```angular run
import {NgTemplateOutlet} from '@angular/common';
import {Component, contentChild, input, TemplateRef} from '@angular/core';

@Component({
    selector: 'app-menu',
    imports: [NgTemplateOutlet],
    template: `
        <ol>
            @for (dish of dishes(); track dish.name) {
                <li><ng-container [ngTemplateOutlet]="row()" [ngTemplateOutletContext]="{$implicit: dish}" /></li>
            }
        </ol>
    `,
})
export class Menu {
    readonly dishes = input.required<{name: string; price: number}[]>();
    readonly row = contentChild.required<TemplateRef<unknown>>('row');
}

@Component({
    selector: 'app-root',
    imports: [Menu],
    template: `
        <app-menu [dishes]="dishes">
            <ng-template #row let-dish>{{ dish.name }} · <b>{{ dish.price }} кр.</b></ng-template>
        </app-menu>
    `,
})
export class App {
    readonly dishes = [{name: 'Уха', price: 8}, {name: 'Пирог', price: 5}];
}
```

**`<ng-template>`** сам ничего не рисует, это заготовка. **`contentChild`** находит её внутри своих тегов, `ngTemplateOutlet` рисует. Через `let-dish` заготовка получает данные от списка.

```pairs
Что для чего?
<ng-content /> = Показать переданную разметку один раз
<ng-template> = Заготовка, которая сама не видна
contentChild = Найти то, что передал родитель
viewChild = Найти тег в своём шаблоне
<ng-container> = Обёртка, которая не оставляет тега
> Разница content и view: чужое, положенное между тегами, и своё.
```

```bug
Подпись не показывается внизу. Где ошибка?
---
<app-card title="Пирог">
    <p>Вишня</p>
    <small footer>испёк Сэм</small> <-
</app-card>
> `select="[card-footer]"` ищет атрибут `card-footer`. Подпись ушла в общее место вместе с абзацем.
```

```compare angular
<article><ng-content /></article>
=== react
function Card({children}) { return <article>{children}</article>; }
> Разметка приходит обычным пропсом `children`. Вторым местом станет ещё один пропс.
=== vue
<article><slot /></article>
> Места называются слотами. Данные для строки передают прямо в слот: `<slot :dish="dish" />`.
```

```work
ng-content не создаёт заново
Содержимое создаёт родитель, даже если карточка прячет `<ng-content>` под `@if`. Для вкладок с тяжёлыми графиками это лишняя работа. Тогда берут `ng-template`: его содержимое появится, только когда его нарисуют. Так устроены вкладки и окна в библиотеке Angular Material.
```

## Что запомнить

- `<ng-content />` принимает разметку родителя, `select` делит её по местам.
- `<ng-template>` это заготовка, её рисует тот, кому передали.
- Данные внутри вставленной разметки берутся у родителя.
