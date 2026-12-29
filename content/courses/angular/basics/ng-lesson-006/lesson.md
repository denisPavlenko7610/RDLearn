# computed и linkedSignal

Сумма заказа, отфильтрованный список, «можно ли отправить»: такие значения не хранят, их вычисляют.

## Архив Горизонта

Марк держит итог в отдельной тетради и переписывает его после каждой покупки. Последняя покупка в тетрадь не попала. Это была тетрадь.

## Формула вместо копии

```angular run
import {Component, computed, signal} from '@angular/core';

@Component({
    selector: 'app-root',
    template: `
        <p>{{ price }} × {{ count() }} = {{ total() }}</p>
        <p>{{ note() }}</p>
        <button (click)="count.set(count() + 1)">Ещё один</button>
    `,
})
export class App {
    readonly price = 120;
    readonly count = signal(3);
    readonly total = computed(() => this.price * this.count());
    readonly note = computed(() => (this.total() > 500 ? 'доставка бесплатно' : `до бесплатной доставки ${500 - this.total()}`));
}
```

**`computed`** возвращает сигнал только для чтения. Зависимости он находит сам: запоминает, какие сигналы прочитал. Ответ хранит, пока они не изменились, а считает, только когда его прочитали.

```quiz ng-q-061
`total` не показан на странице и никем не прочитан. `count` изменили сто раз. Сколько раз посчитан `total`?
- [x] Ни разу
- [ ] Сто
- [ ] Один
> `computed` ленивый: нет читателя, нет и работы.
```

```bug
Компилятор и Angular против. Какая строка нарушает правила?
---
readonly total = computed(() => {
    const sum = this.items().reduce((a, b) => a + b, 0);
    this.saved.set(sum); <-
    return sum;
});
> Внутри `computed` только считают. Записывать в другие сигналы нельзя, Angular бросит ошибку.
```

## Выбор, который зависит от списка

Выбран второй док. Список сменился, второго дока больше нет. Обычный `signal` о списке не знает, а `computed` нельзя менять руками. Нужно нечто среднее: **`linkedSignal`**.

```angular run
import {Component, linkedSignal, signal} from '@angular/core';

@Component({
    selector: 'app-root',
    template: `
        <button (click)="docks.set(['А1', 'А2', 'А3'])">Север</button>
        <button (click)="docks.set(['Б1', 'Б2'])">Юг</button>
        <p>
            @for (dock of docks(); track dock) {
                <button (click)="chosen.set(dock)">{{ dock === chosen() ? '✅' : '▫️' }} {{ dock }}</button>
            }
        </p>
        <p>Выбран {{ chosen() }}</p>
    `,
})
export class App {
    readonly docks = signal(['А1', 'А2', 'А3']);
    readonly chosen = linkedSignal(() => this.docks()[0]);
}
```

Его можно менять через `set`, но как только изменится `docks`, он посчитает себя заново.

```pairs
Что выбрать?
Количество, которое вводит человек = signal
Итог из цены и количества = computed
Выбранный пункт, сбрасывается со списком = linkedSignal
Сохранить в хранилище при изменении = effect
> Сначала спроси: хранить, вычислить или сделать? Про `effect` следующий урок.
```

```compare angular
readonly total = computed(() => this.price() * this.count());
=== react
const total = price * count;
> Компонент и так вызывается заново. Помнить результат просят через `useMemo` или компилятор.
=== vue
const total = computed(() => price.value * count.value);
> Слово и смысл те же. Аналога `linkedSignal` нет, его собирают из `ref` и `watch`.
```

```work
computed это ещё и граница обновлений
Если новый результат равен старому, дальше никто не узнает о перемене. Поэтому `computed(() => this.cart().length > 0)` защищает кнопку от каждого изменения корзины. Так сложный экран разбивают на маленькие вычисления, и перерисовывается только то, что правда стало другим.
```

## Что запомнить

- `computed` считает из других сигналов и помнит ответ.
- Внутри него ничего не меняют.
- `linkedSignal` можно менять, но он сбрасывается вместе с источником.
