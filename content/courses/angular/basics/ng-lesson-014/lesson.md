# HttpClient и перехватчики

`fetch` умеет ходить в сеть. **HttpClient** добавляет к нему то, что нужно приложению: разбор JSON, единые ошибки, общие правила для всех запросов и подмену в проверках.

## Архив Горизонта

Дельта клеит пломбу на каждый ящик у ворот. Раньше клеили в цехах, и треть приезжала без пломбы, а один ящик с сорока.

## Чтение: httpResource

```angular run
import {HttpHandlerFn, HttpRequest, HttpResponse, httpResource, provideHttpClient, withInterceptors} from '@angular/common/http';
import {ApplicationConfig, Component, signal} from '@angular/core';
import {delay, of} from 'rxjs';

interface Ship { name: string; crew: number }

@Component({
    selector: 'app-root',
    template: `
        <button (click)="id.set(id() + 1)">Следующий</button>
        @if (ship.isLoading()) { <p>⏳</p> }
        @else if (ship.hasValue()) { <p>🚢 {{ ship.value().name }}, экипаж {{ ship.value().crew }}</p> }
    `,
})
export class App {
    readonly id = signal(1);
    readonly ship = httpResource<Ship>(() => `/api/ships/${this.id()}`);
}

// Сервера в уроке нет, поэтому за него отвечает перехватчик.
const fakeServer = (request: HttpRequest<unknown>, _next: HttpHandlerFn) => {
    console.log(request.method, request.url);
    return of(new HttpResponse({body: {name: `Корабль ${request.url.at(-1)}`, crew: 5}})).pipe(delay(400));
};

export const appConfig: ApplicationConfig = {
    providers: [provideHttpClient(withInterceptors([fakeServer]))],
};
```

**`httpResource`** это `resource`, которому достаточно адреса. Адрес зависит от сигнала, и запрос повторится сам.

```quiz ng-q-141
В коде написано `httpResource<Ship>`. Проверит ли Angular, что сервер прислал именно `Ship`?
- [x] Нет, это обещание компилятору. Проверку добавляют через `parse`
- [ ] Да, лишние поля вызовут ошибку
- [ ] Да, но только в режиме разработки
> Например, `{parse: ShipSchema.parse}` со схемой Zod проверит настоящий ответ.
```

## Запись: HttpClient

```angular run
import {HttpClient, HttpHandlerFn, HttpRequest, HttpResponse, provideHttpClient, withInterceptors} from '@angular/common/http';
import {ApplicationConfig, Component, inject, Service, signal} from '@angular/core';
import {firstValueFrom, of} from 'rxjs';

@Service()
export class Orders {
    readonly #http = inject(HttpClient);

    send(item: string) {
        return firstValueFrom(this.#http.post<{id: number}>('/api/orders', {item}));
    }
}

@Component({
    selector: 'app-root',
    template: `<button (click)="order()">Заказать компас</button><p>{{ text() }}</p>`,
})
export class App {
    readonly #orders = inject(Orders);
    readonly text = signal('');

    async order() {
        const {id} = await this.#orders.send('компас');
        this.text.set(`Заказ №${id} принят`);
    }
}

const addKey = (request: HttpRequest<unknown>, next: HttpHandlerFn) =>
    next(request.clone({setHeaders: {'X-Station': 'horizon'}}));

const fakeServer = (request: HttpRequest<unknown>, _next: HttpHandlerFn) => {
    console.log(request.method, request.body, 'пломба:', request.headers.get('X-Station'));
    return of(new HttpResponse({body: {id: 42}}));
};

export const appConfig: ApplicationConfig = {
    providers: [provideHttpClient(withInterceptors([addKey, fakeServer]))],
};
```

`HttpClient` возвращает **поток** (Observable). Запрос уйдёт, только когда на него подпишутся. **`firstValueFrom`** превращает поток в привычный промис.

**Перехватчик** (`addKey`) стоит на пути каждого запроса. Запрос менять нельзя, поэтому делают копию через `clone`.

```order
Запрос проходит через два перехватчика.
1. Сервис вызвал http.post
2. addKey сделал копию с заголовком и вызвал next
3. fakeServer ответил вместо сети
4. Ответ вернулся через addKey
5. Сервис получил номер заказа
> Порядок в `withInterceptors` это порядок на пути туда. Ответ идёт обратно.
```

```bug
Заказ не уходит на сервер, ошибок нет. Где причина?
---
order() {
    this.http.post('/api/orders', {item: 'компас'}); <-
    this.text.set('Заказ отправлен');
}
> На поток никто не подписался, и запроса не было. Нужен `subscribe` или `await firstValueFrom(…)`.
```

```compare angular
readonly ship = httpResource<Ship>(() => `/api/ships/${this.id()}`);
=== react
useQuery({queryKey: ['ship', id], queryFn: () => fetch(`/api/ships/${id}`).then(r => r.json())})
> Своего клиента нет: `fetch` или axios, а перехватчики есть у axios.
=== vue
const {data} = useFetch(() => `/api/ships/${id.value}`);
> Это из Nuxt. Общие правила задают через `$fetch.create({onRequest})`.
```

```work
Что кладут в перехватчики
Обычно их два или три: добавить ключ входа, превратить ответ 401 в переход на страницу входа, отправить ошибку в журнал. Ключ добавляют только запросам к своему серверу: иначе он уедет и на чужой адрес, а это утечка. Проверку адреса внутри перехватчика спрашивают на ревью почти всегда.
```

## Что запомнить

- `httpResource` для чтения, `HttpClient` для записи.
- Поток без подписки ничего не отправит.
- Общее для всех запросов живёт в перехватчике.
