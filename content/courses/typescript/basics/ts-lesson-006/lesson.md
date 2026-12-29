# Обобщения: тип как параметр

Функция «верни первый элемент» одинакова для чисел, строк и кораблей. Писать её трижды незачем, а `any` забудет, что вернулось.

## Архив Горизонта

На складе три одинаковых ящика: для ламп, для карт, для чая. Мира предлагает один ящик и бирку, которую заполняют при погрузке.

## Место для типа

```typescript run
function first<T>(items: T[]): T | undefined {
    return items[0];
}

const lamp = first(['лампа', 'карта']); // string | undefined
const floor = first([7, 8]); // number | undefined
console.log(lamp?.toUpperCase(), floor?.toFixed(1));
```

```text output
ЛАМПА 7.0
```

**`<T>`** это параметр, только вместо значения в нём тип. При вызове компилятор сам подставил `string`, потом `number`. Имя может быть любым, `T` просто привычка.

Сравни с `any`: он тоже примет всё, но `lamp` стал бы неизвестно чем, и опечатку никто не заметит.

```quiz ts-q-061
Чем `first<T>(items: T[]): T` лучше, чем `first(items: any[]): any`?
- [x] Связью: какой тип вошёл, такой и вышел
- [ ] Работает быстрее
- [ ] Принимает больше разных данных
> Обобщение не про «любой тип», а про «тот же самый тип».
```

## Свои обобщённые типы

```typescript run
interface Page<Item> {
    items: Item[];
    next: number | null;
}

type Reply<Data> = {ok: true; data: Data} | {ok: false; reason: string};

function loadShips(page: number): Reply<Page<string>> {
    if (page > 1) return {ok: false, reason: 'дальше только туман'};
    return {ok: true, data: {items: ['Чайка', 'Кит'], next: null}};
}

const reply = loadShips(1);
console.log(reply.ok ? reply.data.items.length : reply.reason);
```

```text output
2
```

Такие типы ты уже встречал: `Array<string>`, `Map<string, number>`, `Promise<Ship>`. Они тоже обобщённые.

## Несколько параметров

```typescript run
function groupBy<Item, Key>(items: Item[], getKey: (item: Item) => Key): Map<Key, Item[]> {
    const groups = new Map<Key, Item[]>();
    for (const item of items) {
        const key = getKey(item);
        groups.set(key, [...(groups.get(key) ?? []), item]);
    }
    return groups;
}

const byLength = groupBy(['док', 'порт', 'мост', 'кит'], word => word.length);
console.log(byLength);
```

```text output
Map(2) { 3 => [ 'док', 'кит' ], 4 => [ 'порт', 'мост' ] }
```

`new Map<Key, Item[]>()` пустая, догадаться не по чему, поэтому тип указали руками.

```fill ts-q-062
Пустой набор, куда лягут только числа.
---
const seen = new Set[[<number>|(number)|: number]]();
> Угловые скобки передают тип, круглые передают значения.
```

```bug
В какой строке обобщение ничего не даёт?
---
function show<T>(value: T): void { console.log(value); } <-
function last<T>(items: T[]): T | undefined { return items.at(-1); }
function pair<A, B>(a: A, b: B): [A, B] { return [a, b]; }
> `T` встречается один раз и ничего ни с чем не связывает. Хватит `value: unknown`.
```

```compare typescript
function first<T>(items: T[]): T | undefined { return items[0]; }
=== csharp
static T? First<T>(IReadOnlyList<T> items) => items.Count > 0 ? items[0] : default;
> Синтаксис почти тот же, но `T` существует и при работе: можно спросить `typeof(T)`.
=== java
static <T> T first(List<T> items) { return items.isEmpty() ? null : items.get(0); }
> Тип стирается при сборке, как в TypeScript. Числа внутри становятся объектами.
=== python
def first[T](items: list[T]) -> T | None: return items[0] if items else None
> Запись со скобками появилась в Python 3.12.
=== javascript
function first(items) { return items[0]; }
> Работает с любым списком, но что вернулось, никто не знает.
=== cpp
template <typename T> std::optional<T> first(const std::vector<T>& items);
> Компилятор создаёт отдельную копию кода для каждого типа.
=== c
void *first(void *items);
> `void *` теряет тип, как `any`.
=== go
func First[T any](items []T) (T, bool)
> Квадратные скобки и обязательное ограничение, хотя бы `any`.
=== kotlin
fun <T> first(items: List<T>): T? = items.firstOrNull()
> Параметр типа стоит перед именем.
=== swift rust
func first<T>(_ items: [T]) -> T? { items.first }
> Почти без отличий. Отсутствие значения встроено в тип `T?`.
=== php
/** @template T */
> Обобщений в языке нет, их пишут в комментариях для анализатора.
```

```work
Обобщают со второго раза
Сначала пишут обычную функцию для одного случая. Нужен второй такой же — тогда выносят `T`. Обобщение «на будущее» с четырьмя параметрами типов читать никто не захочет, включая автора через месяц. Имена тоже помогают: `Item`, `Key`, `Reply` понятнее, чем `T`, `K`, `R`.
```

## Что запомнить

- `<T>` связывает вход и выход одним типом.
- Обычно тип подставляет компилятор, для пустых коллекций укажи его сам.
- Если `T` встречается один раз, он не нужен.
