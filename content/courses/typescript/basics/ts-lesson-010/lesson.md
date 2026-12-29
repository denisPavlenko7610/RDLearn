# Типы из значений

Список режимов нужен дважды: чтобы показать кнопки и чтобы проверить тип. Если писать его два раза, однажды он разойдётся.

## Архив Горизонта

У Марка список допущенных на двери и такой же в тетради. Уволили ночного сторожа, вычеркнули из тетради. Дверь до сих пор его ждёт.

## typeof и as const

```typescript run
const modes = ['день', 'ночь', 'шторм'] as const;
type Mode = (typeof modes)[number]; // 'день' | 'ночь' | 'шторм'

function set(mode: Mode) {
    console.log(`режим: ${mode}, всего ${modes.length}`);
}

for (const mode of modes) set(mode);
```

```text output
режим: день, всего 3
режим: ночь, всего 3
режим: шторм, всего 3
```

Читается справа налево:

1. **`as const`** говорит: список не изменится, запомни каждую строку точно.
2. **`typeof modes`** берёт тип у значения.
3. **`[number]`** берёт тип любого его элемента.

Без `as const` получился бы просто `string`.

```fill ts-q-101
Тип ключей объекта с настройками.
---
const colors = {ok: 'green', alarm: 'red'};
type Status = [[keyof typeof colors|typeof keyof colors|keyof colors]];
> `keyof` работает с типом, а `colors` это значение. Сначала `typeof`, потом `keyof`.
```

## satisfies: проверь, но не забудь

Подпись `const theme: Record<string, string>` проверит значения, но забудет, какие именно ключи были. **`satisfies`** проверяет и помнит всё.

```typescript run
type Color = `#${string}` | [number, number, number];

const theme = {
    sky: '#0b1030',
    lamp: [255, 214, 120],
} satisfies Record<string, Color>;

console.log(theme.sky.toUpperCase(), theme.lamp[0]);
```

```text output
#0B1030 255
```

`theme.sky` остался строкой, `theme.lamp` остался тройкой, и `theme.see` компилятор не пропустит.

```typescript run broken
const doors = {
    main: 'открыта',
    roof: 'открытв',
} satisfies Record<string, 'открыта' | 'закрыта'>;
```

```pairs
Что это даёт?
Подпись a: Color = Проверит и запомнит только Color
… satisfies Color = Проверит и запомнит точный тип
… as Color = Не проверит, а поверит тебе
… as const = Запомнит всё буквально и закроет запись
> `as Color` это приказ молчать. Он нужен редко и каждый раз с объяснением.
```

## А enum?

```typescript run
enum Level { Low = 1, High = 3 }

const levels = {low: 1, high: 3} as const;
type LevelValue = (typeof levels)[keyof typeof levels]; // 1 | 3

const now: LevelValue = levels.high;
console.log(Level.High, Level[3], now);
```

```text output
3 High 3
```

**`enum`** создаёт настоящий объект в JavaScript, поэтому простым удалением типов от него не избавиться. В новом коде чаще берут строковое объединение или объект с `as const`.

```quiz ts-q-102
Почему `node app.ts` откажется запускать файл с `enum`?
- [x] Node только вырезает типы, а `enum` нужно превратить в код
- [ ] Node не знает слова `enum`
- [ ] `enum` удалили из TypeScript
> По этой же причине есть настройка `erasableSyntaxOnly`: она разрешает только то, что можно просто стереть.
```

```compare typescript
const modes = ['день', 'ночь'] as const; type Mode = (typeof modes)[number];
=== csharp java cpp c swift kotlin rust php
enum Mode { Day, Night }
> Там перечисление и есть главный способ, а список значений достают из него: `Enum.GetValues`, `values()`, `cases()`.
=== python
class Mode(StrEnum): DAY = 'день'; NIGHT = 'ночь'
> Есть и `Literal['день', 'ночь']`, но взять тип из готового списка нельзя.
=== javascript
const modes = Object.freeze(['день', 'ночь']);
> `freeze` закрывает запись во время работы, `as const` делает это только в типах.
=== go
const ( Day Mode = iota; Night )
> Набор констант своего типа. Полный список держат отдельно.
```

```work
Значения главные, типы за ними
Маршруты, права, тексты ошибок, события аналитики: всё это объект с `as const satisfies …`. Из него берут и тип, и список для экрана. Добавили строку в одном месте, и её узнали и меню, и проверки, и подсказки в редакторе.
```

## Что запомнить

- `as const` запоминает значения точно, `typeof` берёт их тип.
- `satisfies` проверяет, не теряя подробностей.
- `as Тип` отключает проверку, избегай его.
