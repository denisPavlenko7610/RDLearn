# Проект: журнал ремонта

Соберём журнал ремонта: заявки добавляют, отмечают, фильтруют, и они переживают закрытие страницы.

## Архив Горизонта

Рен записывает поломки на ладони. К вечеру руки моют, и станция официально исправна. До утра.

## Где что живёт

Сначала решаем, что хранить, а что считать.

```pairs
Куда это положить?
Список заявок = Сервис RepairLog, сигнал
Выбранный фильтр = Компонент списка, сигнал
Видимые заявки = computed из списка и фильтра
Текст новой заявки = Форма
Запись в хранилище = effect в сервисе
> Нужно многим экранам — сервис. Нужно одному — компонент. Можно посчитать — `computed`.
```

## Весь журнал

```angular run
import {Component, computed, effect, inject, input, output, Service, signal} from '@angular/core';
import {form, FormField, FormRoot, required} from '@angular/forms/signals';

interface Repair { id: string; text: string; done: boolean }

@Service()
export class RepairLog {
    readonly #repairs = signal<Repair[]>(JSON.parse(localStorage.getItem('repairs') ?? '[]'));
    readonly repairs = this.#repairs.asReadonly();
    readonly left = computed(() => this.#repairs().filter(repair => !repair.done).length);

    constructor() {
        effect(() => localStorage.setItem('repairs', JSON.stringify(this.#repairs())));
    }

    add(text: string) {
        this.#repairs.update(list => [...list, {id: Math.random().toString(36), text, done: false}]);
    }

    toggle(id: string) {
        this.#repairs.update(list => list.map(item => (item.id === id ? {...item, done: !item.done} : item)));
    }
}

@Component({
    selector: 'app-repair-row',
    template: `
        <label>
            <input type="checkbox" [checked]="repair().done" (change)="toggled.emit(repair().id)">
            <span [style.text-decoration]="repair().done ? 'line-through' : null">{{ repair().text }}</span>
        </label>
    `,
})
export class RepairRow {
    readonly repair = input.required<Repair>();
    readonly toggled = output<string>();
}

@Component({
    selector: 'app-root',
    imports: [FormField, FormRoot, RepairRow],
    template: `
        <h3>Журнал ремонта · осталось {{ log.left() }}</h3>
        <form [formRoot]="draft">
            <input [formField]="draft.text" placeholder="Что сломалось?">
            <button [disabled]="draft().invalid()">Записать</button>
        </form>
        <p>
            <button (click)="onlyLeft.set(false)">Все</button>
            <button (click)="onlyLeft.set(true)">Осталось</button>
        </p>
        @for (repair of shown(); track repair.id) {
            <div><app-repair-row [repair]="repair" (toggled)="log.toggle($event)" /></div>
        } @empty {
            <p>Всё исправно. Подозрительно.</p>
        }
    `,
})
export class App {
    readonly log = inject(RepairLog);
    readonly onlyLeft = signal(false);
    readonly shown = computed(() => this.log.repairs().filter(repair => !this.onlyLeft() || !repair.done));

    readonly #model = signal({text: ''});
    readonly draft = form(this.#model, path => void required(path.text), {
        submission: {
            action: async () => {
                this.log.add(this.#model().text.trim());
                this.#model.set({text: ''});
            },
        },
    });
}
```

**`asReadonly()`** отдаёт сигнал наружу без права менять. Изменить список можно только методами сервиса.

```order
Нажали галочку у заявки. Что дальше?
1. RepairRow отправляет toggled с номером
2. App вызывает log.toggle
3. Сервис создаёт новый список с копией заявки
4. left и shown считаются заново
5. effect сохраняет список
> Одно действие, и ни одного места, где число надо поправить руками.
```

```quiz ng-q-191
Зачем `RepairRow` получает заявку целиком и ничего не знает о сервисе?
- [x] Его можно поставить в любой список и легко проверить
- [ ] Иначе Angular не соберёт
- [ ] Так короче
> Такие компоненты называют презентационными: данные внутрь, события наружу.
```

```bug
После перезагрузки страница падает у тех, кто открывал старую версию. Где слабое место?
---
readonly #repairs = signal<Repair[]>(
    JSON.parse(localStorage.getItem('repairs') ?? '[]'), <-
);
> В хранилище могут лежать данные старого вида или испорченная строка. Их проверяют при чтении, а при беде начинают с пустого списка.
```

```compare angular
@Service() class RepairLog { readonly repairs = this.#repairs.asReadonly(); add(text: string) {} }
=== react
const useRepairs = create((set) => ({repairs: [], add: (text) => set(s => ({repairs: [...s.repairs, {text}]}))}));
> Хранилище из библиотеки Zustand, сохранение добавляет её же `persist`.
=== vue
const useRepairs = defineStore('repairs', () => { const repairs = ref([]); return {repairs}; });
> То же самое на Pinia: состояние, вычисления и действия в одном месте.
```

```work
Как такой проект лежит по папкам
Папки называют по делу, а не по виду файла: `repairs/`, `crew/`, `shared/`. Внутри `repairs/` и сервис, и компоненты, и проверки рядом. Искать проще, удалить целиком тоже. Когда состояния становится много, подключают NgRx SignalStore: внутри те же сигналы, но порядок общий для всей команды.
```

## Что запомнить

- Сначала раздели: хранить, считать, делать.
- Сервис отдаёт данные только для чтения и меняет их сам.
- Компоненты получают данные и сообщают о событиях.
