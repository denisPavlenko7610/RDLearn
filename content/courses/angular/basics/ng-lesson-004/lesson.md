# Входы, выходы и модель

Приложение это дерево компонентов. Родитель передаёт данные вниз, ребёнок сообщает наверх, что случилось.

## Архив Горизонта

Кай сообщает платформам время, а платформы жмут кнопку «поезд пришёл». Когда платформы сами правили часы, полдень наступал трижды.

## input и output

```angular run
import {Component, input, output, signal} from '@angular/core';

@Component({
    selector: 'app-platform',
    template: `
        <article>
            Платформа {{ number() }} · {{ hour() }}:00
            <button (click)="arrived.emit(number())">Поезд пришёл</button>
        </article>
    `,
})
export class Platform {
    readonly number = input.required<number>();
    readonly hour = input(12);
    readonly arrived = output<number>();
}

@Component({
    selector: 'app-root',
    imports: [Platform],
    template: `
        <app-platform [number]="1" [hour]="hour()" (arrived)="note($event)" />
        <app-platform [number]="2" [hour]="hour()" (arrived)="note($event)" />
        <p>{{ last() }}</p>
        <button (click)="hour.set(hour() + 1)">Час прошёл</button>
    `,
})
export class App {
    readonly hour = signal(9);
    readonly last = signal('Поездов не было');

    note(platform: number) {
        this.last.set(`Поезд на платформе ${platform} в ${this.hour()}:00`);
    }
}
```

- **`input()`** принимает данные. Это сигнал только для чтения: `number()`. **`input.required`** обязателен.
- **`output()`** сообщает о событии: `arrived.emit(…)`. Родитель ловит его круглыми скобками, данные лежат в `$event`.
- **`imports`** перечисляет компоненты, которые нужны шаблону. Забудешь, и Angular не узнает тег.

```order
Нажали «Поезд пришёл» на второй платформе.
1. Platform вызывает arrived.emit(2)
2. App ловит (arrived)
3. Метод note получает 2 из $event
4. Сигнал last получает новый текст
5. Абзац обновляется
> Платформа не знает, кто и зачем её слушает. Поэтому её можно поставить на любую страницу.
```

```quiz ng-q-041
Нужно внутри `Platform` увеличить `hour`. Как правильно?
- [x] Отправить событие, а менять будет родитель
- [ ] Вызвать `this.hour.set(…)`
- [ ] Прибавить прямо в шаблоне
> У входа нет `set`: данные принадлежат родителю.
```

## model: туда и обратно

Поля ввода и переключатели делают оба дела сразу. Для них есть **`model`**.

```angular run
import {Component, model, signal} from '@angular/core';

@Component({
    selector: 'app-stars',
    template: `
        @for (n of [1, 2, 3, 4, 5]; track n) {
            <button (click)="value.set(n)">{{ n <= value() ? '★' : '☆' }}</button>
        }
    `,
})
export class Stars {
    readonly value = model(0);
}

@Component({
    selector: 'app-root',
    imports: [Stars],
    template: `
        <app-stars [(value)]="mark" />
        <p>Оценка: {{ mark() }}</p>
        <button (click)="mark.set(5)">Поставить пять</button>
    `,
})
export class App {
    readonly mark = signal(3);
}
```

`[(value)]="mark"` связывает два сигнала в обе стороны. Скобки читаются как есть: данные внутрь и событие наружу. Сигнал передают **без вызова**.

```bug
Тег на странице есть, а внутри пусто. В консоли: «is not a known element». Где ошибка?
---
@Component({
    selector: 'app-root', <-
    template: `<app-stars [(value)]="mark" />`,
})
export class App { readonly mark = signal(3); }
> Нет `imports: [Stars]`. Каждый компонент сам перечисляет, чем пользуется его шаблон.
```

```compare angular
readonly hour = input(12); readonly arrived = output<number>();
=== react
function Platform({hour = 12, onArrived}: {hour?: number; onArrived: (n: number) => void}) {}
> И данные, и функция приходят обычными пропсами.
=== vue
const {hour = 12} = defineProps<{hour?: number}>(); const emit = defineEmits<{arrived: [n: number]}>();
> Очень похоже. Для пары в обе стороны там `defineModel`.
```

```work
Вход умеет преобразовать значение
`input(false, {transform: booleanAttribute})` позволяет писать `<app-card wide>` вместо `[wide]="true"`. А в старом коде входы и выходы это декораторы `@Input()` и `@Output()` с `EventEmitter`. Правило то же, но вход там обычное поле, поэтому следить за ним приходилось методом `ngOnChanges`.
```

## Что запомнить

- `input()` принимает, `output()` сообщает.
- `model()` и `[( )]` связывают значение в обе стороны.
- Используемые компоненты перечисляют в `imports`.
