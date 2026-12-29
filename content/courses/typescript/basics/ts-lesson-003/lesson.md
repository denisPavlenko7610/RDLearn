# Объекты, массивы и кортежи

Почти всё, с чем работает программа, это объекты и списки. TypeScript проверяет их **форму**: какие поля есть и что в них лежит.

## Архив Горизонта

Кай принимает корабли по бланку: имя, груз, экипаж. На одном бланке вместо экипажа нарисован кит. «Красиво. Но сколько там людей?»

## Имя для формы

```typescript run
interface Ship {
    name: string;
    crew: number;
    cargo?: string;
    readonly code: string;
}

const gull: Ship = {name: 'Чайка', crew: 4, code: 'G-7'};
gull.crew += 1;
console.log(gull, gull.cargo ?? 'пустой трюм');
```

```text output
{ name: 'Чайка', crew: 5, code: 'G-7' } пустой трюм
```

**`interface`** даёт форме имя. Знак вопроса: поля может не быть. **`readonly`**: записать можно только при создании.

У `cargo` тип `string | undefined`, поэтому компилятор заставит подумать о пустом трюме: `gull.cargo.length` он не пропустит.

```bug
Компилятор против. Какая строка?
---
const kit: Ship = {name: 'Кит', crew: 12, code: 'K-1'};
kit.crew = 13;
kit.code = 'K-2'; <-
> Поле `code` помечено `readonly`. Но это слово живёт только в типах: при работе программы объект остаётся обычным.
```

## interface и type

Форму можно назвать и через **`type`**. Для объектов они почти равны.

```typescript run
type Point = {x: number; y: number};
interface Harbor extends Point { name: string }
type Route = [from: Harbor, to: Harbor];

const lighthouse: Harbor = {name: 'Маяк', x: 0, y: 3};
const port: Harbor = {name: 'Порт', x: 4, y: 0};
const route: Route = [lighthouse, port];

const [from, to] = route;
console.log(`${from.name} → ${to.name}: ${Math.hypot(to.x - from.x, to.y - from.y)}`);
```

```text output
Маяк → Порт: 5
```

`type` умеет дать имя чему угодно: объединению, функции, кортежу. `interface` описывает объекты, и его можно дополнить позже. Обычное правило: объекты через `interface`, остальное через `type`.

**Кортеж** `[Harbor, Harbor]` это массив известной длины, где у каждого места свой тип.

```pairs
Как это записать?
Список строк = string[]
Пара из имени и числа = [string, number]
Словарь «имя → число» = Record<string, number>
Список, который нельзя менять = readonly string[]
> `Array<string>` и `string[]` это одно и то же.
```

## Важна форма, а не имя

```typescript run
interface Named { name: string }

function greet(someone: Named) {
    console.log(`Привет, ${someone.name}!`);
}

const robot = {name: 'Дельта', charge: 80};
greet(robot);
```

```text output
Привет, Дельта!
```

`robot` нигде не обещал быть `Named`. У него есть `name` нужного типа, и этого достаточно. Такую проверку называют **структурной**.

```quiz ts-q-031
`greet(robot)` работает. А `greet({name: 'Дельта', charge: 80})`?
- [x] Ошибка: лишнее поле в объекте, написанном прямо на месте
- [ ] Работает так же
- [ ] Ошибка, но только во время работы
> Объект написали только для этого вызова, а `charge` никто не прочитает. Скорее всего, это опечатка, и компилятор предупредит.
```

```compare typescript
interface Named { name: string } // подходит любой объект с name
=== csharp java
class Robot : INamed { public string Name { get; } = ""; }
> Там класс обязан назвать интерфейс явно. Совпавших полей мало.
=== python
class Named(Protocol): name: str
> `Protocol` тоже смотрит на форму, но проверяет её отдельная программа.
=== go
type Named interface { Name() string }
> Интерфейс подходит сам, без объявления, как в TypeScript. Но описывает он методы, а не поля.
=== javascript
// договорённость в комментарии: у объекта есть name
> Форму объекта проверяют руками или никак.
=== cpp
template <typename T> concept Named = requires(T t) { t.name; };
> Концепты тоже смотрят на форму, но только у шаблонов.
=== c
struct named { const char *name; };
> Подойдёт только сама эта структура.
=== kotlin swift rust php
interface Named { val name: String }
> Здесь интерфейс, протокол или трейт нужно указать при классе явно.
```

```work
Типы ответов сервера не пишут руками
Если у сервера есть описание OpenAPI, программа `openapi-typescript` создаёт типы сама. Поле переименовали на сервере, и сборка страницы сразу краснеет в нужных местах. Рукописный `interface User` в таком случае просто забывают обновить.
```

## Что запомнить

- `interface` называет форму объекта, `type` называет что угодно.
- `?` делает поле необязательным, `readonly` запрещает запись.
- Подходит любой объект с нужной формой.
