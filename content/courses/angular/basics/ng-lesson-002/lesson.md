# Привязки: скобки квадратные и круглые

Скобки в шаблоне показывают направление. Квадратные: данные **в** тег. Круглые: событие **из** тега.

## Архив Горизонта

Дельта подписывает провода стрелками. До этого провод «на лампу» полгода питал чайник. Чайник был против, лампа молчала.

## Туда и обратно

```angular run
import {Component, signal} from '@angular/core';

@Component({
    selector: 'app-root',
    template: `
        <button [disabled]="running()" [title]="hint">Починить</button>
        <button (click)="running.set(!running())">{{ running() ? 'Остановить' : 'Запустить' }}</button>
        <input (input)="say($event)" (keydown.enter)="log('Enter')" placeholder="напиши и нажми Enter">
        <p>{{ text() }}</p>
    `,
})
export class App {
    readonly hint = 'Насос второго яруса';
    readonly running = signal(true);
    readonly text = signal('');

    say(event: Event) {
        this.text.set((event.target as HTMLInputElement).value);
    }

    log(key: string) {
        console.log('нажали', key);
    }
}
```

- `[disabled]="running()"`: справа выражение, а не текст.
- `(click)="…"`: справа действие.
- **`$event`** это само событие браузера.
- `(keydown.enter)` слушает одну клавишу.

```pairs
Что получит тег?
title="hint" = Слово hint как есть
[title]="hint" = Значение поля hint
[attr.aria-label]="hint" = Атрибут, которого нет среди свойств
(click)="stop()" = Вызов метода при нажатии
> Квадратные скобки задают **свойство** элемента. Для атрибутов без свойства нужна приставка `attr.`.
```

## Классы и стили

```angular run
import {Component, signal} from '@angular/core';

@Component({
    selector: 'app-root',
    template: `
        <input type="range" max="100" [value]="heat()" (input)="set($event)">
        <p class="lamp" [class.hot]="heat() > 70" [class.cold]="heat() < 20">{{ heat() }} °C</p>
        <div class="bar" [style.width.%]="heat()"></div>
    `,
    styles: `
        .lamp { padding: 8px 12px; border-radius: 8px; background: lavender; }
        .hot { background: tomato; color: white; }
        .cold { background: lightskyblue; }
        .bar { height: 12px; border-radius: 6px; background: orange; }
    `,
})
export class App {
    readonly heat = signal(40);

    set(event: Event) {
        this.heat.set((event.target as HTMLInputElement).valueAsNumber);
    }
}
```

`[class.hot]` включает один класс по условию. `[style.width.%]` пишет стиль вместе с единицей измерения. Можно передать и объект: `[class]="{hot: heat() > 70}"`.

```quiz ng-q-021
Чем `[disabled]="false"` отличается от `disabled="false"`?
- [x] Первое включит кнопку, второе выключит: у атрибута важно только наличие
- [ ] Ничем
- [ ] Второе быстрее
> В обычном HTML любое значение `disabled` выключает кнопку, даже слово `false`.
```

```fill ng-q-022
Полоса шириной `size()` пикселей.
---
<div [[[style.width.px]|(style.width.px)|style.width]]="size()"></div>
> Данные идут в тег, поэтому скобки квадратные.
```

```compare angular
<p [class.hot]="heat() > 70" (click)="reset()">…</p>
=== react
<p className={heat > 70 ? 'hot' : ''} onClick={reset}>…</p>
> Направление видно по имени: `on…` это событие. Значения всегда в фигурных скобках.
=== vue
<p :class="{hot: heat > 70}" @click="reset">…</p>
> Двоеточие вместо квадратных скобок, собачка вместо круглых.
```

```work
Angular сам защищает вставленный текст
Всё, что показано через `{{ }}` и `[innerHTML]`, Angular очищает от опасных тегов. Обойти это можно методом `bypassSecurityTrustHtml`, и каждое его появление на ревью проверяют особо: через такую дыру в страницу попадает чужой скрипт.
```

## Что запомнить

- `[свойство]` данные внутрь, `(событие)` наружу.
- `[class.имя]` и `[style.имя.единица]` меняют вид по условию.
- Без скобок справа обычный текст.
