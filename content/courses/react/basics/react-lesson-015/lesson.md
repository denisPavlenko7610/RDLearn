# Редьюсер: все правила в одном месте

Пять кнопок меняют одни и те же данные пятью способами. Правила разбросаны по обработчикам, и никто не помнит их все.

## Архив Горизонта

Вера ведёт журнал библиотеки: выдали, вернули, продлили. «Записываю событие, а не исправляю книгу. Тогда всегда видно, почему стало так».

## Действие и правило

```react run
import {useReducer} from 'react';

interface State { cups: number; money: number }
type Action = {type: 'brew'} | {type: 'sell'; price: number} | {type: 'close'};

function cafe(state: State, action: Action): State {
    switch (action.type) {
        case 'brew':
            return {...state, cups: state.cups + 1};
        case 'sell':
            if (state.cups === 0) return state;
            return {cups: state.cups - 1, money: state.money + action.price};
        case 'close':
            return {cups: 0, money: state.money};
    }
}

export default function App() {
    const [state, dispatch] = useReducer(cafe, {cups: 2, money: 0});
    return (
        <main>
            <p>Кружек: {state.cups}, монет: {state.money}</p>
            <button onClick={() => dispatch({type: 'brew'})}>Сварить</button>
            <button onClick={() => dispatch({type: 'sell', price: 3})}>Продать</button>
            <button onClick={() => dispatch({type: 'close'})}>Закрыть кафе</button>
        </main>
    );
}
```

**Редьюсер** — это функция «было + действие = стало». Кнопки больше не меняют числа, они только сообщают, **что случилось**: `dispatch({type: 'sell', price: 3})`.

Правило «нельзя продать пустую кружку» написано один раз. Новая кнопка продажи его уже не забудет.

```order
Путь одного нажатия.
1. Кнопка вызывает `dispatch(action)`
2. React передаёт редьюсеру старое состояние и действие
3. Редьюсер возвращает новое состояние
4. Компонент рисуется с новым состоянием
> Редьюсер не трогает экран и ничего не отправляет. Он только считает.
```

## Чистая функция легко проверяется

```predict react-q-151
Что напечатает редьюсер без всякого React?
---
function lift(floor, action) {
    if (action === 'up') return Math.min(floor + 1, 3);
    if (action === 'down') return Math.max(floor - 1, 1);
    return floor;
}
console.log(['up', 'up', 'up', 'down'].reduce(lift, 1));
= 2
> Этажи: 2, 3, 3 (выше некуда), 2. Имя «редьюсер» и пришло от метода `reduce`.
```

Такую функцию проверяют без браузера: дал состояние, дал действие, сравнил ответ.

```quiz react-q-152
Что из этого нельзя делать внутри редьюсера?
- [x] Отправить запрос на сервер
- [ ] Вернуть то же самое состояние
- [ ] Выбрать ветку через `switch`
> React может вызвать редьюсер дважды, чтобы проверить его чистоту. Второе письмо клиенту никому не нужно.
```

```bug
Отмена не возвращает прошлый список. Что не так в редьюсере?
---
case 'add':
    state.items.push(action.item); <-
    return {...state};
> Старый массив испорчен, возвращаться не к чему. Редьюсер создаёт новое: `{...state, items: [...state.items, action.item]}`.
```

```compare react
const [state, dispatch] = useReducer(cafe, initial);
=== angular
sell(price: number) { patchState(this.store, s => ({cups: s.cups - 1, money: s.money + price})); }
> В Angular правила обычно лежат методами сервиса или NgRx Store. Здесь одна функция с действиями.
=== vue
const useCafe = defineStore('cafe', {actions: {sell(price) { this.cups--; this.money += price; }}});
> Pinia разрешает менять поля прямо в действии. Редьюсер всегда возвращает новое состояние.
```

```work
Журнал действий помогает искать ошибки
Redux построен на той же идее: одно хранилище, действия, чистые редьюсеры. Инструменты показывают список действий и позволяют отмотать назад к моменту, когда всё сломалось. Для одного компонента хватает `useReducer`, а большое хранилище берут, когда данные нужны многим экранам.
```

## Что запомнить

- Редьюсер: старое состояние и действие на входе, новое на выходе.
- Компонент говорит, что случилось, а не как это посчитать.
- Внутри нет запросов, таймеров и правок старого объекта.
