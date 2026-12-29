# Готовые инструменты: Partial, Pick, Omit, Record

Есть тип корабля. Для правки нужны те же поля, но необязательные. Для списка хватит двух. Описывать всё заново? Через месяц копии разойдутся.

## Архив Горизонта

У Зои четыре бланка на один и тот же корабль. В трёх он «Чайка», в четвёртом уже «Чайник». Зоя уверена, что виноват четвёртый.

## Четыре помощника

```typescript run
interface Ship {
    id: number;
    name: string;
    crew: number;
    note: string;
}

type ShipPatch = Partial<Ship>; // все поля необязательны
type ShipRow = Pick<Ship, 'id' | 'name'>; // только эти два
type NewShip = Omit<Ship, 'id'>; // всё, кроме id
type Fleet = Record<string, Ship>; // словарь кораблей

function create(data: NewShip): Ship {
    return {id: 7, ...data};
}

function change(ship: Ship, patch: ShipPatch): Ship {
    return {...ship, ...patch};
}

const gull = change(create({name: 'Чайка', crew: 4, note: ''}), {crew: 5});
const row: ShipRow = gull;
const fleet: Fleet = {чайка: gull};
console.log(gull.crew, row.name, Object.keys(fleet));
```

```text output
5 Чайка [ 'чайка' ]
```

Добавишь поле в `Ship`, и оно появится во всех четырёх.

```pairs
Какой помощник подойдёт?
Форма правки, где меняют что угодно = Partial<User>
Строка таблицы из трёх полей = Pick<User, 'id' | 'name' | 'email'>
Данные для создания, номер выдаст сервер = Omit<User, 'id'>
Настройки, которые нельзя менять = Readonly<Settings>
> Есть и обратный к `Partial`: `Required` делает все поля обязательными.
```

## Помощники для объединений и функций

```typescript run
type Event = 'причалил' | 'отчалил' | 'шторм' | null;

type Real = NonNullable<Event>; // без null
type Calm = Exclude<Real, 'шторм'>; // без шторма
type Loud = Extract<Real, 'шторм' | 'пожар'>; // только общее

function load() {
    return {ships: ['Чайка'], updated: 1430};
}
type Loaded = ReturnType<typeof load>;

const calm: Calm[] = ['причалил', 'отчалил'];
const loud: Loud = 'шторм';
const data: Loaded = {ships: [], updated: 0};
console.log(calm.length, loud, data.updated);
```

```text output
2 шторм 0
```

`ReturnType` достаёт тип результата, `Parameters` список параметров, `Awaited` то, что внутри промиса.

```quiz ts-q-091
В `Omit<Ship, 'nmae'>` опечатка. Что скажет компилятор?
- [x] Ничего: `Omit` принимает любые имена
- [ ] Ошибку: такого поля нет
- [ ] Тип станет пустым
> Это известная слабость `Omit`. `Pick` в такой же ситуации ошибку покажет.
```

```bug
После правки у корабля пропало имя. Где ошибка? Компилятор молчит.
---
function change(ship: Ship, patch: Partial<Ship>): Ship {
    return {...ship, ...patch};
}
change(gull, {name: undefined}); <-
> `Partial` разрешает и отсутствие поля, и `undefined` в нём. Настройка `exactOptionalPropertyTypes` запрещает второе.
```

```compare typescript
type NewShip = Omit<Ship, 'id'>;
=== csharp java kotlin swift
record NewShip(string Name, int Crew, string Note);
> Там новый тип пишут отдельно, а поля копируют вручную или кодогенератором.
=== python
class NewShip(TypedDict): name: str; crew: int
> `TypedDict` умеет необязательные поля, но вычитать поля из типа нельзя.
=== javascript
const {id, ...newShip} = ship;
> Значение без поля получить легко, а вот описать его нечем.
=== rust cpp c go php
struct NewShip { name: String, crew: u32 }
> Новую структуру описывают заново. Менять готовый тип умеют только макросы и генераторы.
```

```work
Один источник правды
Главный тип держат один: из описания API, из схемы базы, из проверки Zod. Всё остальное выводят из него через `Pick`, `Omit` и `ReturnType`. Правило для ревью: если в двух интерфейсах совпали пять полей, один из них лишний.
```

## Что запомнить

- `Partial`, `Pick`, `Omit`, `Readonly`, `Record` строят тип из готового.
- `Exclude` и `Extract` работают с объединениями, `ReturnType` с функциями.
- Не копируй описание, выводи его.
