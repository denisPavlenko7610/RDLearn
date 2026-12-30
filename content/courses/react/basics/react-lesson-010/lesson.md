# Эффекты: связь с внешним миром

Рендер только считает, как должен выглядеть экран. Но часам нужен таймер, а чату соединение. Для дел за пределами экрана есть отдельное место.

## Архив Горизонта

Дельта включила радиомаяк и ушла на другую платформу. Маяк пищит третьи сутки. «Включил — выключи», — просит дежурная смена.

## Включить и выключить

```react run
import {useEffect, useState} from 'react';

function Clock() {
    const [seconds, setSeconds] = useState(0);
    useEffect(() => {
        console.log('часы включены');
        const timer = setInterval(() => setSeconds(old => old + 1), 1000);
        return () => {
            console.log('часы выключены');
            clearInterval(timer);
        };
    }, []);
    return <h2>⏱ {seconds}</h2>;
}

export default function App() {
    const [visible, setVisible] = useState(true);
    return (
        <main>
            <button onClick={() => setVisible(!visible)}>{visible ? 'Убрать часы' : 'Повесить часы'}</button>
            {visible && <Clock />}
        </main>
    );
}
```

**Эффект** — это функция, которую React вызывает после того, как экран обновился. Она соединяет компонент с внешним миром: таймером, сетью, браузером.

Функция, которую эффект вернул, называется **очисткой**. React вызовет её, когда компонент исчезнет. Убери часы и посмотри в консоль.

```quiz react-q-101
Что будет, если не написать `clearInterval`?
- [x] Таймер продолжит тикать, хотя часов на экране уже нет
- [ ] Часы замрут, но останутся на экране
- [ ] React остановит таймер сам
> Каждое «повесить» добавит ещё один вечный таймер. Это и есть утечка.
```

## Когда повторять

Второй аргумент это **зависимости**: значения, от которых эффект зависит.

```react run
import {useEffect, useState} from 'react';

export default function App() {
    const [channel, setChannel] = useState(7);
    const [volume, setVolume] = useState(3);
    useEffect(() => {
        console.log(`подключён к каналу ${channel}`);
        return () => console.log(`отключён от канала ${channel}`);
    }, [channel]);
    return (
        <main>
            <p>Канал {channel}, громкость {volume}</p>
            <button onClick={() => setChannel(channel + 1)}>Канал +</button>
            <button onClick={() => setVolume(volume + 1)}>Громкость +</button>
        </main>
    );
}
```

Громкость меняй сколько угодно: соединение стоит. Сменил канал — React сначала убрал старое, потом подключил новое.

```pairs
Когда выполнится эффект?
useEffect(fn, []) = Один раз, когда компонент появился
useEffect(fn, [id]) = При появлении и когда изменится id
useEffect(fn) = После каждого рендера
return () => ... внутри = Перед повтором и когда компонент исчез
> Забыл зависимость — эффект живёт со старым значением. Линтер об этом предупреждает, спорить с ним не стоит.
```

```compare react
useEffect(() => { connect(id); return () => disconnect(id); }, [id]);
=== angular
effect(onCleanup => { connect(id()); onCleanup(() => disconnect(id())); });
> Зависимости перечисляют сами в массиве. Сигналы Angular находят их без списка.
=== vue
watch(id, (now, old, onCleanup) => { connect(now); onCleanup(() => disconnect(now)); }, {immediate: true});
> Нет отдельных `onMounted` и `onUnmounted`: одна функция включает, возвращённая выключает.
```

```work
В разработке эффект включится дважды
В режиме `StrictMode` React нарочно включает, выключает и снова включает каждый новый компонент. Если после этого в списке два одинаковых сообщения, значит, очистки нет или она неполная. Лечат очистку, а не StrictMode.
```

## Что запомнить

- Эффект нужен для мира за пределами экрана.
- Что включил, то выключи в возвращённой функции.
- В зависимостях всё, что эффект читает из компонента.
