# Условные типы и infer

«Если это массив, дай тип элемента, иначе оставь как есть». Так тоже можно, прямо в типах.

## Архив Горизонта

Дельта поставила на пути стрелку: грузовой налево, пассажирский направо. Машинисту думать не нужно, путь выбирает сам поезд.

## Развилка

```typescript run
type Item<T> = T extends readonly (infer Element)[] ? Element : T;

type A = Item<string[]>; // string
type B = Item<number>; // number

function firstOf<T>(value: T): Item<T> {
    return (Array.isArray(value) ? value[0] : value) as Item<T>;
}

console.log(firstOf(['маяк', 'порт']).toUpperCase());
console.log(firstOf(12).toFixed(1));
```

```text output
МАЯК
12.0
```

- `T extends X ? A : B` это обычное «если», только про типы.
- **`infer Element`** значит «догадайся, что стоит на этом месте, и дай ему имя».

Внутри функции компилятор условие посчитать не может, поэтому там стоит `as`. Это одно из немногих честных мест для него.

```pairs
Что достанет infer?
T extends Promise<infer R> ? R : T = То, что лежит в промисе
T extends (...args: never[]) => infer R ? R : never = Результат функции
T extends `${infer Head}:${string}` ? Head : never = Часть строки до двоеточия
T extends {id: infer Id} ? Id : never = Тип поля id
> Первые две строки это упрощённые `Awaited` и `ReturnType`. Готовые помощники сделаны из того же.
```

## Объединение проходит по одному

```typescript run
type Quiet<T> = T extends string ? T : never;
type Names = Quiet<'маяк' | 7 | 'порт' | null>; // 'маяк' | 'порт'

const names: Names[] = ['маяк', 'порт'];
console.log(names);
```

```text output
[ 'маяк', 'порт' ]
```

Условие проверяет каждую часть объединения отдельно и склеивает ответы. А `never` в объединении исчезает. Поэтому `Exclude` и помещается в одну строку: `T extends U ? never : T`.

```quiz ts-q-121
Чему равно `Exclude<'a' | 'b' | 'c', 'b'>`?
- [x] `'a' | 'c'`
- [ ] `never`
- [ ] `'b'`
> Для `'b'` условие дало `never`, и от объединения остались двое.
```

## Адрес рассказывает о себе

Вместе с шаблонами строк получаются вещи, которые кажутся волшебством:

```typescript run
type Params<Path extends string> =
    Path extends `${string}:${infer Name}/${infer Rest}` ? Name | Params<Rest>
    : Path extends `${string}:${infer Name}` ? Name
    : never;

function link<Path extends string>(path: Path, params: Record<Params<Path>, string>): string {
    return path.replace(/:(\w+)/g, (_, name: Params<Path>) => params[name]);
}

console.log(link('/city/:city/ship/:ship', {city: 'gorizont', ship: 'gull'}));
```

```text output
/city/gorizont/ship/gull
```

Забудешь `ship`, и программа не соберётся. Тип вызывает сам себя, пока в адресе остаются двоеточия. Так устроены современные библиотеки маршрутов.

```compare typescript
type Item<T> = T extends (infer E)[] ? E : T;
=== cpp
template <typename T> struct item { using type = T; }; // и отдельная версия для vector<T>
> Выбор делают через специализацию шаблонов или `std::conditional_t`.
=== rust
type Element = <Vec<T> as IntoIterator>::Item;
> Связанный тип хранит сам трейт, доставать его условием не нужно.
=== csharp java kotlin go swift python php c
// условий над типами нет, выбор делают во время работы
> Обычно хватает перегрузок или общего интерфейса.
=== javascript
Array.isArray(value) ? value[0] : value
> Тот же выбор, но про значения.
```

```work
Читать умеют все, писать нужно редко
Условные типы пишут авторы библиотек, чтобы у тебя всё угадывалось само. В приложении они нужны пару раз в год. Но прочитать ошибку из такой библиотеки приходится часто: смотри на последнюю строку сообщения, она ближе всего к настоящей причине.
```

## Что запомнить

- `T extends X ? A : B` выбирает тип.
- `infer` достаёт часть типа и даёт ей имя.
- По объединению условие проходит поштучно, `never` исчезает.
