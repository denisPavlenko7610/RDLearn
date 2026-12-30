# Map и Set

«Сколько разных гостей пришло?» «Видели ли мы этот номер?» На такие вопросы список отвечает долго, потому что просматривает всё подряд. Для них есть отдельные наборы.

## Архив Горизонта

Кто-то выходил в эфир трижды, кто-то однажды. Кай листает записи: «Мне нужно, кто звонил, а не сколько раз. Повторы только мешают».

## Set: каждый по одному разу

```javascript run
const calls = ["Сокол", "Чайка", "Сокол", "Сокол"];
const unique = new Set(calls);

console.log(unique.size);
console.log(unique.has("Чайка"));
unique.add("Чайка");
unique.add("Стриж");
console.log([...unique]);
```

```text output
2
true
[ 'Сокол', 'Чайка', 'Стриж' ]
```

Повторное добавление ничего не меняет. Поэтому `[...new Set(list)]` это самый короткий способ убрать повторы.

## Map: пары с любым ключом

```javascript run
const seats = new Map();
seats.set(7, "Мира");
seats.set("7", "Рен");

console.log(seats.size);
console.log(seats.get(7), seats.get("7"));

for (const [seat, name] of seats) {
    console.log(typeof seat, name);
}
```

```text output
2
Мира Рен
number Мира
string Рен
```

В объекте оба ключа стали бы текстом `"7"`, и второй стёр бы первый. `Map` хранит ключи как есть, знает свой размер и обходится сразу.

```predict js-q-271
Что появится?
---
const visits = new Map();
for (const name of ["а", "б", "а"]) {
    visits.set(name, (visits.get(name) ?? 0) + 1);
}
console.log(visits.size, visits.get("а"));
= 2 2
> Ключей два, у «а» две отметки. `get` для нового ключа даёт `undefined`, и `??` превращает его в ноль.
```

```pairs
Что взять?
Поля одного заказа = объект
Уже показанные новости = Set
Сколько раз зашёл каждый гость = Map
Товары по порядку = массив
> Имена полей известны заранее — объект. Ключи приходят из данных — `Map`.
```

```bug
Проверка всегда отвечает «нет». Почему?
---
const seen = new Set();
seen.add({ id: 1 });
console.log(seen.has({ id: 1 })); <-
> Это другой объект, хоть и выглядит так же. Хранят номер: `seen.add(1)`.
```

```quiz js-q-272
Есть список из ста тысяч номеров и тысяча проверок «есть ли такой». Что быстрее?
- [x] Один раз сделать `Set` и спрашивать `has`
- [ ] Каждый раз `includes` по списку
- [ ] Разницы нет
> `includes` каждый раз идёт по списку, `has` находит почти сразу.
```

```compare javascript
const unique = new Set(calls);
const seats = new Map([[7, "Мира"]]);
=== typescript
const unique = new Set<string>(calls);
const seats = new Map<number, string>([[7, "Мира"]]);
> Запись та же, только типы ключей не указаны, и смешать можно любые.
=== python
unique = set(calls)
seats = {7: "Мира"}
> `in` это `has`. Обычный объект на словарь похож не до конца: его ключи становятся текстом, а у `Map` нет.
=== java
var unique = new HashSet<>(calls);
var seats = new HashMap<>(Map.of(7, "Мира"));
> Порядок добавления сохраняется, как в `LinkedHashMap`. Объекты сравниваются по ссылке, своего `equals` нет.
=== csharp
var unique = new HashSet<string>(calls);
var seats = new Dictionary<int, string> { [7] = "Мира" };
> Нет ключа — придёт `undefined`, а не исключение. Объекты сравниваются по ссылке.
=== cpp
std::unordered_set<std::string> unique(calls.begin(), calls.end());
> Порядок добавления сохраняется, а чтение отсутствующего ключа его не создаёт.
=== c
bool seen[256] = {false};
seen[code] = true;
> Готовые наборы есть в языке, писать таблицу самому не нужно.
=== php
$unique = array_unique($calls);
$seats = [7 => "Мира"];
> Для повторов есть отдельный тип `Set`, а ключи `7` и `"7"` в `Map` разные.
=== go
seen := map[string]struct{}{}
seats := map[int]string{7: "Мира"}
> Множество есть готовое, а обход идёт в порядке добавления, а не случайно.
=== kotlin
val unique = calls.toSet()
val seats = mutableMapOf(7 to "Мира")
> Вместо скобок методы `get` и `set`, а отсутствующий ключ даёт `undefined`.
=== swift
let unique = Set(calls)
var seats = [7: "Мира"]
> Вместо скобок методы `get` и `set`, порядок добавления сохраняется.
=== rust
let unique: HashSet<_> = calls.iter().collect();
> Порядок добавления сохраняется, а `get` вернёт значение или `undefined`, без `Option`.
```

```work
Память, которая не должна расти вечно
`Map` часто берут для запоминания готовых ответов: посчитал однажды, во второй раз достал. Но никто не удаляет старое, и через неделю работы сервер съедает всю память. Поэтому такому запасу ставят предел по размеру или по времени.
--- javascript
if (cache.size >= 500) cache.delete(cache.keys().next().value);
cache.set(key, result);
```

## Что запомнить

- `Set` хранит каждое значение один раз и быстро отвечает `has`.
- `Map` берут, когда ключи приходят из данных или это не текст.
- Объекты в них сравниваются по ссылке, поэтому хранят номер.
