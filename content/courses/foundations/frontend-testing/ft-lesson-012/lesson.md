# Загрузка, ошибка, данные

Компонент с данными живёт в трёх видах: ждёт, получил, не получил. Глазами обычно видят только второй. Тест без труда покажет все.

## Архив Горизонта

Табло на вокзале показывало «Загрузка…». Час. День. Пассажиры решили, что это название города. Двенадцать человек купили туда билет. Говорят, там хорошо и тихо, только всё грузится.

## findBy ждёт сам

```react run
import {useEffect, useState} from 'react';

const pause = () => new Promise(resolve => setTimeout(resolve, 100));
const loadTrains = async () => { await pause(); return ['Порт', 'Маяк']; };

export default function Board({load = loadTrains}) {
    const [trains, setTrains] = useState(null);
    const [failed, setFailed] = useState(false);
    useEffect(() => {
        load().then(setTrains, () => setFailed(true));
    }, [load]);
    if (failed) return <p role="alert">Расписание не пришло</p>;
    if (!trains) return <p role="status">Загрузка…</p>;
    return <ul>{trains.map(train => <li key={train}>{train}</li>)}</ul>;
}
// Board.test.jsx
import {test, expect, vi} from 'vitest';
import {render, screen} from '@testing-library/react';
import Board from './App';

test('сначала ждёт, потом показывает', async () => {
    render(<Board />);
    expect(screen.getByRole('status')).toHaveTextContent('Загрузка…');
    expect(await screen.findAllByRole('listitem')).toHaveLength(2);
    expect(screen.queryByRole('status')).toBeNull();
});

test('говорит об ошибке', async () => {
    const load = vi.fn().mockRejectedValue(new Error('нет связи'));
    render(<Board load={load} />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Расписание не пришло');
});
```

**`findBy`** пробует снова и снова, до секунды. Появилось раньше, идёт дальше сразу. Никаких пауз на глазок.

```quiz ft-q-121
Почему `queryByRole('status')` в первом тесте стоит **после** `findAllByRole`?
- [x] Сначала дождались списка, потом проверили, что загрузка исчезла
- [ ] Порядок не важен
- [ ] `query` тоже ждёт
> `queryBy` смотрит один раз, прямо сейчас. Поставь его первым, и он честно найдёт ещё не исчезнувшую загрузку.
```

## Чем кормить компонент

```pairs ft-q-122
Способ и когда удобен
пропс load с дублёром = компонент маленький, загрузка приходит снаружи
поставщик в контексте = загрузку берут многие компоненты
подмена fetch или MSW = компонент сам ходит в сеть
настоящий сервер = только в нескольких тестах браузера
> Чем ниже по списку, тем тест честнее и медленнее. Большинство живёт в первых трёх строках.
```

```bug ft-q-123
Тест проходит, но иногда в консоли ошибка после его конца.
---
test('показывает загрузку', () => {
    render(<Board />); <-
    expect(screen.getByRole('status')).toBeVisible();
});
> Тест кончился, а загрузка ещё идёт и обновит уже убранный компонент. Дождись конца: `await screen.findAllByRole('listitem')`. Или дай загрузку, которая не закончится никогда: `load={() => new Promise(() => {})}`.
```

```fill ft-q-124
Нужно дождаться, пока дублёра вызовут.
---
await [[waitFor(() => expect(save).toHaveBeenCalled())|findByText('save')]];
> `waitFor` ждёт любое условие, а не только появление элемента. Внутрь клади одну проверку, действия оставь снаружи: их он повторил бы тоже.
```

```compare react
expect(await screen.findByRole('alert')).toBeVisible();
=== angular
expect(await screen.findByRole('alert')).toBeVisible();
> Без Testing Library: `await fixture.whenStable()`, потом проверка.
=== vue
await flushPromises();
expect(wrapper.find('[role=alert]').exists()).toBe(true);
> Во Vue Test Utils `flushPromises` ждёт все готовые обещания разом.
```

```work
Экран ошибки, которого никто не видел
Попроси показать экран ошибки своего проекта. Чаще всего его никто не видел: он белый, или там слово `undefined`. Тест на ошибку пишется за две минуты, зато дизайнер впервые увидит этот экран до людей, а не после. И не забудь кнопку «Попробовать снова»: проверь, что она правда пробует.
```

## Что запомнить

- Три вида: ждём, получили, не получили.
- `findBy` подождёт сам, `queryBy` смотрит сейчас.
- Дождись конца загрузки, прежде чем закончить тест.
