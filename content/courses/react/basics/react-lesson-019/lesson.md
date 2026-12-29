# Мгновенный отклик

Сердечко в хорошем приложении загорается мгновенно, хотя сервер ответит через секунду. Экран верит в лучшее и умеет признать ошибку.

## Архив Горизонта

Аравинд подписывает горшок «Томат» сразу, как посадил, а в журнал заносит вечером. Не взошло — табличку снимет.

## Сначала экран, потом сервер

```react run
import {useOptimistic, useState, startTransition} from 'react';

const wait = (ms: number) => new Promise(done => setTimeout(done, ms));
let attempt = 0;

async function saveLikes(value: number) {
    await wait(1000);
    if (++attempt % 3 === 0) throw new Error('Связь пропала');
    return value;
}

export default function App() {
    const [likes, setLikes] = useState(10);
    const [shown, showNow] = useOptimistic(likes);
    const [error, setError] = useState('');

    function like() {
        startTransition(async () => {
            showNow(likes + 1);
            setError('');
            try {
                const saved = await saveLikes(likes + 1);
                startTransition(() => setLikes(saved));
            } catch (problem) {
                setError((problem as Error).message);
            }
        });
    }

    return (
        <main>
            <button onClick={like}>❤️ {shown}</button>
            <p>На сервере: {likes} {error && `· ${error}, вернули как было`}</p>
        </main>
    );
}
```

Нажимай по одному разу и смотри на обе строки. Каждый третий запрос падает нарочно.

**`useOptimistic`** показывает временное значение, пока выполняется действие. Действие кончилось, и на экране снова настоящее состояние: новое, если сервер согласился, или старое, если нет. Откатывать руками ничего не нужно.

`startTransition` отмечает несрочную работу. Внутри него `useOptimistic` и живёт. Функция в `action` у формы уже завёрнута сама.

```order
Удачное нажатие на сердечко.
1. Экран показывает 11
2. Запрос уходит на сервер
3. Сервер отвечает: сохранено
4. Настоящее состояние становится 11
5. Временное значение исчезает, на экране то же число
> Человек увидел отклик на первом шаге и ничего не ждал.
```

```quiz react-q-191
Сервер ответил ошибкой. Что увидит человек?
- [x] Число само вернётся к прежнему
- [ ] Останется 11 до перезагрузки
- [ ] Страница упадёт
> Временное значение живёт, пока идёт действие. Но объяснить, почему сердечко погасло, всё равно должна страница.
```

## Список с новой строкой

```react run
import {useOptimistic, useState} from 'react';

interface Note { text: string; sending?: boolean }

export default function App() {
    const [notes, setNotes] = useState<Note[]>([{text: 'Полить мяту'}]);
    const [shown, addNow] = useOptimistic(notes, (old, text: string) => [...old, {text, sending: true}]);

    async function add(data: FormData) {
        const text = String(data.get('text'));
        addNow(text);
        await new Promise(done => setTimeout(done, 1200));
        setNotes(old => [...old, {text}]);
    }

    return (
        <form action={add}>
            <ul>{shown.map(note => <li key={note.text} style={{opacity: note.sending ? 0.5 : 1}}>{note.text}</li>)}</ul>
            <input name="text" defaultValue="Проверить томаты" /> <button>Добавить</button>
        </form>
    );
}
```

Вторым аргументом передали функцию: как из старого списка и нового текста получить временный. Бледная строка честно говорит: «ещё отправляю».

```compare react
const [shown, showNow] = useOptimistic(likes);
=== angular
likes.set(old + 1); try { await save(); } catch { likes.set(old); }
> Готового средства нет: старое значение запоминают и возвращают сами.
=== vue
likes.value++; try { await save(); } catch { likes.value--; }
> Во Vue то же самое. `useOptimistic` берёт откат на себя, поэтому забыть его нельзя.
```

```work
Не всё стоит обещать заранее
Лайк, галочка, порядок в списке: промах заметят не сразу и не обидятся. Оплата, бронь последнего места, удаление навсегда: здесь честнее подождать ответ и показать ожидание. Правило простое: обещай заранее то, что почти всегда удаётся и легко вернуть.
```

## Что запомнить

- `useOptimistic` показывает временное значение на время действия.
- При ошибке экран сам возвращается к настоящему.
- Для денег и необратимых дел жди ответа.
