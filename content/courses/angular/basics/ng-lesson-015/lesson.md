# Потоки: RxJS рядом с сигналами

Сигнал хранит **значение сейчас**. **Поток** (Observable) это **череда событий во времени**: нажатия, сообщения чата, показания датчика. В Angular нужны оба.

## Архив Горизонта

Диспетчер набирает «Горизонт» и на каждую букву звонит в справочную. «Г?» «Го?» На «Гор» там просто перестали снимать трубку.

## Поиск, который не торопится

```angular run
import {Component, signal} from '@angular/core';
import {toObservable, toSignal} from '@angular/core/rxjs-interop';
import {debounceTime, delay, distinctUntilChanged, map, of, switchMap} from 'rxjs';

const ports = ['Горизонт', 'Горный', 'Маяк', 'Гавань'];
const ask = (word: string) => {
    console.log('запрос:', word);
    return of(ports.filter(port => port.toLowerCase().includes(word))).pipe(delay(200));
};

@Component({
    selector: 'app-root',
    template: `
        <input (input)="type($event)" placeholder="порт, например «го»">
        <ul>@for (port of found(); track port) { <li>{{ port }}</li> }</ul>
    `,
})
export class App {
    readonly word = signal('');
    readonly found = toSignal(
        toObservable(this.word).pipe(
            debounceTime(300),
            map(word => word.trim().toLowerCase()),
            distinctUntilChanged(),
            switchMap(word => ask(word)),
        ),
        {initialValue: ports},
    );

    type(event: Event) {
        this.word.set((event.target as HTMLInputElement).value);
    }
}
```

Набери слово быстро: в консоли будет один запрос, а не по одному на букву. Каждый шаг внутри **`pipe`** называют **оператором**.

```pairs
Что делает оператор?
debounceTime(300) = Ждёт, пока события затихнут на 300 мс
map(f) = Меняет каждое значение
filter(f) = Пропускает только подходящие
distinctUntilChanged() = Не пропускает повтор подряд
switchMap(f) = Начинает новый запрос и бросает прошлый
> `toObservable` делает из сигнала поток, `toSignal` возвращает обратно и сам отписывается.
```

## Подписка живёт, пока её не остановят

```angular run
import {Component, inject, signal} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {interval} from 'rxjs';

@Component({selector: 'app-buoy', template: `<p>🛟 качнулся {{ waves() }} раз</p>`})
export class Buoy {
    readonly waves = signal(0);

    constructor() {
        interval(500)
            .pipe(takeUntilDestroyed())
            .subscribe(count => {
                this.waves.set(count + 1);
                console.log('волна', count + 1);
            });
    }
}

@Component({
    selector: 'app-root',
    imports: [Buoy],
    template: `<button (click)="shown.set(!shown())">Буй</button> @if (shown()) { <app-buoy /> }`,
})
export class App {
    readonly shown = signal(true);
}
```

**`takeUntilDestroyed()`** закроет подписку вместе с компонентом. Убери строку, и волны будут стучать в консоль после ухода буя.

```quiz ng-q-151
Сохраняем черновики по одному, и ни один нельзя потерять. Подойдёт ли `switchMap`?
- [x] Нет, он бросит незаконченное сохранение. Нужен `concatMap`
- [ ] Да, он самый быстрый
- [ ] Да, если добавить `debounceTime`
> `switchMap` для поиска, `concatMap` для очереди, `mergeMap` для всех сразу, `exhaustMap` чтобы не пустить второе нажатие.
```

```bug
После ухода со страницы запросы продолжаются. Чего не хватает?
---
constructor() {
    interval(5000)
        .pipe(switchMap(() => this.load())) <-
        .subscribe(data => this.data.set(data));
}
> Последним оператором нужен `takeUntilDestroyed()`.
```

```compare angular
toSignal(toObservable(this.word).pipe(debounceTime(300), switchMap(ask)))
=== react
const slow = useDebounce(word, 300); useQuery({queryKey: ['ports', slow], queryFn: () => ask(slow)});
> RxJS подключают редко. Хватает хука с таймером и библиотеки запросов.
=== vue
const slow = refDebounced(word, 300); watch(slow, load);
> Готовые помощники есть в VueUse, у неё же есть мост к RxJS.
```

```work
Сигналы не отменили потоки
В новых проектах правило простое: состояние экрана в сигналах, события во времени в потоках, граница через `toSignal`. Старые проекты держат в потоках всё, а в шаблоне стоит `items$ | async`. Знак доллара в конце имени это договорённость: «здесь поток». На собеседовании по Angular почти всегда просят объяснить разницу между `switchMap`, `mergeMap`, `concatMap` и `exhaustMap`.
```

## Что запомнить

- Сигнал это значение сейчас, поток это события во времени.
- `switchMap` оставляет только последний запрос.
- Подписку закрывает `takeUntilDestroyed()`, а `toSignal` делает это сам.
