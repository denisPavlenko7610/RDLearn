# Ссылки: дотянуться до элемента

React сам управляет страницей, но иногда нужно ткнуть в конкретный элемент: поставить курсор, прокрутить, включить видео.

## Архив Горизонта

Мира открывает журнал смены и каждый раз ищет мышкой первое поле. «Пусть курсор уже ждёт меня там».

## Коробка с одним значением

```react run
import {useRef} from 'react';

export default function App() {
    const input = useRef<HTMLInputElement>(null);
    return (
        <main>
            <input ref={input} placeholder="Имя кота" />
            <button onClick={() => input.current?.focus()}>Поставить курсор</button>
            <button onClick={() => { input.current!.value = ''; }}>Стереть</button>
        </main>
    );
}
```

**Ссылка** (`useRef`) это коробка с одним полем `current`. Передай её в атрибут `ref`, и React положит туда настоящий элемент страницы.

До первого показа там `null`: элемента ещё нет. Поэтому к нему обращаются в обработчиках и эффектах, а не во время рендера.

## Память без перерисовки

```react run
import {useRef, useState} from 'react';

export default function App() {
    const started = useRef(0);
    const [result, setResult] = useState('');
    return (
        <main>
            <button onClick={() => { started.current = Date.now(); setResult('…'); }}>Старт</button>
            <button onClick={() => setResult(`${Date.now() - started.current} мс`)}>Стоп</button>
            <p>{result}</p>
        </main>
    );
}
```

Время старта на экран не выводят, значит, и рисовать из-за него нечего. Ссылка помнит значение между рендерами, но её изменение React **не замечает**.

```pairs
Куда положить?
Текст, который видно на странице = useState
Номер таймера, чтобы его остановить = useRef
Сумма двух чисел из состояния = Обычная переменная
Элемент, куда ставят фокус = useRef и атрибут ref
> Вопрос один: должен ли экран измениться вместе со значением?
```

```quiz react-q-121
Число на кнопке берут из `count.current`, а при нажатии пишут `count.current += 1`. Что видно?
- [x] Старое число, пока что-то другое не вызовет рендер
- [ ] Число растёт с каждым нажатием
- [ ] Ошибку
> Ссылка изменилась, но никто не попросил рендер. Всё, что видно, хранят в состоянии.
```

## Дать ссылку своему компоненту

```bug
Курсор не ставится, в консоли ошибка: `current` пуст. Какая строка виновата?
---
function Field({ref}: {ref: React.Ref<HTMLInputElement>}) {
    return <label>Имя <input /></label>; <-
}
const box = useRef<HTMLInputElement>(null);
<Field ref={box} />
> `ref` дошёл до `Field`, но до поля его не донесли: нужно `<input ref={ref} />`. В React 19 `ref` это обычный проп, раньше для этого писали `forwardRef`.
```

```compare react
const input = useRef<HTMLInputElement>(null);
<input ref={input} />
=== angular
input = viewChild.required<ElementRef>('field');
template: `<input #field>`
> Имя через решётку не нужно: связью служит сам объект, переданный в `ref`.
=== vue
const input = useTemplateRef('field');
<input ref="field">
> Осторожно со словом: во Vue `ref` это состояние, которое обновляет экран. В React `useRef` экран не трогает.
```

```work
Ссылка это запасной выход
Видишь `ref`, чтобы поменять текст или спрятать блок? Это обходит React, и при следующем рендере всё вернётся. Законные поводы: фокус, прокрутка, размеры, видео, холст, чужая библиотека с картой или графиком.
```

## Что запомнить

- `useRef` хранит значение, которое не рисуют.
- `ref={коробка}` кладёт в неё настоящий элемент.
- Читают и меняют `current` в обработчиках и эффектах.
