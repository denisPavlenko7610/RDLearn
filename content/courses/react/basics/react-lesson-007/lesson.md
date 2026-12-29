# События и поля ввода

Поле ввода само помнит текст. Но если текст нужен ещё где-то на странице, помнить его должен компонент.

## Архив Горизонта

Вера собирает вывеску из букв и просит: «Хочу печатать здесь, а видеть там. И чтобы лишние буквы не помещались».

## Поле под управлением

```react run
import {useState} from 'react';

export default function App() {
    const [text, setText] = useState('Привет');
    return (
        <main>
            <input value={text} onChange={event => setText(event.target.value.slice(0, 12))} />
            <h2>{text || '…'}</h2>
            <p>Букв: {text.length} из 12</p>
            <button onClick={() => setText('')}>Стереть</button>
        </main>
    );
}
```

Это **управляемое поле**: `value` берут из состояния, а `onChange` кладёт туда новый текст. Круг замкнулся, и компонент знает всё: может обрезать, стереть, проверить на лету.

`event.target` — поле, в котором печатали, `event.target.value` — его текст.

```quiz react-q-071
Написали `<input value={text} />` без `onChange`. Что увидит человек?
- [x] Поле, в котором ничего не печатается
- [ ] Обычное поле
- [ ] Пустую страницу
> React держит в поле то, что лежит в `text`. Никто его не меняет, значит, и буквы не появятся.
```

## Галочка, список и отправка

```react run
import {useState, type FormEvent} from 'react';

export default function App() {
    const [drink, setDrink] = useState('какао');
    const [hot, setHot] = useState(true);
    const [order, setOrder] = useState('');

    function send(event: FormEvent) {
        event.preventDefault();
        setOrder(`${hot ? 'Горячий' : 'Холодный'} напиток: ${drink}`);
    }

    return (
        <form onSubmit={send}>
            <select value={drink} onChange={event => setDrink(event.target.value)}>
                <option>какао</option>
                <option>чай</option>
            </select>
            <label>
                <input type="checkbox" checked={hot} onChange={event => setHot(event.target.checked)} /> горячий
            </label>
            <button>Заказать</button>
            {order && <p>{order}</p>}
        </form>
    );
}
```

- У галочки вместо `value` свойство **`checked`**.
- `onSubmit` ловит и кнопку, и клавишу Enter.
- **`event.preventDefault()`** просит браузер не перезагружать страницу.

```pairs
Что и чем читают?
Текстовое поле = event.target.value
Галочка = event.target.checked
Отправка формы = onSubmit
Перезагрузка после отправки = event.preventDefault()
> Число из поля тоже приходит строкой: `Number(event.target.value)`.
```

## Передать обработчик

```bug
Кнопка срабатывает сама при открытии страницы. Где лишние скобки?
---
function Buttons({onSend}: {onSend: (what: string) => void}) {
    return (
        <>
            <button onClick={() => onSend('чай')}>Чай</button>
            <button onClick={onSend('суп')}>Суп</button> <-
        </>
    );
}
> `onClick` ждёт функцию. `onSend('суп')` это уже результат вызова. Заверни вызов в стрелку.
```

```compare react
<input value={text} onChange={e => setText(e.target.value)} />
=== angular
<input [(ngModel)]="text">
> Двусторонней связи нет: чтение и запись пишут двумя строками. Зато видно, где текст меняется.
=== vue
<input v-model="text">
> `v-model` здесь раскрыт: `value` плюс `onChange`. Событие называется `onChange`, а работает как `input`.
```

```work
Большие формы не держат каждую букву
Анкету на тридцать полей редко делают на тридцати `useState`. Берут либо данные формы при отправке (`new FormData(event.currentTarget)`), либо библиотеку вроде React Hook Form. Управляемое поле нужно там, где экран меняется прямо во время ввода: поиск, счётчик букв, подсказка.
```

## Что запомнить

- Управляемое поле: `value` из состояния и `onChange`, который его меняет.
- У галочки `checked`, у формы `onSubmit` и `preventDefault()`.
- В `onClick` передают функцию, а не её вызов.
