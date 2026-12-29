# Общее состояние двух компонентов

Два компонента показывают одно и то же число. Если каждый хранит своё, однажды числа разойдутся.

## Архив Горизонта

В оранжерее два термометра: у входа и у стола. Показывают разное, и Аравинд поливает по настроению. «Правда должна быть одна», — говорит он.

## Правда живёт выше

```react run
import {useState} from 'react';

function Field({label, value, onChange}: {label: string; value: number; onChange: (value: number) => void}) {
    return (
        <label>
            {label} <input type="number" value={value} onChange={event => onChange(Number(event.target.value))} />
        </label>
    );
}

export default function App() {
    const [celsius, setCelsius] = useState(20);
    return (
        <main>
            <p><Field label="°C" value={celsius} onChange={setCelsius} /></p>
            <p><Field
                label="°F"
                value={Math.round(celsius * 1.8 + 32)}
                onChange={value => setCelsius(Math.round((value - 32) / 1.8))}
            /></p>
            <p>{celsius > 25 ? 'Жарко, открой окно' : 'Растениям хорошо'}</p>
        </main>
    );
}
```

Меняй любое поле: второе подстроится. Состояние одно, в градусах Цельсия, а Фаренгейты каждый раз считаются.

Приём называется **подъём состояния**: значение переносят в ближайшего общего родителя.

- Вниз идут **данные**: `value={celsius}`.
- Вверх идёт **событие**: `onChange={setCelsius}`.

```quiz react-q-091
Почему Фаренгейты не положили во второй `useState`?
- [x] Их можно посчитать из Цельсия, а два состояния могут разойтись
- [ ] В компоненте разрешён только один `useState`
- [ ] Дробные числа нельзя хранить в состоянии
> Одна правда, остальное вычисляют. Это правило спасает чаще других.
```

## Кто хозяин значения

```react run
import {useState} from 'react';

function Section({title, open, onToggle}: {title: string; open: boolean; onToggle: () => void}) {
    return (
        <article>
            <button onClick={onToggle}>{open ? '▼' : '▶'} {title}</button>
            {open && <p>Подробности: {title.toLowerCase()}.</p>}
        </article>
    );
}

export default function App() {
    const [openId, setOpenId] = useState<string | null>('Погода');
    return ['Погода', 'Расписание', 'Кафе'].map(title => (
        <Section
            key={title}
            title={title}
            open={openId === title}
            onToggle={() => setOpenId(openId === title ? null : title)}
        />
    ));
}
```

Открыт только один раздел. Если бы каждый `Section` хранил своё `open`, соседи не узнали бы, что пора закрыться. Родитель хранит одно имя открытого раздела и раздаёт `true` и `false`.

```bug
Кнопка «Сбросить» не меняет число на экране. Почему?
---
function Counter({start}: {start: number}) {
    const [count, setCount] = useState(start); <-
    return <button onClick={() => setCount(count + 1)}>{count}</button>;
}
> Начальное значение читают один раз. Дальше `count` живёт сам, и новый `start` его не трогает. Либо число хранит родитель, либо родитель меняет `key`, и счётчик создаётся заново.
```

```compare react
<Field value={celsius} onChange={setCelsius} />
=== angular
<app-field [(value)]="celsius" />
> `model()` и двойные скобки заменяют пару «значение и функция». В React событие вверх это обычная функция в пропсах.
=== vue
<Field v-model="celsius" />
> `emit` не нужен: ребёнок просто вызывает функцию, которую ему передали.
```

```work
Поднимай ровно настолько, насколько нужно
Самая частая крайность: сложить всё состояние в `App`. Тогда буква в поле поиска перерисовывает весь экран, а пропсы идут через пять этажей. Состояние держат как можно ближе к месту, где оно нужно, и поднимают, только когда появился второй читатель.
```

## Что запомнить

- Одно значение хранит один компонент, остальные получают его пропсом.
- Данные идут вниз, события вверх.
- Что можно посчитать, не хранят.
