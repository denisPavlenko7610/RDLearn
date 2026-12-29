# Проект: хранилище с событиями

Соберём всё вместе: журнал порта, который хранит корабли, сообщает о событиях и не принимает мусор.

## Архив Горизонта

Вера вешает на дверь правила раньше, чем открывает библиотеку. «Сначала договоримся, потом войдём. Наоборот уже пробовали».

## Сначала типы

Перед кодом ответь на три вопроса.

1. **Какие данные бывают?** Корабль, и статус у него один из трёх.
2. **Что может случиться?** Прибытие, отплытие, ошибка: у каждого события свои данные.
3. **Что может не выйти?** Отказ возвращаем, а не бросаем.

```typescript run
type Status = 'в пути' | 'у причала' | 'в ремонте';

interface Ship {
    readonly id: number;
    name: string;
    status: Status;
}

interface PortEvents {
    arrived: {ship: Ship; berth: number};
    left: {ship: Ship};
}

type Result<Value> = {ok: true; value: Value} | {ok: false; problem: string};

class Emitter<Events> {
    #listeners: {[Name in keyof Events]?: ((data: Events[Name]) => void)[]} = {};

    on<Name extends keyof Events>(name: Name, listener: (data: Events[Name]) => void) {
        (this.#listeners[name] ??= []).push(listener);
    }

    protected emit<Name extends keyof Events>(name: Name, data: Events[Name]) {
        this.#listeners[name]?.forEach(listener => listener(data));
    }
}

class Port extends Emitter<PortEvents> {
    #ships = new Map<number, Ship>();
    #nextId = 1;

    register({name}: Pick<Ship, 'name'>): Ship {
        const ship: Ship = {id: this.#nextId++, name, status: 'в пути'};
        this.#ships.set(ship.id, ship);
        return ship;
    }

    dock(id: Ship['id'], berth: number): Result<Ship> {
        const ship = this.#ships.get(id);
        if (!ship) return {ok: false, problem: `нет корабля ${id}`};
        if (ship.status !== 'в пути') return {ok: false, problem: `${ship.name}: уже ${ship.status}`};
        ship.status = 'у причала';
        this.emit('arrived', {ship, berth});
        return {ok: true, value: ship};
    }
}

const port = new Port();
port.on('arrived', ({ship, berth}) => console.log(`${ship.name} → причал ${berth}`));

const gull = port.register({name: 'Чайка'});
for (const id of [gull.id, gull.id, 99]) {
    const result = port.dock(id, 3);
    console.log(result.ok ? 'принят' : result.problem);
}
```

```text output
Чайка → причал 3
принят
Чайка: уже у причала
нет корабля 99
```

Попробуй сломать: подпишись на `'arived'`, прочитай `berth` в событии `left`, передай `dock('первый', 3)`. Каждый раз компилятор скажет раньше, чем это увидит порт.

```pairs
Какой приём где работает?
Status = Объединение вместо трёх флагов
Pick<Ship, 'name'> = Бланк создания без лишнего
Events[Name] = Данные связаны с именем события
Result<Ship> = Отказ виден в подписи
> Ни одного `any` и ни одного `as`: типы согласованы, поэтому уговаривать никого не пришлось.
```

```quiz ts-q-161
Нужно новое событие `repaired` с полем `days`. С чего начать?
- [x] Добавить его в `PortEvents`, дальше поведёт компилятор
- [ ] Написать `emit('repaired', …)`, типы потом
- [ ] Сделать `Emitter` на `any`
> Описание меняют первым. Всё, что ему не соответствует, подсветится само.
```

```compare typescript
on<Name extends keyof Events>(name: Name, listener: (data: Events[Name]) => void)
=== csharp
public event Action<Ship, int>? Arrived;
> События встроены в язык, и у каждого своё поле. Связывать имя с типом не нужно.
=== java kotlin
port.onArrived((ship, berth) -> log(ship));
> Обычно заводят отдельный метод или интерфейс на каждое событие.
=== python javascript php
port.on('arrived', lambda ship, berth: print(ship))
> Имя это просто строка, и опечатка в нём молча ничего не услышит.
=== go
arrived := make(chan Arrival)
> Чаще берут канал на каждый вид события.
=== cpp c swift rust
port.on_arrived(callback);
> Отдельный список обработчиков на каждое событие.
```

```work
Хорошие типы видно по тому, как меняют код
Через полгода попросят четвёртый статус. В хорошо описанной программе ты дописываешь слово в `Status`, и редактор показывает шесть мест, где нужно решить, что с ним делать. В плохо описанной ты ищешь по всему проекту строку «в ремонте» и надеешься, что нашёл все.
```

## Что запомнить

- Сначала опиши данные, события и отказы, потом пиши код.
- Невозможное не должно описываться вовсе.
- Если приходится писать `as`, проверь, честен ли тип.
