# Проверить компонент

Проверки к заданиям этого курса делают то же, что ты: находят кнопку, нажимают и смотрят на экран. Напишем такую сами.

## Архив Горизонта

Вера проверяет двери библиотеки по вечерам: подходит, дёргает ручку, смотрит. «Чертёж замка мне не нужен. Мне нужно, чтобы дверь была закрыта».

## Что проверяют

Хорошая проверка идёт по трём шагам: **подготовь, сделай, сверь**.

```react run
import {useState} from 'react';

function Counter() {
    const [count, setCount] = useState(0);
    return <button onClick={() => setCount(count + 1)}>Гостей: {count}</button>;
}

const wait = () => new Promise(done => setTimeout(done, 30));

async function testCounter(page: HTMLElement) {
    const button = page.querySelector('button')!; // подготовь
    button.click(); // сделай
    button.click();
    await wait();
    const passed = button.textContent === 'Гостей: 2'; // сверь
    console.log(passed ? '✓ считает нажатия' : `✗ на кнопке «${button.textContent}»`);
}

export default function App() {
    return (
        <main>
            <section id="stage"><Counter /></section>
            <button onClick={() => testCounter(document.querySelector('#stage')!)}>Запустить проверку</button>
        </main>
    );
}
```

Запусти проверку дважды. Второй раз она упадёт: счётчик помнит прошлые нажатия. Поэтому каждую проверку начинают **с чистого компонента**.

## Как это пишут в проекте

В проектах берут **Vitest** и **Testing Library**. Та же проверка:

```tsx
test('считает гостей', async () => {
    render(<Counter />);
    const button = screen.getByRole('button', {name: /гостей/i});
    await userEvent.click(button);
    expect(button).toHaveTextContent('Гостей: 1');
});
```

`getByRole` ищет элемент так, как его видит человек и экранный диктор: «кнопка с надписью». Если не нашёл, возможно, и человек не найдёт.

```pairs
Что лучше искать в проверке?
Кнопка «Сохранить» = getByRole('button', {name: 'Сохранить'})
Поле с подписью «Имя» = getByLabelText('Имя')
Сообщение об ошибке = getByRole('alert')
То, чего быть не должно = queryByText('Ошибка')
> `getBy` падает, если не нашёл. `queryBy` возвращает `null`, им проверяют отсутствие. `findBy` ждёт появления.
```

```quiz react-q-221
Какая проверка переживёт переделку компонента?
- [x] «Нажали Добавить, в списке появилась строка»
- [ ] «Состояние `items` содержит один объект»
- [ ] «Вызвана функция `handleClick`»
> Устройство меняют часто, поведение редко. Проверка на устройство ломается, когда всё работает.
```

```bug
Проверка иногда падает, хотя компонент работает. Какая строка торопится?
---
await userEvent.click(button);
expect(screen.getByText('Сохранено')).toBeVisible(); <-
> Ответ приходит не сразу. Нужно подождать: `await screen.findByText('Сохранено')`.
```

```compare react
render(<Counter />); await userEvent.click(screen.getByRole('button'));
=== angular
await render(Counter); await userEvent.click(screen.getByRole('button'));
> Testing Library есть и для Angular, проверки выглядят почти одинаково. Без неё работают через `TestBed`.
=== vue
render(Counter); await userEvent.click(screen.getByRole('button'));
> И для Vue тоже. Умение искать по роли переезжает между фреймворками целиком.
```

```work
Сеть в проверках подменяют
Настоящий сервер медленный и меняет ответы. Поэтому берут MSW: он перехватывает запросы и отвечает заготовкой. Так проверяют и редкое: пустой список, ошибку 500, медленный ответ. Несколько главных путей проверяют ещё и в настоящем браузере через Playwright.
```

## Что запомнить

- Подготовь, сделай, сверь. Каждый раз с чистого листа.
- Ищи по роли и надписи, а не по классу.
- Проверяй поведение, а не устройство.
