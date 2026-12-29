# Объекты и массивы в состоянии

Изменил поле объекта, вызвал `set`, а экран стоит на месте. React не сломан. Он посмотрел на объект и сказал: «Это же тот самый».

## Архив Горизонта

Рен правит чертёж прямо на оригинале, а потом не может вспомнить, как было. «Нет, — решает он. — Сначала копия, потом правки».

## Тот же объект это не новость

```react run
import {useState} from 'react';

export default function App() {
    const [robot, setRobot] = useState({name: 'Дельта', power: 50});
    return (
        <main>
            <p>{robot.name}: {robot.power}%</p>
            <button onClick={() => { robot.power += 10; setRobot(robot); }}>Испортить оригинал</button>
            <button onClick={() => setRobot({...robot, power: robot.power + 10})}>Сделать копию</button>
        </main>
    );
}
```

Нажми первую кнопку три раза, потом вторую. Число прыгнет сразу на сорок: изменения копились молча.

React сравнивает старое и новое значение по ссылке. Ссылка та же — рисовать нечего. Поэтому состояние считают **неизменяемым**: вместо правки создают новый объект.

`{...robot, power: 60}` значит «всё как было, а `power` другой».

## Массив: четыре обычных действия

```react run
import {useState} from 'react';

interface Task { id: number; text: string; done: boolean }

export default function App() {
    const [tasks, setTasks] = useState<Task[]>([
        {id: 1, text: 'Смазать шлюз', done: false},
        {id: 2, text: 'Сварить какао', done: true},
    ]);
    const add = () => setTasks([...tasks, {id: Date.now(), text: 'Проверить лифт', done: false}]);
    const remove = (id: number) => setTasks(tasks.filter(task => task.id !== id));
    const toggle = (id: number) =>
        setTasks(tasks.map(task => (task.id === id ? {...task, done: !task.done} : task)));
    return (
        <main>
            {tasks.map(task => (
                <p key={task.id}>
                    <button onClick={() => toggle(task.id)}>{task.done ? '✅' : '⬜'}</button>
                    {task.text}
                    <button onClick={() => remove(task.id)}>✕</button>
                </p>
            ))}
            <button onClick={add}>Добавить</button>
        </main>
    );
}
```

```pairs
Чем заменить изменение массива?
push(item) = [...list, item]
splice(index, 1) = list.filter(item => item.id !== id)
list[index].done = true = list.map(item => item.id === id ? {...item, done: true} : item)
sort() = list.toSorted()
> Справа каждый раз получается новый массив, старый цел.
```

```quiz react-q-081
Что вернёт `tasks.push(task)` внутри `setTasks(tasks.push(task))`?
- [x] Новую длину массива, и вместо списка в состоянии окажется число
- [ ] Новый массив
- [ ] Ничего, React сам разберётся
> После этого `tasks.map` упадёт: у числа нет `map`. Нужен `[...tasks, task]`.
```

## Вложенные объекты

```bug
Город поменялся и у старого профиля тоже. Какая строка виновата?
---
const next = {...profile};
next.address.city = 'Порт'; <-
setProfile(next);
> Копия `...` неглубокая: `address` остался общим. Нужно скопировать и его: `{...profile, address: {...profile.address, city: 'Порт'}}`.
```

```compare react
setRobot({...robot, power: 60});
=== angular
robot.update(r => ({...r, power: 60}));
> Правило то же: сигнал сравнивает ссылки, поэтому и там создают новый объект.
=== vue
robot.power = 60;
> Vue следит за каждым полем и замечает правку на месте. React смотрит только на ссылку, поэтому без копии не обойтись.
```

```work
Копию проще прочитать, чем отладить правку
Неизменяемые данные дают больше, чем обновлённый экран: легко сделать «Отменить», легко сравнить «было» и «стало». Глубокие объекты копировать руками утомительно, поэтому в проектах берут библиотеку Immer: пишешь будто правку, получаешь копию. А ещё лучше хранить данные плоско.
```

## Что запомнить

- React сравнивает ссылки, поэтому нужна копия, а не правка.
- Объект: `{...old, field: value}`. Массив: `[...list, x]`, `filter`, `map`.
- `...` копирует один уровень.
