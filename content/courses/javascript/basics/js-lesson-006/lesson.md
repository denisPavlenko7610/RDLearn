# Типы значений: typeof, undefined и null

Возраст пришёл из формы текстом, скидка не пришла совсем, а адрес пользователь нарочно оставил пустым. Программе нужно различать эти три случая.

## Архив Горизонта

Иона разбирает карточки. «Эта пустая, её так и заполнили. А эту вообще не принесли. На полке смотрится одинаково, а причины разные».

## Спросить у значения

```javascript run
console.log(typeof "Перрон");
console.log(typeof 12);
console.log(typeof true);
console.log(typeof undefined);
console.log(typeof null);
```

```text output
string
number
boolean
undefined
object
```

Последняя строка удивляет всех: `null` вовсе не объект. Это ошибка первых версий языка. Исправить её нельзя, сломаются старые сайты, поэтому `null` проверяют сравнением: `value === null`.

| Тип | Примеры | Зачем |
|---|---|---|
| `string` | `"Кай"` | текст |
| `number` | `7`, `2.5` | любые обычные числа |
| `boolean` | `true`, `false` | да или нет |
| `undefined` | `undefined` | значение не задали |
| `null` | `null` | нарочно пусто |
| `object` | списки, записи | всё составное |

```predict js-q-419
Что выведет программа?
---
console.log(typeof 5, typeof "5", typeof (5 > 3));
console.log(typeof [1, 2], typeof {name: "Кай"});
console.log(typeof console.log);
= number string boolean
= object object
= function
> И список, и запись — `object`. А команда — это `function`, функция.
```

```pairs
Соедини вопрос с проверкой.
это текст? = typeof x === "string"
это список? = Array.isArray(x)
это нарочно пусто? = x === null
это настоящее число, а не NaN? = Number.isFinite(x)
> У каждого вопроса своя проверка, `typeof` отвечает не на все.
```

```javascript run
console.log(Array.isArray([1, 2]), Array.isArray("12"));
console.log(typeof NaN);
console.log(typeof typeof 5);
```

```text output
true false
number
string
```

`NaN` значит «не число», а тип у него — число. Смешно, но так и есть. А `typeof` всегда отвечает строкой.

```bug
Проверка не срабатывает никогда. Где ошибка?
---
const age = "17";
if (typeof age === number) {  <-
    console.log("число");
}
> Ответ `typeof` — строка: нужно `"number"` в кавычках. Без них это имя, которого нет.
```

## Значение, а не переменная

Тип есть у **значения**. Одно и то же имя сегодня хранит число, а завтра текст, и JavaScript не возразит.

```predict js-q-420
Что выведет программа?
---
let code = 12;
console.log(typeof code);
code = "KX-12";
console.log(typeof code);
= number
= string
> Имя одно, значения разных типов.
```

```quiz js-q-421
Чем это неудобно в большой программе?
- [ ] Ничем
- [x] Никогда не уверен, что лежит под именем
- [ ] Занимает память
> Поэтому придумали TypeScript: он следит за типами заранее. О нём есть отдельный курс.
```

```fill js-q-422
Функция принимает и число, и текст. Как отличить?
---
const value = "12";
console.log(typeof value === [["string"|string|"text"]]);
> Слово из ответа `typeof`, в кавычках.
```

## Не задано и пусто

```javascript run
let track;
console.log(track);

track = null;
console.log(track);
```

```text output
undefined
null
```

`undefined` JavaScript ставит сам: переменную создали, а значение не дали. `null` пишет человек, когда хочет сказать «здесь ничего нет, и это правильно».

```pairs
Что подойдёт?
Поле формы не пришло = undefined
Поезд стоит без номера пути = null
Имя введено, но состоит из нуля букв = пустая строка ""
Дверь открыта или закрыта = boolean
> Пустая строка — это тоже значение: текст, в котором нет ни одной буквы.
```

```predict js-q-061
Что появится?
---
let seat = "12";
console.log(typeof seat);
seat = 12;
console.log(typeof seat);
= string
= number
> Тип есть у значения, а не у переменной. Положили число — изменился и ответ.
```

```quiz js-q-062
Почему `typeof value === "object"` не доказывает, что в `value` есть объект?
- [x] Там может быть null
- [ ] Объекты имеют тип "record"
- [ ] typeof работает только с текстом
> `typeof null` тоже равно `"object"`. Поэтому сначала проверяют `value !== null`.
```

```compare javascript
let seat = "12";
seat = 12;
=== typescript
let seat: string | number = "12";
seat = 12;
> В JavaScript никто не запрещает менять тип значения, даже если это опечатка.
=== python
seat = "12"
seat = 12
> Так же: тип у значения. Но пустых значений два, `null` и `undefined`, а не одно `None`.
=== java csharp kotlin swift
var seat = "12";
// seat = 12;  нельзя
> Тип переменной не закреплён. И пустых значений два: `undefined` ставит язык, `null` ставят сами.
=== cpp
auto seat = 12;
// seat = "12";  нельзя
> Тип не закреплён за переменной, а целые и дробные числа вообще один тип.
=== c
int seat = 12;
// seat = "12";  предупреждение и мусор
> Тип не закреплён за переменной, а число и текст программа не перепутает: тип хранится вместе со значением.
=== rust
let mut seat = 12;
// seat = "12";  нельзя
> Тип не закреплён за переменной. И пустоту не прячут в `Option`: `null` можно встретить где угодно.
=== go
seat := 12
// seat = "12"  нельзя
> Тип не закреплён за переменной. А незаданная переменная получает `undefined`, а не ноль.
=== php
$seat = "12";
$seat = 12;
> Похоже, только «не задано» имеет отдельное имя `undefined`, и это не то же самое, что `null`.
```

```work
null и undefined договариваются не путать
Сервер на вопрос «есть ли отчество» отвечает `null`, а если поле забыли прислать, приходит `undefined`. В отчёте это разные вещи: в первом случае всё хорошо, во втором потеряли данные. Поэтому команда выбирает одно правило: сами пишем только `null`, а `undefined` оставляем языку.
```

## Откуда берётся undefined

```pairs
Соедини случай с тем, почему вышло `undefined`.
let track; = значение не дали
train.colour, а такого поля нет = спросили то, чего нет
функция без return = она ничего не вернула
list[10] в списке из трёх = элемента с таким номером нет
> JavaScript не ругается, а отвечает `undefined`. Ошибка всплывёт позже.
```

```javascript run
const train = {number: 12, colour: undefined};
console.log(train.colour, train.speed);
console.log("colour" in train, "speed" in train);

function silent() {}
console.log(silent());
```

```text output
undefined undefined
true false
undefined
```

Оба поля дают `undefined`, но первое **есть**, а второго нет. Различает их слово `in`.

```javascript run crash
const train = {number: 12};
console.log(train.driver.name);
```

`train.driver` тихо дал `undefined`, а следующая точка уже упала.

```quiz js-q-423
Нужно сказать «машинист пока не назначен». Что записать?
- [ ] `driver: undefined`
- [ ] Не писать поле
- [x] `driver: null`
> `null` — это решение человека, `undefined` — «никто не позаботился».
```

```predict js-q-424
Что выведет программа?
---
console.log(null === undefined, null == undefined);
console.log(JSON.stringify({a: null, b: undefined}));
= false true
= {"a":null}
> Для `==` они равны, для `===` нет. А в JSON `undefined` пропадает целиком: на сервер поле не уедет.
```

## Простые и составные

Числа, строки, `true` и `false` копируются целиком. Списки и записи — нет: копируется только **ссылка** на них.

```predict js-q-425
Что выведет программа?
---
let a = 5;
let b = a;
b = 9;
const first = {name: "Рен"};
const second = first;
second.name = "Кай";
console.log(a, first.name);
= 5 Кай
> Число у каждого своё. А запись одна на двоих, просто под двумя именами. Подробно об этом позже.
```

```pairs
Соедини значение с группой.
12 = простое
"перрон" = тоже простое
[1, 2, 3] = составное, по ссылке
{number: 12} = тоже по ссылке
> Простых типов семь: string, number, boolean, undefined, null, bigint и symbol.
```

## Карточки Ионы

Опишем карточки и различим случаи: заполнено, нарочно пусто и забыли. Слова `for` и `if` ещё впереди, а здесь они читаются почти как текст: «для каждой карточки», «если».

```javascript run
const cards = [
    {title: "Маяки", note: "взял Рен"},
    {title: "Насосы", note: null},
    {title: "Приливы"},
    {title: "Ветра", note: ""},
];

for (const card of cards) {
    let state;
    if (card.note === undefined) {
        state = "поле забыли, спросить";
    } else if (card.note === null) {
        state = "нарочно пусто";
    } else if (card.note === "") {
        state = "заполняли, но ничего не написали";
    } else {
        state = card.note;
    }
    console.log(`${card.title}: ${state}`);
}
```

```text output
Маяки: взял Рен
Насосы: нарочно пусто
Приливы: поле забыли, спросить
Ветра: заполняли, но ничего не написали
```

```quiz js-q-426
Почему нельзя обойтись одной проверкой `if (!card.note)`?
- [x] Она объединит все три пустых случая в один
- [ ] Она медленнее
- [ ] Можно
> Когда причины неважны, так и делают. Здесь важны.
```

```order
Расставь проверки значения от самой строгой к самой общей.
1. Поля нет совсем: undefined
2. Нарочно пусто: null
3. Пустая строка
4. Обычный текст
> Каждая следующая уверена, что предыдущие не подошли.
```

## Что запомнить

- `typeof` отвечает строкой: сравнивай с `"string"` в кавычках. Список проверяет `Array.isArray`.
- `undefined` — не задано или нет такого, `null` — нарочно пусто.
- Спросить поле у `undefined` нельзя: программа упадёт.
- Простые значения копируются, составные — по ссылке.
