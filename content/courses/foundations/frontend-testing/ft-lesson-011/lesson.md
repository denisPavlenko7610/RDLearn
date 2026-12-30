# Нажать и напечатать

Нарисовать мало: страница живёт от нажатий. **`user-event`** нажимает и печатает за человека, буква за буквой, как настоящие пальцы.

## Архив Горизонта

Рен испытывал форму. Напечатал имя, нажал «Готово», записал в журнал. К вечеру в базе появилось триста гостей: Рен, Рен 2, Рен 3 и «ааа». Всем накрыли ужин. Рен старался, но съел только девять.

## Счётчик

```react run
import {useState} from 'react';

export default function Counter({limit = 3}) {
    const [count, setCount] = useState(0);
    return (
        <main>
            <p>Чашек: {count}</p>
            <button onClick={() => setCount(count + 1)} disabled={count >= limit}>Ещё чаю</button>
        </main>
    );
}
// Counter.test.jsx
import {test, expect} from 'vitest';
import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Counter from './App';

test('считает чашки', async () => {
    const user = userEvent.setup();
    render(<Counter />);
    await user.click(screen.getByRole('button', {name: 'Ещё чаю'}));
    expect(screen.getByText('Чашек: 1')).toBeVisible();
});

test('после предела кнопка отдыхает', async () => {
    const user = userEvent.setup();
    render(<Counter limit={1} />);
    const more = screen.getByRole('button', {name: 'Ещё чаю'});
    await user.click(more);
    await user.click(more);
    expect(more).toBeDisabled();
    expect(screen.getByText('Чашек: 1')).toBeVisible();
});
```

Каждое действие ждут: `await user.click(…)`. Без `await` проверка обгонит экран.

```quiz ft-q-111
Почему тест не проверяет `count` внутри компонента?
- [ ] Это слишком медленно
- [x] Человек видит текст, а не состояние
- [ ] React это запрещает
> Перепишешь `useState` на `useReducer`, и для человека ничего не изменится. Для хорошего теста тоже.
```

## Форма

```react run
import {useState} from 'react';

export default function Login({onEnter = () => {}}) {
    const [error, setError] = useState('');
    const submit = event => {
        event.preventDefault();
        const name = new FormData(event.target).get('name').trim();
        if (!name) return setError('Как тебя зовут?');
        setError('');
        onEnter(name);
    };
    return (
        <form onSubmit={submit}>
            <label>Имя <input name="name" /></label>
            <button>Войти</button>
            {error && <p role="alert">{error}</p>}
        </form>
    );
}
// Login.test.jsx
import {test, expect, vi} from 'vitest';
import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Login from './App';

test('отдаёт имя', async () => {
    const user = userEvent.setup();
    const onEnter = vi.fn();
    render(<Login onEnter={onEnter} />);
    await user.type(screen.getByLabelText('Имя'), 'Кай{Enter}');
    expect(onEnter).toHaveBeenCalledWith('Кай');
});

test('без имени просит представиться', async () => {
    const user = userEvent.setup();
    const onEnter = vi.fn();
    render(<Login onEnter={onEnter} />);
    await user.click(screen.getByRole('button', {name: 'Войти'}));
    expect(screen.getByRole('alert')).toHaveTextContent('Как тебя зовут?');
    expect(onEnter).not.toHaveBeenCalled();
});
```

Пропс `onEnter` стал дублёром: компонент проверен целиком, а в базу не попал ни один Рен.

```order ft-q-112
Тест формы по шагам
1. render(<Login onEnter={onEnter} />);
2. await user.type(screen.getByLabelText('Имя'), 'Кай');
3. await user.click(screen.getByRole('button', {name: 'Войти'}));
4. expect(onEnter).toHaveBeenCalledWith('Кай');
> Прочитай вслух: нарисовали, напечатали имя, нажали «Войти», имя ушло. Это почти рассказ пользователя.
```

```bug ft-q-113
Тест падает: в поле пусто, хотя печатали.
---
test('печатает имя', async () => {
    render(<Login />);
    user.type(screen.getByLabelText('Имя'), 'Кай'); <-
    expect(screen.getByLabelText('Имя')).toHaveValue('Кай');
});
> Пальцы ещё печатают, а проверка уже смотрит. Нужен `await`.
```

```compare react
await user.click(screen.getByRole('button', {name: 'Войти'}));
=== angular
await user.click(screen.getByRole('button', {name: 'Войти'}));
> `user-event` общий. Встроенный путь: harness компонента или `nativeElement.click()` и `await fixture.whenStable()`.
=== vue
await wrapper.get('button').trigger('click');
> Так в Vue Test Utils: `trigger` возвращает обещание, его тоже ждут. С Testing Library код такой же, как в React.
```

```work
fireEvent и user-event
В старых тестах встретишь `fireEvent.click(button)`: он шлёт одно событие. Настоящий палец шлёт десяток: навёл, нажал, получил фокус, отпустил. `user-event` повторяет их все и не нажмёт на выключенную кнопку. Поэтому новые тесты пишут на нём, а старые меняют, когда всё равно туда зашли.
```

## Что запомнить

- `await user.click(…)`, `await user.type(…)`.
- Проверяй экран и вызванный пропс, а не состояние.
- `{Enter}` в тексте это клавиша.
