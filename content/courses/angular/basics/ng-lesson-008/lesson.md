# Сервисы и inject

Корзину видно в шапке и на странице товара. Данные и правила для неё не принадлежат ни одному экрану. Их кладут в **сервис**.

## Архив Горизонта

В каждом цеху свой ящик гаек, и в каждом не хватает одной. Рен завёл общий склад с окошком: попросил — выдали. Где лежит, спрашивать не нужно.

## Склад с окошком

```angular run
import {Component, computed, inject, Service, signal} from '@angular/core';

@Service()
export class Cart {
    readonly #items = signal<string[]>([]);
    readonly count = computed(() => this.#items().length);
    readonly text = computed(() => this.#items().join(', ') || 'пусто');

    add(item: string) {
        this.#items.update(list => [...list, item]);
    }
}

@Component({
    selector: 'app-badge',
    template: `<p>🧺 {{ cart.count() }}</p>`,
})
export class Badge {
    readonly cart = inject(Cart);
}

@Component({
    selector: 'app-root',
    imports: [Badge],
    template: `
        <app-badge />
        <button (click)="cart.add('карта')">Карта</button>
        <button (click)="cart.add('компас')">Компас</button>
        <p>{{ cart.text() }}</p>
    `,
})
export class App {
    readonly cart = inject(Cart);
}
```

- **`@Service()`** говорит: Angular сам создаст этот класс, один на всё приложение.
- **`inject(Cart)`** просит готовый экземпляр. `new Cart()` писать не нужно.

Компоненты `App` и `Badge` получили **один и тот же** объект. Это и есть **внедрение зависимостей** (dependency injection): класс говорит, что ему нужно, а не создаёт это сам.

```quiz ng-q-081
Что изменится, если в `Badge` написать `new Cart()`?
- [x] Появится вторая корзина, и счётчик останется нулём
- [ ] Ничего
- [ ] Будет быстрее
> Смысл внедрения как раз в общем экземпляре и в том, что его можно подменить.
```

## Почему не просто общий файл

Сервису тоже можно дать другой сервис, а в проверке подменить его на простую заглушку. Класс, который просит `inject(Clock)`, не знает, настоящие это часы или те, что всегда показывают полдень.

```angular run
import {ApplicationConfig, Component, inject, Service} from '@angular/core';

@Service()
export class Clock {
    hour() {
        return new Date().getHours();
    }
}

@Service()
export class Greeter {
    readonly #clock = inject(Clock);
    hello() {
        return this.#clock.hour() < 12 ? 'Доброе утро' : 'Добрый день';
    }
}

@Component({selector: 'app-root', template: `<h3>{{ greeter.hello() }}!</h3>`})
export class App {
    readonly greeter = inject(Greeter);
}

export const appConfig: ApplicationConfig = {
    providers: [{provide: Clock, useValue: {hour: () => 7}}],
};
```

В `appConfig` перечисляют настройки всего приложения. Здесь мы сказали: «когда просят `Clock`, дай вот этот объект». Убери строку, и вернётся настоящее время.

```bug
Angular ругается: «inject() must be called from an injection context». Где ошибка?
---
export class App {
    readonly cart = inject(Cart);
    buy() {
        const clock = inject(Clock); <-
        this.cart.add('карта');
    }
}
> `inject` работает, пока класс создаётся: в полях и конструкторе. В методе, вызванном позже, уже поздно.
```

```compare angular
@Service() class Cart {} … readonly cart = inject(Cart);
=== react
const cart = use(CartContext);
> Внедрения нет. Общее состояние кладут в контекст или в библиотеку вроде Zustand.
=== vue
const cart = useCart();
> Хранилище Pinia играет ту же роль, а подменяют его в проверках через `createTestingPinia`.
```

```work
@Injectable увидишь чаще, чем @Service
Декоратор `@Service()` появился в 22-й версии. До неё писали `@Injectable({providedIn: 'root'})`, а зависимости просили в конструкторе: `constructor(private cart: Cart) {}`. Работает и то и другое. Кто приходит с C# или Java, узнает здесь знакомый контейнер: те же времена жизни, те же подмены.
```

## Что запомнить

- Общие данные и правила живут в сервисе.
- `inject(Класс)` даёт готовый общий экземпляр.
- Зависимость можно подменить в `providers`, не трогая компонент.
