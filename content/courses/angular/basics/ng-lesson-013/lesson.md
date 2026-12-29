# Загрузка данных: resource

Данные едут по сети. Пока едут, пользователь должен видеть ожидание. Не доехали, видеть ошибку. **`resource`** ведёт все эти состояния сам.

## Архив Горизонта

Иона отправляет заказ в хранилище, и час ничего не слышно. То ли несут, то ли потеряли, то ли читают сами. Обычно третье.

## Запрос, который следит за сигналом

```angular run
import {Component, resource, signal} from '@angular/core';

const shelves: Record<number, string> = {1: 'Атласы', 2: 'Лоции', 3: 'Сказки о совах'};
const pause = (ms: number) => new Promise(done => setTimeout(done, ms));

@Component({
    selector: 'app-root',
    template: `
        <button (click)="id.set(id() + 1)">Следующая полка</button>
        @if (book.isLoading()) {
            <p>⏳ Несут полку {{ id() }}…</p>
        } @else if (book.error()) {
            <p>⚠️ {{ book.error()!.message }} <button (click)="id.set(1)">Сначала</button></p>
        } @else {
            <p>📚 {{ book.value() }}</p>
        }
    `,
})
export class App {
    readonly id = signal(1);
    readonly book = resource({
        params: () => ({id: this.id()}),
        loader: async ({params}) => {
            await pause(600);
            if (!shelves[params.id]) throw new Error(`Полки ${params.id} нет`);
            return shelves[params.id];
        },
    });
}
```

- **`params`** говорит, от чего зависит запрос. Изменился сигнал, пошёл новый запрос.
- **`loader`** идёт за данными.
- `value()`, `error()`, `isLoading()`, `status()` это сигналы для шаблона.

```order
Нажали «Следующая полка».
1. Сигнал id стал 2
2. params пересчитаны
3. isLoading() истинно, на экране ожидание
4. loader вернул данные
5. value() обновился, ожидание исчезло
> Ни одной строки, которая вручную включает и выключает «загрузку».
```

## Старый ответ не победит

Человек быстро переключил две полки. Первый запрос медленный, второй быстрый. Без защиты поздний первый ответ затёр бы второй. `resource` **отменяет** прошлый запрос и слушает только последний. Чтобы отмена дошла и до сети, передай дальше `abortSignal`:

```ts
loader: ({params, abortSignal}) => fetch(`/api/books/${params.id}`, {signal: abortSignal}).then(r => r.json())
```

```quiz ng-q-131
`params` вернул `undefined`. Что сделает `resource`?
- [x] Подождёт, запроса не будет
- [ ] Выполнит запрос без параметров
- [ ] Перейдёт в ошибку
> Удобно для «пока ничего не выбрано»: `params: () => this.chosen()`.
```

```pairs
Что для чего?
book.reload() = Спросить ещё раз с теми же данными
book.set(x) = Показать своё значение, не дожидаясь сервера
book.hasValue() = Есть что показать, и ошибки нет
defaultValue: [] = Что показывать до первого ответа
> Чтение `value()` в состоянии ошибки бросает её. Поэтому сначала проверяют `error()` или `hasValue()`.
```

```bug
После ошибки страница ломается совсем. Какая строка виновата?
---
@if (book.isLoading()) { <p>Ждём…</p> }
<p>{{ book.value().title }}</p> <-
@if (book.error()) { <p>Не вышло</p> }
> Читают `value()`, не проверив, есть ли он. Ветки нужны через `@else`.
```

```compare angular
readonly book = resource({params: () => this.id(), loader: ({params}) => load(params)});
=== react
const {data, error, isPending} = useQuery({queryKey: ['book', id], queryFn: () => load(id)});
> Та же мысль из библиотеки TanStack Query. В чистом React промис читают через `use`.
=== vue
const {data, error, status} = await useFetch(() => `/api/books/${id.value}`);
> Это из Nuxt. В чистом Vue пишут `watch` с отменой или берут ту же TanStack Query.
```

```work
resource для чтения, а не для записи
Сохранить, удалить, оплатить через `resource` нельзя: он отменяет прошлый запрос, а отмена посреди сохранения это беда. Записи отправляют обычным вызовом по нажатию, потом зовут `reload()`. Для списков с кэшем и общими запросами в больших проектах берут TanStack Query, у неё есть версия для Angular.
```

## Что запомнить

- `params` следит за сигналами, `loader` идёт за данными.
- Сначала ожидание и ошибка, потом `value()`.
- `resource` читает, для записи он не подходит.
