# Маршруты

У каждого экрана свой адрес. Его можно открыть заново, послать другу и вернуться кнопкой «Назад».

## Архив Горизонта

На станции двести дверей и ни одного номера. «Третья после странного запаха» работало, пока запах не выветрился.

## Адрес, компонент, место

```angular run
import {ApplicationConfig, Component, computed, input} from '@angular/core';
import {provideRouter, RouterLink, RouterLinkActive, RouterOutlet, Routes, withComponentInputBinding} from '@angular/router';

const rooms: Record<string, string> = {'1': 'Мостик', '2': 'Кухня', '3': 'Склад'};

@Component({selector: 'app-home', template: `<p>Выбери комнату.</p>`})
export class Home {}

@Component({selector: 'app-room', template: `<h3>№{{ id() }}: {{ name() }}</h3>`})
export class Room {
    readonly id = input.required<string>();
    readonly name = computed(() => rooms[this.id()] ?? 'такой нет');
}

@Component({selector: 'app-lost', template: `<p>🧭 Такого адреса нет.</p>`})
export class Lost {}

export const routes: Routes = [
    {path: '', component: Home},
    {path: 'rooms/:id', component: Room},
    {path: '**', component: Lost},
];

@Component({
    selector: 'app-root',
    imports: [RouterLink, RouterLinkActive, RouterOutlet],
    template: `
        <nav>
            <a routerLink="/" routerLinkActive="on" [routerLinkActiveOptions]="{exact: true}">Дом</a>
            <a [routerLink]="['/rooms', 1]" routerLinkActive="on">Мостик</a>
            <a [routerLink]="['/rooms', 2]" routerLinkActive="on">Кухня</a>
            <a routerLink="/attic" routerLinkActive="on">Чердак</a>
        </nav>
        <router-outlet />
    `,
    styles: `a { margin-right: 12px; } .on { font-weight: bold; }`,
})
export class App {}

export const appConfig: ApplicationConfig = {
    providers: [provideRouter(routes, withComponentInputBinding())],
};
```

- **`routes`** связывает адрес и компонент. Порядок важен: побеждает первый подходящий.
- **`<router-outlet />`** место, куда встанет страница.
- **`routerLink`** меняет адрес без перезагрузки.
- С **`withComponentInputBinding()`** кусок адреса `:id` приходит прямо во вход `id`.

```quiz ng-q-161
Маршрут `**` поставили первым. Что увидит человек?
- [x] «Такого адреса нет» на любом адресе
- [ ] Всё будет работать как раньше
- [ ] Ошибку при сборке
> Звёздочки подходят всему, поэтому их место в конце.
```

```quiz ng-q-162
Перешли с `/rooms/1` на `/rooms/2`. Что с компонентом `Room`?
- [x] Останется тем же, изменится только вход `id`
- [ ] Создастся заново
- [ ] Исчезнет, пока не обновить страницу
> Поэтому данные связывают с `id()` через `computed` или `resource`, а не читают один раз в конструкторе.
```

## Сторож и загрузка по требованию

```angular run
import {ApplicationConfig, Component, inject, Service, signal} from '@angular/core';
import {CanActivateFn, provideRouter, RedirectCommand, Router, RouterLink, RouterOutlet} from '@angular/router';

@Service()
export class Session {
    readonly signedIn = signal(false);
}

const membersOnly: CanActivateFn = () =>
    inject(Session).signedIn() || new RedirectCommand(inject(Router).parseUrl('/door'));

@Component({selector: 'app-door', template: `<p>🚪 Сначала предъяви пропуск.</p>`})
export class Door {}

@Component({selector: 'app-vault', template: `<p>📜 Тайный архив. Здесь пыльно.</p>`})
export class Vault {}

@Component({
    selector: 'app-root',
    imports: [RouterLink, RouterOutlet],
    template: `
        <button (click)="session.signedIn.set(!session.signedIn())">
            {{ session.signedIn() ? 'Сдать пропуск' : 'Взять пропуск' }}
        </button>
        <button routerLink="/vault">В архив</button>
        <router-outlet />
    `,
})
export class App {
    readonly session = inject(Session);
}

export const appConfig: ApplicationConfig = {
    providers: [
        provideRouter([
            {path: 'door', component: Door},
            {path: 'vault', canActivate: [membersOnly], loadComponent: async () => Vault},
        ]),
    ],
};
```

**Сторож** (guard) это функция: `true` пускает, а `RedirectCommand` отправляет в другое место. **`loadComponent`** в настоящем проекте выглядит так: `() => import('./vault').then(file => file.Vault)`. Код страницы скачают, только когда на неё пойдут.

```bug
Ссылка перезагружает всё приложение. Где причина?
---
<nav>
    <a href="/rooms/1">Мостик</a> <-
    <a routerLink="/rooms/2">Кухня</a>
</nav>
> `href` это обычный переход браузера: всё состояние потеряно. Внутри приложения нужен `routerLink`.
```

```compare angular
{path: 'rooms/:id', component: Room} … readonly id = input.required<string>();
=== react
<Route path="rooms/:id" element={<Room />} /> … const {id} = useParams();
> Роутер выбирают отдельно, чаще всего React Router или TanStack Router.
=== vue
{path: '/rooms/:id', component: Room, props: true} … defineProps<{id: string}>();
> Vue Router отдельный пакет, но почти двойник: те же имена, те же сторожа.
```

```work
Сторож это удобство, а не защита
Код страницы уже в браузере, и сторожа обойдёт любой, кто умеет открыть консоль. Сами данные должен закрывать сервер. В интервью об этом спрашивают прямо: «Что будет, если отключить guard?» Верный ответ: пользователь увидит пустой экран, потому что сервер не отдаст ему ничего.
```

## Что запомнить

- `routes` связывает адреса и компоненты, `**` идёт последним.
- Номер из адреса приходит во вход компонента.
- Сторож решает, пускать ли, но данные защищает сервер.
