# Перебор полей и шаблоны строк

`Partial` и `Readonly` не волшебные слова. Это по одной строке на TypeScript, и такие строки можно писать самому.

## Архив Горизонта

Аравинд сделал трафарет грядки: где растение, там лунка. Меняется план сада, и трафарет меняется вместе с ним.

## Цикл по полям

```typescript run
interface Bed {
    plant: string;
    water: number;
    warm: boolean;
}

type Checks = {[Key in keyof Bed]: boolean};
type Nullable<T> = {[Key in keyof T]: T[Key] | null};

const checked: Checks = {plant: true, water: false, warm: true};
const draft: Nullable<Bed> = {plant: 'мята', water: null, warm: null};
console.log(Object.values(checked).filter(Boolean).length, draft.plant);
```

```text output
2 мята
```

`{[Key in keyof T]: …}` читается как цикл: «для каждого поля `T` сделай поле с таким же именем и вот таким типом». Это **отображённый тип** (mapped type).

Так устроены и готовые помощники:

```ts
type Partial<T> = {[Key in keyof T]?: T[Key]};
type Readonly<T> = {readonly [Key in keyof T]: T[Key]};
type Record<Key extends PropertyKey, Value> = {[K in Key]: Value};
```

Знак можно и снять: `-?` делает поля обязательными, `-readonly` открывает запись.

```quiz ts-q-111
Что получится из `{[Key in 'x' | 'y']: number}`?
- [x] `{x: number; y: number}`
- [ ] `{x: number} | {y: number}`
- [ ] `number[]`
> Перебирать можно любое объединение строк, не только `keyof`.
```

## Имена из частей

Тип строки умеет собираться по шаблону, как обычная строка.

```typescript run
type Side = 'левый' | 'правый';
type Dock = `${Side}-${1 | 2}`; // четыре варианта

const dock: Dock = 'левый-2';

type Handlers<T> = {
    [Key in keyof T & string as `on${Capitalize<Key>}`]: (value: T[Key]) => void;
};

const handlers: Handlers<{water: number; name: string}> = {
    onWater: value => console.log(value.toFixed(1)),
    onName: value => console.log(value.toUpperCase()),
};

handlers.onWater(2);
handlers.onName(dock);
```

```text output
2.0
ЛЕВЫЙ-2
```

- `` `on${Capitalize<Key>}` `` собирает новое имя, `Capitalize` поднимает первую букву.
- **`as`** внутри скобок переименовывает поле.
- `keyof T & string` оставляет только строковые имена.

```fill ts-q-112
Вариант с `never` выбрасывает поле.
---
type OnlyNumbers<T> = {
    [Key in keyof T as T[Key] extends number ? Key : [[never|null|undefined]]]: T[Key];
};
> Имя `never` значит «такого имени не бывает», и поле исчезает.
```

```order
Как прочитать `Handlers<{water: number}>`?
1. keyof T даёт 'water'
2. Capitalize поднимает букву: 'Water'
3. Шаблон добавляет приставку: 'onWater'
4. T[Key] подставляет number в параметр
5. Получается {onWater: (value: number) => void}
> Сложный тип всегда читают изнутри, по одному шагу.
```

```compare typescript
type Checks = {[Key in keyof Bed]: boolean};
=== csharp java go kotlin swift python php c
class BedChecks { public bool Plant, Water, Warm; }
> Перебрать поля типа язык не умеет. Второй класс пишут руками или создаёт генератор кода.
=== cpp
template <typename T> struct checks; // рефлексия по полям в C++26
> Перебор полей появляется вместе с рефлексией C++26.
=== rust
#[derive(Builder)] struct Bed { plant: String }
> Похожую работу делают макросы `derive`.
=== javascript
Object.fromEntries(Object.keys(bed).map(key => [key, false]))
> Со значениями так можно давно. TypeScript даёт то же самое для типов.
```

```work
Типы тоже нужно читать
Тип на двадцать строк с тремя вложенными условиями понимает один человек и только сегодня. Держи правило: в приложении типы простые, сложные живут в библиотеке и покрыты проверками. Если тип потребовал получаса, возможно, проще изменить сами данные.
```

## Что запомнить

- `{[Key in keyof T]: …}` проходит по полям.
- `?`, `readonly` добавляют, `-?`, `-readonly` снимают.
- Шаблон строки собирает имена, `as` переименовывает поля.
