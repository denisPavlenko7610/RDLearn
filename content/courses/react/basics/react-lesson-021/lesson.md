# Лишние рендеры

Рендер это не беда: обычно он занимает доли миллисекунды. Беда, когда на каждую букву заново считается список на пять тысяч строк.

## Архив Горизонта

Марк требует: «Ускорьте всё!» Инженер отвечает вопросом: «А что именно медленно?» Марк задумался, и это было полезнее, чем ускорять всё.

## Кто рисуется вместе с кем

```react run
import {memo, useState} from 'react';

function slow(label: string) {
    const end = performance.now() + 60;
    while (performance.now() < end);
    console.log('рисую', label);
}

function Plain() { slow('обычный список'); return <p>Обычный список</p>; }
const Remembered = memo(function Remembered() { slow('список с memo'); return <p>Список с memo</p>; });

function Search() {
    const [text, setText] = useState('');
    return <input value={text} onChange={event => setText(event.target.value)} placeholder="здесь быстро" />;
}

export default function App() {
    const [text, setText] = useState('');
    return (
        <main>
            <input value={text} onChange={event => setText(event.target.value)} placeholder="здесь тянет соседей" />
            <Search />
            <Plain />
            <Remembered />
        </main>
    );
}
```

Печатай в первом поле и смотри в консоль: рисуется обычный список. Потом во втором: не рисуется никто.

Изменилось состояние — рисуется компонент-хозяин **и все его дети**. Отсюда два способа, и первый лучше:

1. **Опустить состояние** туда, где оно нужно, как в `Search`.
2. **`memo`**: не рисовать компонент, пока его пропсы те же самые.

```bug
`memo` стоит, а `Row` всё равно рисуется каждый раз. Почему?
---
const Row = memo(function Row({onPick, item}) { return <li onClick={onPick}>{item.title}</li>; });

function List({items, pick}) {
    return items.map(item =>
        <Row key={item.id} item={item} onPick={() => pick(item.id)} /> <-
    );
}
> Стрелка создаётся заново при каждом рендере, для `memo` это новый проп. Раньше её запоминали через `useCallback`, теперь это делает компилятор.
```

## Компилятор вместо ручной работы

**React Compiler** сам находит, что можно запомнить между рендерами. Поэтому в новых проектах `memo`, `useMemo` и `useCallback` руками почти не пишут. Встретить их всё равно придётся: в старом коде и на собеседовании.

```pairs
Что запоминает?
memo(Component) = Готовую разметку, пока пропсы те же
useMemo(fn, deps) = Результат тяжёлого расчёта
useCallback(fn, deps) = Саму функцию, чтобы она не была новой
React Compiler = Всё это сам, без твоего участия
> Правило у всех одно: сравнивают ссылки, как в уроке про неизменяемое состояние.
```

## Длинные списки

Десять тысяч строк не спасёт никакая память: столько элементов тяжело самому браузеру. Рисуют только видимые, это называют **виртуализацией**.

```react run
import {useState} from 'react';

const total = 10_000;
const rowHeight = 28;

export default function App() {
    const [top, setTop] = useState(0);
    const first = Math.floor(top / rowHeight);
    const visible = Array.from({length: 9}, (_, index) => first + index).filter(index => index < total);
    return (
        <>
            <p>Строк {total}, на странице {visible.length}</p>
            <div style={{height: 196, overflow: 'auto', border: '1px solid silver'}}
                 onScroll={event => setTop(event.currentTarget.scrollTop)}>
                <div style={{height: total * rowHeight, position: 'relative'}}>
                    {visible.map(index => (
                        <div key={index} style={{position: 'absolute', top: index * rowHeight, padding: '0 8px'}}>
                            Рейс {index + 1}
                        </div>
                    ))}
                </div>
            </div>
        </>
    );
}
```

```quiz react-q-211
Страница тормозит при вводе. С чего начать?
- [x] Записать работу в React DevTools Profiler и найти медленный компонент
- [ ] Обернуть всё в `memo`
- [ ] Переписать на другой фреймворк
> Без замера чинят не то. Память тоже не бесплатна: сравнение пропсов стоит времени.
```

```compare react
const sorted = useMemo(() => items.toSorted(), [items]);
=== angular
sorted = computed(() => this.items().toSorted());
> Сигналы помнят результат сами и знают, кто от кого зависит. React узнаёт это из массива зависимостей или от компилятора.
=== vue
const sorted = computed(() => items.value.toSorted());
> Vue перерисовывает только тех, кто прочитал изменившееся. Поэтому аналога `memo` там почти не вспоминают.
```

```work
Чаще всего тормозит не React
Картинка на пять мегабайт, запрос в цикле, гигантская библиотека ради одной функции: это даёт секунды. Лишний рендер даёт миллисекунды. Смотрят сверху вниз: сеть, размер кода, и только потом рендеры.
```

## Что запомнить

- Дети рисуются вместе с родителем.
- Сначала замерь, потом опусти состояние, и только потом `memo`.
- Длинный список рисуют по кускам.
