# Формы на сигналах

Форма это данные, правила для них и состояние: трогали ли поле, верно ли оно, идёт ли отправка. Angular хранит всё это сам.

## Архив Горизонта

Кай принимает заявки на рейсы. Вчера улетел экипаж «Без имени» на платформу «сам знаешь». Кай не знает. Никто не знает.

## Модель, правила, поля

```angular run
import {Component, signal} from '@angular/core';
import {form, FormField, FormRoot, min, required} from '@angular/forms/signals';

@Component({
    selector: 'app-root',
    imports: [FormField, FormRoot],
    template: `
        <form [formRoot]="flight">
            <label>Экипаж <input [formField]="flight.crew"></label>
            @if (flight.crew().touched()) {
                @for (error of flight.crew().errors(); track error.kind) { <p class="error">{{ error.message }}</p> }
            }
            <label>Мест <input type="number" [formField]="flight.seats"></label>
            <button [disabled]="flight().invalid()">Отправить</button>
        </form>
        <p>{{ sent() }}</p>
    `,
    styles: `label { display: block; margin: 8px 0; } .error { color: crimson; margin: 0; }`,
})
export class App {
    readonly sent = signal('');
    readonly model = signal({crew: '', seats: 1});
    readonly flight = form(
        this.model,
        path => {
            required(path.crew, {message: 'Без имени не летаем'});
            min(path.seats, 1, {message: 'Нужно хотя бы одно место'});
        },
        {submission: {action: async field => void this.sent.set(`Записан экипаж ${field().value().crew}`)}},
    );
}
```

- **модель** это обычный сигнал с объектом;
- **`form(модель, правила)`** строит дерево полей той же формы, что объект;
- **`[formField]`** связывает тег и поле в обе стороны;
- **`[formRoot]`** отправляет форму: проверит всё, пометит поля тронутыми и вызовет `action`, только если ошибок нет.

```pairs
Что говорит поле?
flight.crew().value() = Что введено
flight.crew().valid() = Правила выполнены
flight.crew().touched() = В поле уже заходили и вышли
flight.crew().errors() = Список нарушенных правил
flight().submitting() = Идёт отправка
> `flight.crew` это поле, а `flight.crew()` его состояние. Скобок здесь много, и это главный источник опечаток.
```

```quiz ng-q-121
Почему ошибку показывают только после `touched()`?
- [x] Пустая форма ещё не ошибка: человек не успел ничего сделать
- [ ] Иначе ошибки не посчитаются
- [ ] Так быстрее
> Правила проверяются всегда, вопрос лишь в том, когда говорить.
```

## Свои правила

```angular run
import {Component, signal} from '@angular/core';
import {form, FormField, minLength, required, validate} from '@angular/forms/signals';

@Component({
    selector: 'app-root',
    imports: [FormField],
    template: `
        <p><input type="password" [formField]="signup.password" placeholder="пароль"></p>
        <p><input type="password" [formField]="signup.repeat" placeholder="ещё раз"></p>
        @for (error of signup.password().errors(); track error.kind) { <p>• {{ error.message }}</p> }
        @for (error of signup.repeat().errors(); track error.kind) { <p>• {{ error.message }}</p> }
        @if (signup().valid()) { <p>✅ Готово</p> }
    `,
})
export class App {
    readonly signup = form(signal({password: '', repeat: ''}), path => {
        required(path.password, {message: 'Придумай пароль'});
        minLength(path.password, 8, {message: 'Не короче 8 знаков'});
        validate(path.repeat, ({value, valueOf}) =>
            value() === valueOf(path.password) ? null : {kind: 'mismatch', message: 'Пароли разные'},
        );
    });
}
```

**`validate`** получает значение поля и может спросить соседа через `valueOf`. Вернул `null` — всё хорошо, вернул объект — это ошибка.

```bug
Ошибки не показываются, хотя правило есть. Где опечатка?
---
@if (flight.crew.touched()) { <-
    <p>{{ flight.crew().errors()[0].message }}</p>
}
> Состояние спрашивают у `flight.crew()`. Без скобок это поле, и `touched` у него нет.
```

```compare angular
form(model, path => { required(path.crew); });
=== react
const {register, handleSubmit, formState} = useForm({defaultValues: {crew: ''}});
> В комплекте форм нет. Берут React Hook Form, а правила описывают через Zod.
=== vue
<input v-model="flight.crew"> и const errors = computed(() => …);
> Связь с полем встроена, правила пишут сами или берут VeeValidate.
```

```work
Реактивные формы ещё долго с нами
До сигналов писали `new FormGroup({crew: new FormControl('', Validators.required)})` и `[formGroup]` в шаблоне. Большинство рабочих проектов держится на них. Для постепенного перехода есть слой совместимости `compatForm`. И помни: проверка в браузере для удобства, а сервер всё равно проверяет заново.
```

## Что запомнить

- Модель это сигнал, `form` добавляет к ней правила и состояние.
- `[formField]` для поля, `[formRoot]` для отправки.
- Состояние поля читают вызовом: `flight.crew().errors()`.
