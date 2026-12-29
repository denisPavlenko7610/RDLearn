# Проект: доска заказов

Соберём всё вместе: доску заказов кафе. Она добавляет, переносит, фильтрует и не забывает после закрытия.

## Архив Горизонта

У Сэма заказы живут на салфетках. Одну унёс сквозняк, вторую съел робот. «Мне нужна доска, которую нельзя съесть».

## Сначала состояние, потом разметка

Прежде чем рисовать, ответь на три вопроса.

1. **Что хранить?** Список заказов и выбранный фильтр.
2. **Что посчитать?** Видимые заказы и число ожидающих.
3. **Кто хозяин?** Список нужен и форме, и доске, значит, он живёт в общем родителе.

```react run
import {useEffect, useReducer, useState} from 'react';

interface Order { id: number; dish: string; done: boolean }
type Action = {type: 'add'; dish: string} | {type: 'toggle'; id: number} | {type: 'remove'; id: number};

function orders(list: Order[], action: Action): Order[] {
    switch (action.type) {
        case 'add':
            return [...list, {id: Date.now(), dish: action.dish, done: false}];
        case 'toggle':
            return list.map(order => (order.id === action.id ? {...order, done: !order.done} : order));
        case 'remove':
            return list.filter(order => order.id !== action.id);
    }
}

const read = (): Order[] => JSON.parse(localStorage.getItem('orders') ?? '[]');

function NewOrder({onAdd}: {onAdd: (dish: string) => void}) {
    return (
        <form action={data => {
            const dish = String(data.get('dish')).trim();
            if (dish) onAdd(dish);
        }}>
            <input name="dish" placeholder="Что готовим?" /> <button>Добавить</button>
        </form>
    );
}

function OrderRow({order, dispatch}: {order: Order; dispatch: (action: Action) => void}) {
    return (
        <li>
            <label>
                <input type="checkbox" checked={order.done} onChange={() => dispatch({type: 'toggle', id: order.id})} />{' '}
                {order.done ? <s>{order.dish}</s> : order.dish}
            </label>{' '}
            <button aria-label={`Удалить ${order.dish}`} onClick={() => dispatch({type: 'remove', id: order.id})}>✕</button>
        </li>
    );
}

export default function App() {
    const [list, dispatch] = useReducer(orders, null, read);
    const [onlyWaiting, setOnlyWaiting] = useState(false);
    useEffect(() => localStorage.setItem('orders', JSON.stringify(list)), [list]);

    const waiting = list.filter(order => !order.done);
    const shown = onlyWaiting ? waiting : list;
    return (
        <main>
            <h2>Заказы: ждут {waiting.length}</h2>
            <NewOrder onAdd={dish => dispatch({type: 'add', dish})} />
            <label>
                <input type="checkbox" checked={onlyWaiting} onChange={() => setOnlyWaiting(!onlyWaiting)} /> только ждущие
            </label>
            {shown.length ? (
                <ul>{shown.map(order => <OrderRow key={order.id} order={order} dispatch={dispatch} />)}</ul>
            ) : (
                <p>Пусто. Можно выпить какао.</p>
            )}
        </main>
    );
}
```

Добавь пару заказов, отметь один, включи фильтр. Найди в коде всё, что было в курсе: список с ключами, условие, управляемую галочку, форму с `action`, редьюсер, эффект.

```pairs
Где искать причину?
Удалился не тот заказ = Ключ или условие в filter
Галочка нажалась, экран прежний = Старый объект изменили на месте
После перезагрузки пусто = Эффект с localStorage
Счётчик отстаёт на один = Число хранят в состоянии вместо расчёта
> Половина ошибок в React это три вещи: ключи, изменяемые данные и лишнее состояние.
```

## Что дальше

```quiz react-q-231
Доска нужна на двух компьютерах сразу. Что придётся поменять первым?
- [x] Место хранения: вместо `localStorage` сервер
- [ ] Все компоненты
- [ ] React на другую библиотеку
> Компоненты говорят «случилось вот что» и не знают, куда это сохраняют. Ради этого правила и вынесли в редьюсер.
```

Настоящему приложению понадобятся ещё **маршруты** (React Router или TanStack Router), **запросы** (TanStack Query) и **сборка** (Vite). Фреймворк вроде Next.js приносит всё это готовым.

```work
Новый проект начинают не с create-react-app
Эту утилиту закрыли. Сегодня пишут `npm create vite@latest` для приложения в браузере или берут Next.js, если страницы должен рисовать сервер. И первым делом включают линтер с правилами хуков: он ловит забытые зависимости раньше, чем их заметят гости.
```

## Что запомнить

- Сначала реши, что хранить, что считать и кто хозяин.
- Правила изменений держи вместе, разметку отдельно.
- Хранилище легко сменить, если компоненты о нём не знают.
