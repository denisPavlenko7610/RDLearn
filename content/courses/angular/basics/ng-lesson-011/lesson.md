# Директивы и трубы

Компонент это новый тег. А **директива** добавляет поведение тому, что уже есть. **Труба** оформляет значение перед показом.

## Архив Горизонта

Дельта не меняет двери. Он вешает на них датчики. Дверь та же, но теперь помнит, кто ею хлопнул.

## Готовые трубы

```angular run
import {CurrencyPipe, DatePipe, DecimalPipe, UpperCasePipe} from '@angular/common';
import {Component} from '@angular/core';

@Component({
    selector: 'app-root',
    imports: [CurrencyPipe, DatePipe, DecimalPipe, UpperCasePipe],
    template: `
        <p>{{ 'маяк' | uppercase }}</p>
        <p>{{ price | currency: 'EUR' }}</p>
        <p>{{ 3.14159 | number: '1.0-2' }}</p>
        <p>{{ day | date: 'dd.MM.yyyy HH:mm' }}</p>
    `,
})
export class App {
    readonly price = 1234.5;
    readonly day = new Date(2026, 11, 31, 23, 59);
}
```

Знак `|` читается как «пропусти через». После двоеточия настройки. Само значение не меняется, меняется только вид.

## Своя труба

```angular run
import {Component, Pipe, PipeTransform, signal} from '@angular/core';

@Pipe({name: 'plural'})
export class PluralPipe implements PipeTransform {
    readonly #rules = new Intl.PluralRules('ru');

    transform(count: number, one: string, few: string, many: string): string {
        const form = this.#rules.select(count);
        return `${count} ${form === 'one' ? one : form === 'few' ? few : many}`;
    }
}

@Component({
    selector: 'app-root',
    imports: [PluralPipe],
    template: `
        <p>{{ ships() | plural: 'корабль' : 'корабля' : 'кораблей' }}</p>
        <button (click)="ships.set(ships() + 1)">Ещё один</button>
    `,
})
export class App {
    readonly ships = signal(1);
}
```

Труба это класс с **`@Pipe`** и методом `transform`. Angular вызовет её снова, только когда изменится вход. Такую трубу называют **чистой**.

```quiz ng-q-111
Труба получает массив, в который добавили элемент через `push`. Что на экране?
- [x] Старое: ссылка на массив та же, и трубу не вызвали
- [ ] Новое
- [ ] Ошибка
> То же правило, что у сигналов: новое значение значит новая ссылка.
```

## Своя директива

```angular run
import {Component, Directive, input, signal} from '@angular/core';

@Directive({
    selector: '[appGlow]',
    host: {
        '(mouseenter)': 'near.set(true)',
        '(mouseleave)': 'near.set(false)',
        '[style.box-shadow]': 'near() ? `0 0 18px ${appGlow()}` : null',
    },
})
export class Glow {
    readonly appGlow = input('gold');
    readonly near = signal(false);
}

@Component({
    selector: 'app-root',
    imports: [Glow],
    template: `
        <p><button appGlow>Наведи мышь</button></p>
        <p><button appGlow="deepskyblue">И на меня</button></p>
    `,
})
export class App {}
```

У директивы нет шаблона. Поле **`host`** описывает, что сделать с тегом, на котором она стоит: слушать события в круглых скобках, задать свойства в квадратных.

```pairs
Что выбрать?
Повторяется кусок страницы = Компонент
Одно поведение нужно разным тегам = Директива
Значение надо показать красиво = Труба
Правило или данные нужны многим = Сервис
> Компонент тоже директива, только со своим шаблоном.
```

```compare angular
<button appGlow="gold">…</button> и {{ price | currency }}
=== react
<Glow color="gold"><button>…</button></Glow> и {formatPrice(price)}
> Вместо директивы компонент или свой хук, вместо трубы обычная функция.
=== vue
<button v-glow="'gold'">…</button> и {{ formatPrice(price) }}
> Свои директивы есть, фильтры убрали: пишут функцию или `computed`.
```

```work
Директивы собирают из директив
Библиотека Angular Aria даёт поведение вкладок, списков и меню готовыми директивами: клавиатура, фокус и роли для чтения с экрана уже внутри, а вид остаётся за тобой. Подключить чужую директиву к своему компоненту можно через `hostDirectives`, не копируя код.
```

## Что запомнить

- Директива добавляет поведение тегу через `host`.
- Труба оформляет значение: `{{ значение | имя: настройка }}`.
- Чистую трубу вызывают, только когда сменился вход.
