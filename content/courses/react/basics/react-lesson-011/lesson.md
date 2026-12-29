# Когда эффект не нужен

После знакомства с эффектом хочется решать им всё. Половина эффектов в проектах лишние: они добавляют рендеры и ошибки.

## Архив Горизонта

Марк нашёл в отделе журнал, который переписывают из другого журнала. Каждый час, вручную. «А зачем второй?» — «Чтобы сверять с первым».

## Не пересчитывай эффектом

```react run
import {useEffect, useState} from 'react';

const prices = [4, 7, 12, 20];

function Slow() {
    const [limit, setLimit] = useState(10);
    const [found, setFound] = useState<number[]>([]);
    useEffect(() => setFound(prices.filter(price => price <= limit)), [limit]);
    console.log('с эффектом: лимит', limit, 'найдено', found.length);
    return <button onClick={() => setLimit(limit + 10)}>Эффект: {found.length}</button>;
}

function Simple() {
    const [limit, setLimit] = useState(10);
    const found = prices.filter(price => price <= limit);
    console.log('без эффекта: лимит', limit, 'найдено', found.length);
    return <button onClick={() => setLimit(limit + 10)}>Вычисление: {found.length}</button>;
}

export default function App() {
    return <><Slow /><Simple /></>;
}
```

Нажми обе кнопки и сравни консоль. Первый компонент рисуется дважды, и в первый раз с **неправильным** числом. Второй сразу показывает верное.

Правило простое: значение можно посчитать из пропсов и состояния — **считай в рендере**.

```quiz react-q-111
Есть `firstName` и `lastName`. Как получить полное имя?
- [x] `const fullName = firstName + ' ' + lastName` прямо в компоненте
- [ ] `useState` и `useEffect`, который их складывает
- [ ] `useEffect` без зависимостей
> Переменная всегда свежая. Состояние пришлось бы догонять.
```

## Действие человека это не эффект

```bug
Письмо о заказе уходит само при каждом открытии корзины. Где ошибка?
---
function Checkout({order}: {order: Order}) {
    useEffect(() => { sendMail(order); }, [order]); <-
    return <button onClick={() => pay(order)}>Оплатить</button>;
}
> Письмо должно уйти из-за нажатия, а не из-за показа страницы. Место ему в обработчике, рядом с `pay(order)`.
```

Спроси себя: **почему** этот код выполняется?

- Человек нажал кнопку — обработчик события.
- Изменились данные, и нужно другое значение — вычисление в рендере.
- Компонент показан и должен быть с чем-то соединён — эффект.

## Начать заново: ключ вместо эффекта

```react run
import {useState} from 'react';

function Chat({friend}: {friend: string}) {
    const [text, setText] = useState('');
    return <p>{friend}: <input value={text} onChange={event => setText(event.target.value)} /></p>;
}

export default function App() {
    const [friend, setFriend] = useState('Кай');
    return (
        <main>
            {['Кай', 'Рен'].map(name => <button key={name} onClick={() => setFriend(name)}>{name}</button>)}
            <h3>Без ключа</h3>
            <Chat friend={friend} />
            <h3>С ключом</h3>
            <Chat key={friend} friend={friend} />
        </main>
    );
}
```

Напиши что-нибудь Каю в обоих полях и переключись на Рена. Без ключа черновик уедет чужому человеку. Новый `key` говорит React: «это другой чат», и состояние создаётся заново.

```compare react
const total = items.reduce((sum, item) => sum + item.price, 0);
=== angular
total = computed(() => this.items().reduce((sum, item) => sum + item.price, 0));
> `computed` не нужен: компонент и так выполняется заново при каждом изменении.
=== vue
const total = computed(() => items.value.reduce((sum, item) => sum + item.price, 0));
> Во Vue `setup` выполняется один раз, поэтому нужен `computed`. В React достаточно переменной.
```

```work
Вопрос на собеседовании с подвохом
«Как с помощью `useEffect` пересчитать сумму корзины?» Хороший ответ начинается со слова «никак»: сумма вычисляется в рендере. Потом добавляют, что при тяжёлом расчёте помогает `useMemo`, а React Compiler делает это за тебя.
```

## Что запомнить

- Можно посчитать — считай в рендере.
- Нажатия живут в обработчиках.
- Сбросить состояние помогает новый `key`.
