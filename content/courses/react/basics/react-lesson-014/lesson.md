# Контекст: данные без пересадок

Тема, язык, имя вошедшего человека нужны всюду. Передавать их через пять компонентов, которым они ни к чему, утомительно.

## Архив Горизонта

Кай передаёт сообщение по цепочке: лифтёру, тот вахтёру, тот повару. Приходит «Прилетел паром». «Повесим громкоговоритель», — решает Кай.

## Громкоговоритель

```react run
import {createContext, useContext, useState} from 'react';

const ThemeContext = createContext('светлая');

function Button() {
    const theme = useContext(ThemeContext);
    const dark = theme === 'тёмная';
    return <button style={{background: dark ? '#222' : '#fff', color: dark ? 'gold' : 'black'}}>Я {theme}</button>;
}

function Toolbar() {
    return <p>Панель о теме не знает: <Button /></p>;
}

export default function App() {
    const [theme, setTheme] = useState('светлая');
    return (
        <ThemeContext value={theme}>
            <Toolbar />
            <button onClick={() => setTheme(theme === 'светлая' ? 'тёмная' : 'светлая')}>Сменить тему</button>
        </ThemeContext>
    );
}
```

**Контекст** — это значение, доступное всему поддереву.

- `createContext` заводит канал и значение на случай, если никто ничего не передал.
- `<ThemeContext value={...}>` вещает.
- `useContext(ThemeContext)` слушает ближайшего вещателя сверху.

`Toolbar` ничего не принимает и не передаёт. Раньше писали `<ThemeContext.Provider>`, в React 19 хватает самого имени.

```quiz react-q-141
Кнопка стоит внутри двух `ThemeContext`: снаружи «светлая», внутри «тёмная». Что она прочитает?
- [x] «тёмная»: берётся ближайший сверху
- [ ] «светлая»: главный тот, что выше
- [ ] Оба значения массивом
> Так внутри светлой страницы делают тёмную боковую панель.
```

## Контекст вместе с состоянием

```react run
import {createContext, useContext, useState, type ReactNode} from 'react';

interface Cart { count: number; add: () => void }
const CartContext = createContext<Cart | null>(null);

function useCart() {
    const cart = useContext(CartContext);
    if (!cart) throw new Error('useCart нужен внутри CartProvider');
    return cart;
}

function CartProvider({children}: {children: ReactNode}) {
    const [count, setCount] = useState(0);
    return <CartContext value={{count, add: () => setCount(count + 1)}}>{children}</CartContext>;
}

const Header = () => <header>🛒 {useCart().count}</header>;
const Product = () => <button onClick={useCart().add}>Пирожок в корзину</button>;

export default function App() {
    return <CartProvider><Header /><Product /></CartProvider>;
}
```

Так складывают маленькое хранилище: состояние внутри `CartProvider`, доступ через свой хук `useCart`. Забудешь обёртку, и хук сразу объяснит, что не так.

```bug
Каждая буква в поле перерисовывает всю страницу. Что лишнее в контексте?
---
<AppContext value={{
    user,
    language,
    searchText, <-
}}>
> При изменении значения рисуются все, кто слушает контекст. Быстро меняющееся держат рядом с полем, а в контексте оставляют редкое: тему, язык, пользователя.
```

```compare react
const theme = useContext(ThemeContext);
=== angular
theme = inject(ThemeService).theme;
> Внедрения зависимостей в React нет, его роль для общих данных играет контекст: значение берут у ближайшего предка.
=== vue
const theme = inject<string>('theme');
> `provide` и `inject` это `<Context value>` и `useContext`. Обновления тоже приходят сами.
```

```work
Сначала попробуй без контекста
Если пропс проходит два этажа, это нормально: видно, откуда он пришёл. Часто помогает передать готовую разметку через `children`. Контекст берут для настоящих «общих» вещей, а большое общее состояние держат в Zustand или Redux Toolkit: там слушают только нужный кусочек.
```

## Что запомнить

- `createContext`, `<Context value>`, `useContext`.
- Читается ближайшее значение сверху.
- В контексте держат то, что нужно многим и меняется редко.
