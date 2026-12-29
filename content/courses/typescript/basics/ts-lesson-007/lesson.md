# Ограничения и keyof

«Любой тип» часто слишком много. Нужен любой, **у которого есть длина**. Или имя поля, **которое точно есть** у этого объекта.

## Архив Горизонта

Иона просит помощника отсортировать карточки «по годику». Поля «годик» нет, но карточки он всё-таки переложил. Искали до весны.

## extends: не меньше, чем это

```typescript run
function longest<T extends {length: number}>(a: T, b: T): T {
    return a.length >= b.length ? a : b;
}

console.log(longest('маяк', 'порт у моря'));
console.log(longest([1, 2, 3], [4]));
```

```text output
порт у моря
[ 1, 2, 3 ]
```

**`T extends {length: number}`** требует длину. Число сюда не передать, а строка и массив подходят, и тип результата остаётся точным.

## keyof: имена полей как тип

```typescript run
interface Book {
    title: string;
    year: number;
}

function read<T, Key extends keyof T>(item: T, key: Key): T[Key] {
    return item[key];
}

const atlas: Book = {title: 'Атлас ветров', year: 1987};
console.log(read(atlas, 'title').toUpperCase(), read(atlas, 'year') + 1);
```

```text output
АТЛАС ВЕТРОВ 1988
```

- **`keyof Book`** это `'title' | 'year'`.
- **`T[Key]`** это тип того поля, которое назвали: для `'title'` строка, для `'year'` число.

Опечатку в имени поля поймает компилятор:

```typescript run broken
interface Book { title: string; year: number }

function sortBy<T>(items: T[], key: keyof T): T[] {
    return items.toSorted((a, b) => (a[key] < b[key] ? -1 : 1));
}

const books: Book[] = [{title: 'Атлас', year: 1987}];
sortBy(books, 'yaer');
```

```pairs
Что это за тип?
keyof Book = 'title' | 'year'
Book['year'] = number
Book[keyof Book] = string | number
keyof {a: 1}[] = Имена методов и свойств массива
> Квадратные скобки после типа работают как чтение поля, только достают тип.
```

```quiz ts-q-071
`function log<T extends object>(value: T)`. Какой вызов не пройдёт?
- [x] `log('маяк')`
- [ ] `log([1, 2])`
- [ ] `log({name: 'Кай'})`
> Строка, число и `true` не объекты. Массив и функция объекты.
```

```fill ts-q-072
Поменять в объекте одно поле, не перепутав тип значения.
---
function change<T, Key extends keyof T>(item: T, key: Key, value: [[T[Key]|Key|keyof T]]): T {
    return {...item, [key]: value};
}
> `T[Key]` связывает значение с именем: для `year` примут только число.
```

```compare typescript
function longest<T extends {length: number}>(a: T, b: T): T { return a.length >= b.length ? a : b; }
=== csharp
static T Longest<T>(T a, T b) where T : ICollection => a.Count >= b.Count ? a : b;
> Ограничение пишут после `where`, и это всегда интерфейс или класс, а не форма.
=== java
static <T extends Collection<?>> T longest(T a, T b)
> То же слово `extends`, но нужен настоящий тип.
=== python
def longest[T: Sized](a: T, b: T) -> T
> Ограничение после двоеточия, `Sized` описывает форму.
=== javascript
const longest = (a, b) => (a.length >= b.length ? a : b);
> Числу здесь никто не помешает, и сравнятся два `undefined`.
=== cpp
template <std::ranges::sized_range T> T longest(T a, T b);
> Ограничения называют концептами.
=== c
/* ограничений нет: тип и длину передают отдельно */
> Обо всём договариваются словами.
=== go
func Longest[T ~string](a, b T) T
> Ограничение это интерфейс или список разрешённых типов.
=== kotlin
fun <T : Collection<*>> longest(a: T, b: T): T
> Двоеточие вместо `extends`.
=== swift rust
func longest<T: Collection>(_ a: T, _ b: T) -> T
> Требуют протокол или трейт. Имени поля как типа, вроде `keyof`, нет.
=== php
/** @template T of Countable */
> Только в комментариях для анализатора.
```

```work
keyof держит таблицы и формы
Колонка таблицы, поле формы, ключ перевода: всё это имена полей какого-то объекта. С `columns: {key: keyof User; title: string}[]` переименование поля в `User` подсветит каждую таблицу, где о нём забыли. А с обычными строками об этом расскажет пустая колонка.
```

## Что запомнить

- `T extends …` требует от типа нужное.
- `keyof T` это имена полей, `T[Key]` тип выбранного поля.
- Имя поля лучше брать из `keyof`, чем писать `string`.
