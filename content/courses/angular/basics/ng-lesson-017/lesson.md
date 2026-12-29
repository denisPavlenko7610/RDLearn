# Быстрое приложение: @defer и лишняя работа

Медленно бывает по двум причинам: слишком много **скачали** или слишком часто **считаем**. Лечат их по-разному.

## Архив Горизонта

Рен возит в подъёмнике весь инструмент станции «на всякий случай». До второго этажа едут девять минут. Случай был один, и нужна была отвёртка.

## Скачать позже

```angular run
import {Component} from '@angular/core';

@Component({selector: 'app-chart', template: `<p>📈 Тяжёлый график приехал</p>`})
export class Chart {}

@Component({
    selector: 'app-root',
    imports: [Chart],
    template: `
        <h3>Отчёт станции</h3>
        <button #more>Показать график</button>

        @defer (on interaction(more)) {
            <app-chart />
        } @placeholder {
            <p>Здесь будет график.</p>
        } @loading (after 100ms; minimum 300ms) {
            <p>⏳ Везём…</p>
        } @error {
            <p>Не довезли.</p>
        }
    `,
})
export class App {}
```

**`@defer`** выносит содержимое в отдельный файл. Его скачают, когда сработает условие.

```pairs
Когда загружать?
on viewport = Блок показался на экране
on interaction = По нажатию или вводу
on idle = Браузеру нечем заняться
on hover = Навели мышь, значит, скоро нажмут
when ready() = Условие из кода стало истинным
> `prefetch on idle` скачает заранее, а покажет по основному условию.
```

```quiz ng-q-171
Стоит ли обернуть в `@defer` заголовок и первый экран?
- [x] Нет, их ждут сразу. Откладывают то, что ниже и тяжелее
- [ ] Да, всё станет быстрее
- [ ] Да, если добавить `@loading`
> Человек увидит заглушку вместо главного, а потом страница прыгнет.
```

## Считать реже

```angular run
import {Component, computed, signal} from '@angular/core';

@Component({
    selector: 'app-root',
    template: `
        <p>Самый длинный (метод): {{ longest() }}</p>
        <p>Самый длинный (computed): {{ longestOnce() }}</p>
        <button (click)="clicks.set(clicks() + 1)">Нажато {{ clicks() }}</button>
    `,
})
export class App {
    readonly clicks = signal(0);
    readonly names = signal(['Кай', 'Аравинд', 'Мира']);

    longest() {
        console.log('метод считает');
        return this.names().reduce((a, b) => (b.length > a.length ? b : a));
    }

    readonly longestOnce = computed(() => {
        console.log('computed считает');
        return this.names().reduce((a, b) => (b.length > a.length ? b : a));
    });
}
```

Нажимай и смотри в консоль. Метод в шаблоне вызывают при **каждой** перерисовке, а `computed` только когда изменились `names`.

```bug
Список из тысячи строк тормозит при каждом нажатии. Какая строка виновата?
---
<button (click)="open.set(!open())">Меню</button>
@for (row of sortByDate(rows()); track row.id) { <-
    <li>{{ row.title }}</li>
}
> Сортировка идёт при любой перерисовке, даже из-за меню. Её место в `computed`.
```

```order
Страница тормозит. С чего начать?
1. Измерить: вкладка Performance и Angular DevTools
2. Найти одно самое дорогое место
3. Исправить его
4. Измерить ещё раз
> Без первого шага оптимизируют то, что и так быстрое.
```

```compare angular
@defer (on viewport) { <app-chart /> } @placeholder { <p>…</p> }
=== react
const Chart = lazy(() => import('./Chart')); <Suspense fallback={<p>…</p>}><Chart /></Suspense>
> Условие «показалось на экране» пишут сами или берут готовый хук.
=== vue
const Chart = defineAsyncComponent({loader: () => import('./Chart.vue'), hydrate: hydrateOnVisible()});
> Асинхронный компонент загрузится при первом показе, а `hydrate` работает вместе с серверным рендером.
```

```work
Картинки обычно тяжелее кода
Для них есть `NgOptimizedImage`: пишешь `ngSrc` вместо `src`, и Angular требует размеры, откладывает невидимое и торопит главное фото через `priority`. А за весом сборки следят бюджеты в `angular.json`: превысили, и сборка падает. Это честнее, чем обещание «потом уменьшим».
```

## Что запомнить

- `@defer` загружает тяжёлое, когда оно понадобится.
- Дорогое вычисление живёт в `computed`, а не в методе шаблона.
- Сначала измерь, потом чини.
