# Условия и списки в шаблоне

Условие и цикл в шаблоне Angular выглядят как в обычном коде, только с собачкой впереди.

## Архив Горизонта

Иона вешает указатели: «здесь атласы», «здесь справочники», «здесь пусто». Раньше у пустой полки люди стояли дольше всего.

## @if и @for

```angular run
import {Component, signal} from '@angular/core';

@Component({
    selector: 'app-root',
    template: `
        <ul>
            @for (flight of flights(); track flight.id) {
                <li>
                    {{ $index + 1 }}. {{ flight.to }}
                    @if (flight.late > 10) {
                        <b>опаздывает на {{ flight.late }}</b>
                    } @else {
                        вовремя
                    }
                </li>
            } @empty {
                <li>Рейсов нет, можно поспать.</li>
            }
        </ul>
        <button (click)="departFirst()">Отправить первый</button>
    `,
})
export class App {
    readonly flights = signal([
        {id: 1, to: 'Маяк', late: 0},
        {id: 2, to: 'Порт', late: 15},
        {id: 3, to: 'Архив', late: 0},
    ]);

    departFirst() {
        this.flights.update(list => list.slice(1));
    }
}
```

- **`track flight.id`** говорит, как узнать строку после перемены. Без него шаблон не соберётся.
- **`@empty`** показывают, когда список пуст.
- **`$index`**, `$first`, `$last`, `$count` доступны внутри `@for` сами.

```quiz ng-q-031
Что лучше указать в `track` для списка задач с номерами?
- [x] `task.id`
- [ ] `$index`
- [ ] `task`
> Номер места меняется при удалении, а сам объект при каждом обновлении новый. Номер задачи остаётся с ней.
```

## Запомнить значение

```angular run
import {Component, signal} from '@angular/core';

type State = {kind: 'wait'} | {kind: 'ready'; ships: string[]} | {kind: 'failed'; reason: string};

@Component({
    selector: 'app-root',
    template: `
        @let now = state();
        @switch (now.kind) {
            @case ('wait') { <p>⏳ Спрашиваю порт…</p> }
            @case ('ready') { <p>⚓ Кораблей: {{ now.ships.length }}</p> }
            @case ('failed') { <p>⚠️ {{ now.reason }}</p> }
            @default never(now);
        }
        <button (click)="state.set({kind: 'ready', ships: ['Чайка', 'Кит']})">Ответ</button>
        <button (click)="state.set({kind: 'failed', reason: 'туман'})">Туман</button>
    `,
})
export class App {
    readonly state = signal<State>({kind: 'wait'});
}
```

**`@let`** даёт имя значению внутри шаблона. `@switch` понимает размеченное объединение: в ветке `ready` есть `ships`, а в `failed` есть `reason`. Строка `@default never(now)` просит компилятор напомнить о забытом случае.

```bug
Шаблон не соберётся. Какой строке чего-то не хватает?
---
<ul>
    @for (name of crew()) { <-
        <li>{{ name }}</li>
    }
</ul>
> Нет `track`. Для списка уникальных строк хватит `track name`.
```

```compare angular
@for (f of flights(); track f.id) { <li>{{ f.to }}</li> } @empty { <li>Пусто</li> }
=== react
{flights.length ? flights.map(f => <li key={f.id}>{f.to}</li>) : <li>Пусто</li>}
> Цикл это обычный `map`, роль `track` играет `key`, а пустой случай пишут сами.
=== vue
<li v-for="f in flights" :key="f.id">{{ f.to }}</li>
> Условия и циклы живут в атрибутах тега. Блока для пустого списка нет.
```

```work
В старом коде вместо этого звёздочки
До 17-й версии писали `*ngIf="ready; else wait"` и `*ngFor="let f of flights; trackBy: byId"`. Такой код работает и сейчас, но помечен устаревшим. Команда `ng generate @angular/core:control-flow` переписывает его в новые блоки сама.
```

## Что запомнить

- `@for` требует `track`, лучше всего `id`.
- `@empty` и `@else` не дают забыть пустой случай.
- `@switch` разбирает состояния, `@let` даёт имя значению.
