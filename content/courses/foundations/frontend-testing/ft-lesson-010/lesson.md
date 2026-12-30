# Найти на экране

Человек не знает имён классов и состояния компонента. Он видит заголовок, кнопку и поле с подписью. Хороший тест смотрит так же. Для этого есть **Testing Library**.

## Архив Горизонта

В инструкции написали: «нажмите третий элемент второго ряда». Мебель переставили. Вера нажала третий элемент второго ряда. Это был Кай. Кай сказал «ой», но не включился. Теперь в инструкции пишут, что на кнопке нарисовано.

## Компонент и тест рядом

Под страницей видны результаты тестов. Поменяй текст в компоненте и посмотри, какой упадёт.

```react run
export default function Shelf({books = ['Чайники', 'Мосты']}) {
    return (
        <main>
            <h1>Полка</h1>
            <ul>{books.map(book => <li key={book}>{book}</li>)}</ul>
            <button>Взять книгу</button>
        </main>
    );
}
// Shelf.test.jsx
import {test, expect} from 'vitest';
import {render, screen} from '@testing-library/react';
import Shelf from './App';

test('показывает книги', () => {
    render(<Shelf books={['Носики']} />);
    expect(screen.getByRole('heading', {name: 'Полка'})).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
});

test('книгу можно взять', () => {
    render(<Shelf />);
    expect(screen.getByRole('button', {name: 'Взять книгу'})).toBeEnabled();
});
```

- **`render`** рисует компонент, пропсы любые.
- **`screen`** ищет по нарисованному.
- **`getByRole(роль, {name})`** это главный способ: роль и подпись.

```pairs ft-q-101
Элемент и его роль
<button> = button
<a href> = link
<h1>…<h6> = heading
<input> с подписью = textbox
<li> = listitem
> Роли читает и программа для незрячих. Не находится по роли в тесте, значит, и человеку с ней плохо. Тест заодно проверяет доступность.
```

## get, query и find

```pairs ft-q-102
Начало имени и что сделает
getBy… = нашёл или сразу ошибка
queryBy… = нашёл или null, для «этого нет»
findBy… = подождёт, пока появится
getAllBy… = список, не меньше одного
> Проверка «сообщения нет» пишется через `query`: `expect(screen.queryByText('Ошибка')).toBeNull()`.
```

```bug ft-q-103
Проверяли, что ошибки нет, а тест падает.
---
test('без ошибок', () => {
    render(<Form />);
    expect(screen.getByRole('alert')).toBeNull(); <-
});
> `getBy` не нашёл и сам бросил ошибку, до `toBeNull` не дошло. Для отсутствия нужен `queryByRole`.
```

```quiz ft-q-104
Как лучше найти поле с подписью «Имя»?
- [ ] `container.querySelector('.form__input--name')`
- [ ] `screen.getByTestId('name-input')`
- [x] `screen.getByLabelText('Имя')`
> Подпись видит человек. Класс поменяют при следующей уборке стилей, и тест упадёт зря. `data-testid` оставь для того, у чего ни роли, ни текста нет.
```

```compare react
render(<Shelf />);
screen.getByRole('button', {name: 'Взять книгу'});
=== angular
await render(Shelf);
screen.getByRole('button', {name: 'Взять книгу'});
> Это пакет `@testing-library/angular`. Встроенный способ это `TestBed.createComponent(Shelf)`.
=== vue
render(Shelf);
screen.getByRole('button', {name: 'Взять книгу'});
> Поиск одинаковый у всех трёх. Официальный инструмент Vue называется Vue Test Utils.
```

```work
Ошибка поиска сама подсказывает
Не нашёлся элемент, и Testing Library печатает всё, что на странице есть: роли и подписи. Часто сразу видно: кнопка называется «Взять», а не «Взять книгу». Прочитай это, прежде чем лезть в код. А `screen.debug()` покажет разметку целиком.
```

## Что запомнить

- Ищи по роли и подписи.
- `getBy` есть, `queryBy` нет, `findBy` подожду.
- Не ищи по классам.
