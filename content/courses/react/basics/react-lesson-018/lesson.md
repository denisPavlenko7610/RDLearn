# Действия форм

Отправка формы это всегда одно и то же: выключить кнопку, подождать, показать ответ, включить кнопку. В React 19 это встроено.

## Архив Горизонта

Гость нажал «Заказать» шесть раз, пока касса думала. Сэм принёс шесть супов. «Кнопка могла бы и сказать, что услышала».

## Форма вызывает функцию

```react run
import {useActionState} from 'react';

const wait = (ms: number) => new Promise(done => setTimeout(done, ms));

async function order(previous: string, data: FormData) {
    await wait(900);
    const dish = String(data.get('dish')).trim();
    return dish ? `Готовим: ${dish}` : 'Напиши, что приготовить';
}

export default function App() {
    const [message, send, isPending] = useActionState(order, '');
    return (
        <form action={send}>
            <input name="dish" placeholder="Блюдо" />
            <button disabled={isPending}>{isPending ? 'Отправляю…' : 'Заказать'}</button>
            <p>{message}</p>
        </form>
    );
}
```

**Действие** (action) это функция, которую форма вызывает при отправке. Она получает `FormData`, все поля сразу, по их `name`. Ни `useState` на каждое поле, ни `preventDefault` не нужны.

`useActionState` возвращает три вещи:

- последний ответ действия,
- функцию, которую отдают в `action`,
- `isPending`: идёт ли отправка прямо сейчас.

После успеха React сам очищает неуправляемые поля.

```fill react-q-181
Как достать адрес из формы внутри действия?
---
async function save(previous: State, data: FormData) {
    const email = data.[[get|value|find]]('email');
}
> `get` вернёт значение поля с `name="email"`. Для галочек с одним именем есть `getAll`.
```

## Кнопка сама знает о форме

```react run
import {useFormStatus} from 'react-dom';

const save = () => new Promise<void>(done => setTimeout(done, 1200));

function SubmitButton() {
    const {pending} = useFormStatus();
    return <button disabled={pending}>{pending ? 'Сохраняю…' : 'Сохранить'}</button>;
}

export default function App() {
    return (
        <form action={save}>
            <input name="note" defaultValue="Проверить шлюз" />
            <SubmitButton />
        </form>
    );
}
```

`useFormStatus` смотрит на форму, внутри которой стоит компонент. Такую кнопку пишут один раз и ставят во все формы проекта.

```bug
`pending` всегда `false`. Почему?
---
export default function App() {
    const {pending} = useFormStatus(); <-
    return <form action={save}><button disabled={pending}>Ок</button></form>;
}
> Хук ищет форму **выше** себя, а здесь она ниже. Вынеси кнопку в отдельный компонент внутри формы.
```

```quiz react-q-182
Поле без атрибута `name`. Что придёт в действие?
- [x] Ничего: в `FormData` попадают только поля с именем
- [ ] Значение под ключом `input`
- [ ] Ошибка при отправке
> Забытый `name` самая частая причина «пустой» формы.
```

```compare react
<form action={send}><input name="dish" /></form>
=== angular
form = form(this.model, path => required(path.dish));
> В Angular модель формы описывают в классе вместе с проверками. React читает поля только в момент отправки.
=== vue
<form @submit.prevent="send"><input v-model="dish"></form>
> `.prevent` не нужен, `v-model` тоже: данные приходят в `FormData`.
```

```work
Проверка на сервере обязательна
Атрибуты `required` и проверка в браузере нужны человеку, чтобы не ждать ответа. Защиты в них нет: запрос отправляют и без страницы. Поэтому сервер проверяет всё заново и возвращает ошибки по полям, а форма показывает их рядом с полями. Удобно, когда правила описаны один раз, например схемой Zod.
```

## Что запомнить

- `action` принимает функцию, а она получает `FormData`.
- `useActionState` хранит ответ и знает, идёт ли отправка.
- Каждому полю нужен `name`.
