# Загрузка данных: четыре лица экрана

Данные приходят не сразу и не всегда. Пока их нет, человек смотрит на экран и решает, сломалось оно или думает.

## Архив Горизонта

Мира запросила расписание у соседней станции. Тишина. «Они думают, связь пропала или рейсов нет? Молчание бывает трёх видов, а выглядит одинаково».

## Загрузка руками

```react run
import {useEffect, useState} from 'react';

// Вместо сети: отвечает через полсекунды, а порт не отвечает никогда.
function loadTrains(place: string): Promise<string[]> {
    return new Promise((done, fail) =>
        setTimeout(() => (place === 'Порт' ? fail(new Error('Порт не отвечает')) : done(place === 'Маяк' ? ['08:10', '08:40'] : [])), 500));
}

function Trains({place}: {place: string}) {
    const [state, setState] = useState<{trains?: string[]; error?: string}>({});
    useEffect(() => {
        let current = true;
        setState({});
        loadTrains(place).then(
            trains => current && setState({trains}),
            error => current && setState({error: error.message}),
        );
        return () => { current = false; };
    }, [place]);

    if (state.error) return <p>⚠️ {state.error}</p>;
    if (!state.trains) return <p>⏳ Спрашиваю станцию…</p>;
    if (state.trains.length === 0) return <p>Сегодня рейсов нет.</p>;
    return <ul>{state.trains.map(time => <li key={time}>{time}</li>)}</ul>;
}

export default function App() {
    const [place, setPlace] = useState('Маяк');
    return (
        <main>
            {['Маяк', 'Порт', 'Архив'].map(name => <button key={name} onClick={() => setPlace(name)}>{name}</button>)}
            <h3>{place}</h3>
            <Trains place={place} />
        </main>
    );
}
```

Четыре исхода, четыре `return`: ошибка, ожидание, пусто, данные. Нажми все три кнопки.

## Гонка ответов

Человек быстро нажал «Маяк», потом «Порт». Ответ маяка может прийти **позже** и лечь поверх порта. Это называют **гонкой**.

Поэтому эффект заводит `let current = true`, а очистка ставит `false`. Опоздавший ответ проверяет флаг и молча уходит.

```quiz react-q-161
Почему нельзя написать `useEffect(async () => { ... }, [place])`?
- [x] Такая функция вернёт промис, а React ждёт функцию очистки
- [ ] `await` внутри компонента запрещён языком
- [ ] Эффект выполнится до загрузки страницы
> Асинхронную функцию объявляют внутри эффекта и сразу вызывают.
```

```bug
Иногда на экране чужие данные. Чего не хватает?
---
useEffect(() => {
    fetch(`/users/${id}`).then(r => r.json()).then(setUser); <-
}, [id]);
> Нет защиты от опоздавшего ответа. Нужен флаг в очистке или `AbortController`, который отменит сам запрос.
```

```compare react
useEffect(() => { load(id).then(setData); }, [id]);
=== angular
data = httpResource(() => `/trains/${this.id()}`);
> `httpResource` сам хранит загрузку и ошибку. В React это делает библиотека вроде TanStack Query.
=== vue
watch(id, async now => { data.value = await load(now); }, {immediate: true});
> Во Vue чаще берут `useFetch` из Nuxt или VueUse. От гонки защищаться нужно везде.
```

```work
В проектах это пишут не руками
Кэш, повтор при ошибке, обновление при возвращении на вкладку, отмена: всё это есть в TanStack Query. Компонент сжимается до одной строки: `const {data, error, isPending} = useQuery(...)`. Написать загрузку самому полезно один раз, чтобы понимать, от чего избавляет библиотека.
```

## Что запомнить

- У экрана с данными четыре лица: ждём, ошибка, пусто, данные.
- Опоздавший ответ нужно отбросить.
- В работе загрузку поручают библиотеке.
