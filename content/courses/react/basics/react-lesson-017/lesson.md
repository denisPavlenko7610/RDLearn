# Suspense: ожидание описывают один раз

В прошлом уроке каждый компонент сам следил за ожиданием. А можно сказать иначе: «пока этот кусок не готов, показывай вот это».

## Архив Горизонта

Дельта вешает на недостроенный коридор одну табличку «Скоро откроем», а не по табличке на каждую дверь внутри.

## Прочитать промис

```react run
import {Suspense, use, useState} from 'react';

const loadMenu = (day: string) =>
    new Promise<string[]>(done => setTimeout(() => done(day === 'Среда' ? ['Суп', 'Какао'] : ['Пирог']), 700));

function Menu({promise}: {promise: Promise<string[]>}) {
    const dishes = use(promise);
    return <ul>{dishes.map(dish => <li key={dish}>{dish}</li>)}</ul>;
}

export default function App() {
    const [request, setRequest] = useState(() => loadMenu('Среда'));
    return (
        <main>
            <button onClick={() => setRequest(loadMenu('Четверг'))}>Четверг</button>
            <Suspense fallback={<p>⏳ Повар пишет меню…</p>}>
                <Menu promise={request} />
            </Suspense>
        </main>
    );
}
```

**`use(promise)`** возвращает готовое значение. Если его ещё нет, компонент «засыпает», а ближайший сверху **`<Suspense>`** показывает `fallback`.

`Menu` написан так, будто данные уже есть. Проверок на ожидание в нём нет вообще.

```quiz react-q-171
Почему промис создают в `useState`, а не пишут `use(loadMenu())` прямо в `Menu`?
- [x] Каждый рендер создавал бы новый промис, и ожидание никогда бы не кончилось
- [ ] `use` не умеет принимать вызов функции
- [ ] Так короче
> Промис должен быть одним и тем же между рендерами. Обычно за этим следит фреймворк или библиотека.
```

## Одна граница или три

```react run
import {Suspense, use} from 'react';

const later = (text: string, ms: number) => new Promise<string>(done => setTimeout(() => done(text), ms));
const news = later('Открылся новый док', 500);
const weather = later('Ветер стих', 1500);

function Line({promise}: {promise: Promise<string>}) {
    return <p>{use(promise)}</p>;
}

export default function App() {
    return (
        <>
            <h3>Вместе</h3>
            <Suspense fallback={<p>⏳</p>}><Line promise={news} /><Line promise={weather} /></Suspense>
            <h3>По отдельности</h3>
            <Suspense fallback={<p>⏳ новости</p>}><Line promise={news} /></Suspense>
            <Suspense fallback={<p>⏳ погода</p>}><Line promise={weather} /></Suspense>
        </>
    );
}
```

Общая граница ждёт самого медленного и показывает всё разом. Отдельные открываются по мере готовности. Что лучше, решает не код, а смысл: прыгающие куски раздражают не меньше долгого ожидания.

## А ошибка?

Отклонённый промис ловит **граница ошибок**: компонент сверху, который покажет запасной экран. О ней следующий модуль.

```pairs
Кто за что отвечает?
use(promise) = Прочитать готовое значение
<Suspense fallback> = Показать заставку, пока ждём
Граница ошибок = Показать запасной экран при отказе
Компонент внутри = Нарисовать данные, будто они уже есть
> Каждый занят одним делом, поэтому компонент с данными получается коротким.
```

```compare react
<Suspense fallback={<Spinner />}><Menu promise={request} /></Suspense>
=== angular
@defer { <app-menu /> } @placeholder { <app-spinner /> }
> `@defer` откладывает загрузку кода. Suspense ждёт и код (`lazy`), и данные.
=== vue
<Suspense><Menu /><template #fallback><Spinner /></template></Suspense>
> Имя и смысл те же. Во Vue компонент ждёт через `await` в `setup`, в React через `use`.
```

```work
Скелет вместо крутилки
Серые прямоугольники на месте будущих строк воспринимаются быстрее кружка, хотя ждать столько же: страница не прыгает, когда приходят данные. Заставку делают той же высоты, что и готовый блок. А если ответ приходит за 100 мс, заставка только мигнёт, и лучше её не показывать.
```

## Что запомнить

- `use` читает промис, `Suspense` показывает заставку.
- Промис создают один раз и передают вниз.
- Граница определяет, какой кусок появляется целиком.
