# Граница ошибок

Одна опечатка в данных, и вместо страницы белый экран. React снимает с экрана всё дерево, если ошибку никто не поймал.

## Архив Горизонта

В старом доке одна искра гасила свет на всех этажах. Рен ставит перегородки: «Сгорит лампа в кладовке — кухня этого не заметит».

## Белый экран и перегородка

```react run
import {Component, useState, type ReactNode} from 'react';

class Boundary extends Component<{children: ReactNode; fallback: ReactNode}, {failed: boolean}> {
    state = {failed: false};
    static getDerivedStateFromError() {
        return {failed: true};
    }
    render() {
        return this.state.failed ? this.props.fallback : this.props.children;
    }
}

function Weather({data}: {data: {wind: number} | null}) {
    return <p>Ветер: {data!.wind} м/с</p>;
}

export default function App() {
    const [data, setData] = useState<{wind: number} | null>({wind: 4});
    return (
        <main>
            <h3>Станция работает</h3>
            <Boundary fallback={<p>🌫 Погода временно недоступна</p>}>
                <Weather data={data} />
            </Boundary>
            <button onClick={() => setData(null)}>Потерять данные</button>
        </main>
    );
}
```

Нажми кнопку: сломалась погода, а заголовок и кнопка живы.

**Граница ошибок** это компонент, который ловит ошибки рендера у всех, кто внутри. Единственное место, где в современном React до сих пор нужен класс. Обычно берут готовую: пакет `react-error-boundary`.

```quiz react-q-201
Какую ошибку граница **не** поймает?
- [x] Ошибку в обработчике `onClick`
- [ ] Ошибку в рендере дочернего компонента
- [ ] Ошибку в компоненте на три уровня ниже
> Граница следит за рендером. В обработчике рисовать нечего, там нужен обычный `try/catch`. А ошибки внутри действий формы граница поймает.
```

## Где ставить

```pairs
Где поставить границу?
Вокруг всего приложения = Последняя надежда вместо белого экрана
Вокруг каждой страницы = Меню остаётся, можно уйти на другую
Вокруг виджета погоды = Главное на странице работает без него
Вокруг каждой кнопки = Слишком мелко, проще исправить кнопку
> Думай так: без чего человек ещё может продолжить своё дело?
```

Рядом с границей почти всегда стоит `Suspense`: один ждёт, другая страхует.

```react run
import {Component, Suspense, use, useState, type ReactNode} from 'react';

class Boundary extends Component<{children: ReactNode; onRetry: () => void}, {failed: boolean}> {
    state = {failed: false};
    static getDerivedStateFromError() { return {failed: true}; }
    render() {
        if (!this.state.failed) return this.props.children;
        return <p>Связь пропала. <button onClick={this.props.onRetry}>Ещё раз</button></p>;
    }
}

let tries = 0;
const load = () => new Promise<string>((done, fail) =>
    setTimeout(() => (++tries % 2 ? fail(new Error('нет связи')) : done('Док свободен')), 700));

const News = ({promise}: {promise: Promise<string>}) => <p>📢 {use(promise)}</p>;

export default function App() {
    const [request, setRequest] = useState(load);
    const [round, setRound] = useState(0);
    return (
        <Boundary key={round} onRetry={() => { setRequest(load()); setRound(round + 1); }}>
            <Suspense fallback={<p>⏳ Слушаю эфир…</p>}><News promise={request} /></Suspense>
        </Boundary>
    );
}
```

Новый `key` создаёт границу заново, иначе она навсегда запомнила бы свою ошибку.

```bug
Граница стоит, а экран всё равно белый. Почему?
---
function Page() {
    const user = parseUser(rawText); <-
    return <Boundary fallback={<p>Ошибка</p>}><Profile user={user} /></Boundary>;
}
> Ошибка случилась в самом `Page`, а граница ловит только тех, кто **внутри** неё. Разбор данных нужно унести в `Profile`.
```

```compare react
<Boundary fallback={<p>Ошибка</p>}><Weather /></Boundary>
=== angular
{provide: ErrorHandler, useClass: StationErrorHandler}
> В Angular обработчик один на приложение. Граница React ещё и заменяет сломанный кусок экрана.
=== vue
onErrorCaptured(error => { failed.value = true; return false; });
> Хук в родителе делает то же самое, класс не нужен.
```

```work
Пойманную ошибку всё равно надо увидеть
Граница спасает экран, но прячет беду от тебя. В `componentDidCatch` ошибку отправляют в сервис вроде Sentry вместе с деревом компонентов. Иначе о поломке расскажут пользователи, причём не все и не сразу.
```

## Что запомнить

- Непойманная ошибка рендера убирает с экрана всё.
- Граница ловит ошибки детей, но не обработчиков и не свои.
- Ставят её там, где кусок страницы можно потерять.
