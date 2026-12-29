# Пропсы: одна деталь, разные данные

Одинаковые вывески полезны, но скучны. Настоящий компонент получает данные и показывает их по-своему.

## Архив Горизонта

Рен держит в руках ключ с крутилкой: одна ручка, любой размер. «Зачем мне десять ключей, если можно подкрутить?»

## Данные приходят сверху

```react run
interface TrainProps {
    to: string;
    minutes: number;
}

function Train({to, minutes}: TrainProps) {
    return <p>🚆 {to}: через {minutes} мин</p>;
}

export default function App() {
    return (
        <main>
            <Train to="Маяк" minutes={3} />
            <Train to="Порт" minutes={12} />
        </main>
    );
}
```

**Пропсы** — это данные, которые родитель передаёт компоненту, как атрибуты тегу. Внутри они приходят одним объектом, его сразу разбирают на имена.

`interface` говорит, какие пропсы нужны. Забудешь `minutes`, и редактор подчеркнёт строку ещё до запуска.

Строку передают в кавычках, всё остальное в скобках: `minutes={3}`.

```quiz react-q-031
Что придёт в компонент из записи `<Train to="Маяк" minutes="3" />`?
- [x] Строка `"3"`, а не число
- [ ] Число `3`
- [ ] Ошибка при запуске
> Кавычки всегда дают строку. `"3" + 1` станет `"31"`, поэтому числа передают в скобках.
```

## Содержимое между тегами

```react run
import type {ReactNode} from 'react';

function Panel({title, tone = 'lavender', children}: {title: string; tone?: string; children: ReactNode}) {
    return (
        <section style={{background: tone, padding: 12, marginBottom: 8}}>
            <h3>{title}</h3>
            {children}
        </section>
    );
}

export default function App() {
    return (
        <>
            <Panel title="Погода">Ясно, ветер слабый.</Panel>
            <Panel title="Тревога" tone="mistyrose">
                <button>Проверить шлюз</button>
            </Panel>
        </>
    );
}
```

- **`children`** это всё, что стоит между открывающим и закрывающим тегом.
- `tone = 'lavender'` задаёт **значение по умолчанию**, если цвет не передали.

## Пропсы только читают

```react run
function Price({value}: {value: number}) {
    const withTip = value + 1;
    return <p>К оплате: {withTip}</p>;
}

export default function App() {
    return <Price value={10} />;
}
```

Компонент не меняет свои пропсы: они принадлежат родителю. Нужно другое число — посчитай его в новую переменную.

```bug
Скидка то появляется, то нет. Какая строка нарушает правило?
---
function Ticket({price}: {price: {amount: number}}) {
    price.amount = price.amount - 1; <-
    return <b>{price.amount}</b>;
}
> Функция изменила чужой объект. React может нарисовать компонент дважды, и скидка сработает дважды. Нужна новая переменная: `const final = price.amount - 1`.
```

```compare react
function Train({to}: {to: string}) {
    return <p>{to}</p>;
}
=== angular
to = input.required<string>();
template: `<p>{{ to() }}</p>`
> `input()` не нужен: данные приходят аргументом функции и читаются без скобок вызова.
=== vue
const {to} = defineProps<{to: string}>();
<template><p>{{ to }}</p></template>
> `defineProps` заменяет параметр функции. Слоты из Vue здесь превратились в `children`.
```

```work
Много пропсов это сигнал
Когда у кнопки набирается пятнадцать пропсов вроде `isBig`, `isRed`, `withIconLeft`, её уже никто не помнит. Чаще помогает `children`: пусть родитель сам решит, что лежит внутри. В готовых библиотеках поэтому пишут `<Card><Card.Title>`, а не `<Card title icon footer bordered>`.
```

## Что запомнить

- Данные идут сверху вниз: родитель передал, компонент показал.
- Числа, объекты и функции передают в фигурных скобках.
- Пропсы не меняют, новое значение кладут в переменную.
