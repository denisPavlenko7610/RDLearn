# Эффекты, доступ к тегам и жизнь компонента

Сигналы и вычисления описывают данные. Но иногда нужно именно **сделать**: сохранить, поставить курсор, запустить таймер.

## Архив Горизонта

Иона уходит, а радио играет. Утром на записи шесть часов прогноза погоды и одна удивлённая сова.

## effect

```angular run
import {Component, effect, signal} from '@angular/core';

@Component({
    selector: 'app-root',
    template: `
        <textarea [value]="note()" (input)="write($event)" rows="3" placeholder="Сова прилетела в 23:10…"></textarea>
        <p>Букв: {{ note().length }}</p>
    `,
})
export class App {
    readonly note = signal(localStorage.getItem('note') ?? '');

    constructor() {
        effect(() => {
            localStorage.setItem('note', this.note());
            console.log('сохранено', this.note().length);
        });
    }

    write(event: Event) {
        this.note.set((event.target as HTMLTextAreaElement).value);
    }
}
```

**`effect`** запускается сразу и потом каждый раз, когда изменится прочитанный внутри сигнал. Создают его в конструкторе или в поле класса.

```quiz ng-q-071
Нужно показать число букв. Подойдёт ли `effect`, который пишет в другой сигнал?
- [x] Нет, это `computed(() => this.note().length)`
- [ ] Да, это его работа
- [ ] Да, если добавить `untracked`
> Эффект нужен для мира снаружи: хранилище, карта, график, журнал. Из данных в данные ведёт `computed`.
```

## Дотянуться до тега

```angular run
import {afterNextRender, Component, ElementRef, viewChild} from '@angular/core';

@Component({
    selector: 'app-root',
    template: `
        <button (click)="search().nativeElement.focus()">Вернуть курсор</button>
        <input #search placeholder="Курсор уже здесь">
    `,
})
export class App {
    readonly search = viewChild.required<ElementRef<HTMLInputElement>>('search');

    constructor() {
        afterNextRender(() => this.search().nativeElement.focus());
    }
}
```

`#search` даёт тегу метку, **`viewChild`** находит его, `nativeElement` это сам элемент браузера. **`afterNextRender`** ждёт, пока страница нарисована: в конструкторе тегов ещё нет.

## Убрать за собой

```angular run
import {Component, DestroyRef, inject, signal} from '@angular/core';

@Component({
    selector: 'app-radio',
    template: `<p>📻 играет {{ seconds() }} с</p>`,
})
export class Radio {
    readonly seconds = signal(0);

    constructor() {
        const timer = setInterval(() => this.seconds.update(n => n + 1), 1000);
        inject(DestroyRef).onDestroy(() => {
            clearInterval(timer);
            console.log('радио выключено');
        });
    }
}

@Component({
    selector: 'app-root',
    imports: [Radio],
    template: `
        <button (click)="inRoom.set(!inRoom())">{{ inRoom() ? 'Уйти' : 'Вернуться' }}</button>
        @if (inRoom()) { <app-radio /> }
    `,
})
export class App {
    readonly inRoom = signal(true);
}
```

**`DestroyRef`** скажет, когда компонент убирают. А если таймер живёт в `effect`, у него есть своя очистка: `effect(onCleanup => onCleanup(() => clearInterval(timer)))`.

```pairs
Что когда сработает?
constructor = Класс создан, тегов ещё нет
afterNextRender = Страница нарисована первый раз
effect = Сразу и при каждой перемене сигналов
DestroyRef.onDestroy = Компонент убирают
> В старом коде вместо этого методы `ngOnInit`, `ngAfterViewInit`, `ngOnDestroy`.
```

```compare angular
effect(() => localStorage.setItem('note', this.note()));
=== react
useEffect(() => { localStorage.setItem('note', note); }, [note]);
> Зависимости перечисляют руками. Очистку возвращают из той же функции.
=== vue
watchEffect(() => localStorage.setItem('note', note.value));
> Почти одно и то же. Для «было и стало» во Vue есть `watch`.
```

```work
Эффектов должно быть мало
В хорошем приложении эффектов единицы: сохранить черновик, сменить тему страницы, обновить график чужой библиотеки. Если их десятки и они передают данные друг другу, экран начинает обновляться кругами. Почти всегда на их месте должны стоять `computed`, `linkedSignal` или `resource`.
```

## Что запомнить

- `effect` связывает сигналы с миром снаружи.
- `viewChild` находит элемент, `afterNextRender` ждёт его появления.
- Включил таймер — выключи в `onDestroy`.
