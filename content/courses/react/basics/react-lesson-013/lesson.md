# Свой хук

Два компонента одинаково считают, хранят и сохраняют. Разметку повторять не страшно, а вот логику хочется держать в одном месте.

## Архив Горизонта

У Рена в каждой мастерской по самодельной отвёртке. Все чуть разные, все чуть кривые. «Сделаю одну хорошую и повешу у входа».

## Логика без разметки

```react run
import {useState} from 'react';

function useToggle(initial = false) {
    const [on, setOn] = useState(initial);
    const toggle = () => setOn(old => !old);
    return [on, toggle] as const;
}

function Lamp() {
    const [on, toggle] = useToggle();
    return <button onClick={toggle}>{on ? '💡 горит' : '🌑 темно'}</button>;
}

function Door() {
    const [open, toggle] = useToggle(true);
    return <button onClick={toggle}>{open ? '🚪 открыто' : '🔒 закрыто'}</button>;
}

export default function App() {
    return <><Lamp /><Door /></>;
}
```

**Свой хук** это обычная функция, имя которой начинается с `use` и которая внутри зовёт другие хуки. Разметки в ней нет, только логика.

Лампа и дверь взяли один хук, но состояние у каждой **своё**. Хук делится рецептом, а не супом.

```quiz react-q-131
Три компонента вызвали `useToggle()`. Сколько состояний появилось?
- [x] Три, по одному на компонент
- [ ] Одно на всех
- [ ] Ни одного, пока никто не нажал
> Чтобы данные были общими, их поднимают к родителю или кладут в контекст.
```

## Хук прячет и эффекты

```react run
import {useEffect, useState} from 'react';

function useStored(key: string, initial: string) {
    const [value, setValue] = useState(() => localStorage.getItem(key) ?? initial);
    useEffect(() => localStorage.setItem(key, value), [key, value]);
    return [value, setValue] as const;
}

function Settings() {
    const [name, setName] = useStored('name', 'Гость');
    return <input value={name} onChange={event => setName(event.target.value)} />;
}

export default function App() {
    const [visible, setVisible] = useState(true);
    return (
        <main>
            <button onClick={() => setVisible(!visible)}>Закрыть и открыть</button>
            {visible && <Settings />}
        </main>
    );
}
```

Напиши имя, закрой поле и открой снова: текст вернулся. Компонент `Settings` даже не знает, что где-то есть `localStorage`.

Функция внутри `useState(() => ...)` вызывается только в первый раз. Читать хранилище на каждом рендере незачем.

## Правила хуков

```bug
React пишет, что число хуков изменилось. Где нарушено правило?
---
function Profile({user}: {user: User | null}) {
    if (!user) return <p>Войди</p>;
    const [open, setOpen] = useState(false); <-
    return <button onClick={() => setOpen(!open)}>{user.name}</button>;
}
> Хуки зовут **в начале** компонента, до любого `return`. React узнаёт их по порядку вызова, и порядок не должен меняться.
```

- Хуки зовут только на верхнем уровне: не в `if`, не в цикле, не после `return`.
- Только из компонента или из другого хука.

```compare react
function useToggle() { const [on, setOn] = useState(false); return [on, () => setOn(o => !o)] as const; }
=== angular
export class ToggleService { on = signal(false); toggle() { this.on.update(o => !o); } }
> Логику выносят в функцию, а не в сервис. Внедрять её не нужно, просто вызови.
=== vue
export function useToggle() { const on = ref(false); return {on, toggle: () => { on.value = !on.value; }}; }
> Почти то же, что composable, с тем же `use`. Но хук выполняется на каждом рендере, поэтому его нельзя звать в условии.
```

```work
Готовые хуки уже есть
Данные с сервера, размер окна, горячие клавиши, задержка ввода: всё это давно написано и проверено. Но хороший хук узнают по имени, а не по длине: `useOrders()` рассказывает, что делает. `useEffectOnce` и `useLogic` не рассказывают ничего.
```

## Что запомнить

- Свой хук: имя с `use`, внутри хуки, наружу значения и функции.
- Состояние у каждого вызова своё.
- Хуки зовут сверху и всегда в одном порядке.
