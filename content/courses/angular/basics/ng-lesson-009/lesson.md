# Кто даёт зависимость: providers и токены

Один экземпляр на всё приложение подходит корзине. А форме, которых на странице три, нужен свой у каждой.

## Архив Горизонта

Журнал посещений у Веры один на библиотеку. Но у каждой группы по вечерам своя тетрадь. Перепутали однажды: астрономы сдали отчёт о вязании.

## Свой у каждого

```angular run
import {Component, inject, Injectable, input, signal} from '@angular/core';

@Injectable()
export class Notebook {
    readonly lines = signal<string[]>([]);
}

@Component({
    selector: 'app-club',
    providers: [Notebook],
    template: `
        <article>
            <b>{{ name() }}</b>: {{ book.lines().length }} записей
            <button (click)="book.lines.set([...book.lines(), 'встреча'])">Записать</button>
        </article>
    `,
})
export class Club {
    readonly name = input('');
    readonly book = inject(Notebook);
}

@Component({
    selector: 'app-root',
    imports: [Club],
    template: `<app-club name="Астрономы" /><app-club name="Вязание" />`,
})
export class App {}
```

**`providers`** в компоненте говорит: «создай новый экземпляр для меня и моих детей». Убрали компонент, исчезла и тетрадь.

Просьба идёт **вверх по дереву**: сначала сам компонент, потом родители, потом приложение. Первый, у кого есть ответ, и отвечает.

```order
Кнопка внутри Club просит Notebook. Где ищут?
1. В самой кнопке
2. В компоненте Club, у него есть providers
3. Дальше не идут: ответ найден
> Не найдись он в `Club`, искали бы в `App`, потом в `appConfig`. Не найдись нигде, была бы ошибка `NullInjectorError`.
```

## Просить можно не только класс

Адрес сервера или предел попыток это просто значение, класса у него нет. Имя ему даёт **`InjectionToken`**.

```angular run
import {ApplicationConfig, Component, inject, InjectionToken} from '@angular/core';

interface StationConfig { name: string; docks: number }

const STATION = new InjectionToken<StationConfig>('настройки станции', {
    factory: () => ({name: 'без имени', docks: 1}),
});

@Component({selector: 'app-root', template: `<h3>{{ station.name }}, доков: {{ station.docks }}</h3>`})
export class App {
    readonly station = inject(STATION);
}

export const appConfig: ApplicationConfig = {
    providers: [{provide: STATION, useValue: {name: 'Горизонт', docks: 7}}],
};
```

`factory` даёт значение по умолчанию. Тип хранится в токене, поэтому `station.docks` уже число.

```pairs
Как сказать, что выдать?
useValue = Вот готовое значение
useClass = Создай экземпляр другого класса
useFactory = Вызови функцию, она посчитает
useExisting = Отдай то же, что и по другому имени
> Все четыре пишут в `providers` рядом с `provide`.
```

```quiz ng-q-091
Почему нельзя использовать `interface` как имя зависимости: `inject(StationConfig)`?
- [x] Интерфейса нет во время работы, искать не по чему
- [ ] Интерфейсы запрещены в Angular
- [ ] Можно, просто не принято
> Типы исчезают при сборке. Поэтому и нужен токен, настоящий объект.
```

```compare angular
providers: [Notebook]; readonly book = inject(Notebook);
=== react
<NotebookContext value={notebook}>…</NotebookContext>
> Тоже поиск вверх по дереву: ближайший провайдер отвечает.
=== vue
provide('notebook', notebook); const notebook = inject('notebook');
> Те же слова, но имя обычно строка или `Symbol`, и создаёт объект сам компонент.
```

```work
Подмены это не только проверки
Через `providers` включают и настоящие возможности: разные способы оплаты в разных странах, пробную реализацию за переключателем, тихую заглушку аналитики на локальном компьютере. А в интервью почти всегда спрашивают про иерархию: где искали, кто ответил и сколько будет экземпляров.
```

## Что запомнить

- `providers` в компоненте создаёт отдельный экземпляр для его ветки.
- Искать начинают снизу и идут вверх.
- Для значений без класса есть `InjectionToken`.
