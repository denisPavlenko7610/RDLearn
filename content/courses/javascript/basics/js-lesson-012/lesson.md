# Много вариантов: switch

Команда с пульта может быть «вверх», «вниз», «стоп» или опечаткой. Одно значение сравнивают со списком вариантов, и для этого есть отдельная запись.

## Архив Горизонта

Кай разбирает команды лифта. «Кто-то нажал „вверх“, а лифт поехал вверх, потом вниз, потом остановился. Он просто не понял, где заканчивается одна команда и начинается другая».

## Варианты по полочкам

```javascript run
const command = "вниз";

switch (command) {
    case "вверх":
        console.log("Поднимаемся");
        break;
    case "вниз":
        console.log("Спускаемся");
        break;
    default:
        console.log("Команда не понята");
}
```

```text output
Спускаемся
```

`switch` сравнивает тремя знаками равенства. `break` заканчивает разбор. `default` ловит всё, что не описано.

```walk
const command = "вниз";
switch (command) {
    case "вверх":
        console.log("Поднимаемся");
        break;
    case "вниз":
        console.log("Спускаемся");
        break;
}
---
Берём значение один раз
> 1-2
Равно «вверх»? Нет, пропускаем
> 3-5
Равно «вниз»? Да, выполняем
> 6-7
`break` выводит из всего `switch`
> 8
```

```quiz js-q-477
Где в `switch` стоит `default`, если он последний, нужен ли ему `break`?
- [x] Не нужен: дальше идти некуда
- [ ] Обязателен, иначе ошибка
- [ ] `default` нельзя писать последним
> Многие ставят всё равно: допишут ниже вариант — и не забудут.
```

```predict js-q-478
Что выведет программа?
---
const mode = "Ночь";
switch (mode) {
    case "ночь":
        console.log("тише");
        break;
    default:
        console.log("не знаю такого режима");
}
= не знаю такого режима
> Сравнение строгое: большая буква — другой текст. Приведи к одному виду через `mode.toLowerCase()`.
```

```pairs
Соедини случай с записью, которая подойдёт лучше.
одно значение, пять вариантов действий = switch
проверка диапазона: от 5 до 10 = if
одно значение превращается в другое = таблица
два варианта ответа = выбор через ? и :
> `switch` умеет только «равно».
```

## Зачем нужен break

```predict js-q-121
Что напечатает лифт?
---
const command = "вверх";

switch (command) {
    case "вверх":
        console.log("Поднимаемся");
    case "вниз":
        console.log("Спускаемся");
        break;
    case "стоп":
        console.log("Стоим");
}
= Поднимаемся
= Спускаемся
> После первого варианта нет `break`, и программа провалилась в следующий. Дальше `break` её остановил.
```

Иногда провал нужен нарочно: несколько вариантов с одним ответом пишут подряд.

```javascript run
const day = "вс";

switch (day) {
    case "сб":
    case "вс":
        console.log("Выходной");
        break;
    default:
        console.log("Рабочий день");
}
```

```text output
Выходной
```

```quiz js-q-122
В `command` лежит число 1, а в списке `case "1"`. Что сработает?
- [x] default
- [ ] case "1"
- [ ] Программа остановится с ошибкой
> Сравнение строгое: число и текст разные.
```

```fill js-q-123
Что поставить, чтобы программа не пошла в следующий вариант?
---
    case "стоп":
        console.log("Стоим");
        [[break|default|return true]];
> `break` заканчивает весь `switch`.
```

```compare javascript
switch (command) {
    case "вверх": console.log("Едем"); break;
    default: console.log("Стоим");
}
=== typescript
switch (command) {
    case "вверх": console.log("Едем"); break;
    default: console.log("Стоим");
}
> Запись та же. TypeScript ещё и подскажет, какой вариант забыт, если их список известен.
=== python
match command:
    case "вверх": print("Едем")
    case _: print("Стоим")
> Нужен `break`, иначе программа провалится дальше. Образцов, как в `match`, нет: сравнивают только значения.
=== java
switch (command) {
    case "вверх" -> System.out.println("Едем");
    default -> System.out.println("Стоим");
}
> Стрелок нет, только старая запись с двоеточием и `break`.
=== csharp
switch (command) {
    case "вверх": Console.WriteLine("Едем"); break;
    default: Console.WriteLine("Стоим"); break;
}
> Забытый `break` не ошибка: программа молча провалится в следующий вариант. Выражения `switch` тоже нет.
=== cpp c
switch (floor) {
    case 1: puts("Едем"); break;
    default: puts("Стоим");
}
> Сравнивать можно и строки, не только целые числа. Провал без `break` такой же.
=== php
switch ($command) {
    case "вверх": echo "Едем"; break;
    default: echo "Стоим";
}
> Сравнение строгое, как в `match`, а не как в `switch` PHP.
=== go
switch command {
case "вверх":
	fmt.Println("Едем")
default:
	fmt.Println("Стоим")
}
> `break` здесь обязателен: по умолчанию программа проваливается в следующий вариант.
=== kotlin
when (command) {
    "вверх" -> println("Едем")
    else -> println("Стоим")
}
> `switch` не возвращает значение и требует `break` после каждого варианта.
=== swift
switch command {
case "вверх": print("Едем")
default: print("Стоим")
}
> `break` обязателен, а забытые варианты никто не проверяет.
=== rust
match command {
    "вверх" => println!("Едем"),
    _ => println!("Стоим"),
}
> Значение не возвращается, полноту вариантов никто не проверяет, и нужен `break`.
```

```work
Таблица вместо длинного switch
Когда варианты просто переводят одно значение в другое, `switch` на двадцать строк заменяют объектом. Новый вариант добавляют одной строкой, забыть `break` невозможно. А `switch` оставляют там, где в каждом варианте разные действия: так устроены обработчики событий в больших приложениях.
--- javascript
const labels = { up: "Поднимаемся", down: "Спускаемся" };
console.log(labels[command] ?? "Команда не понята");
```

## Почему «провал» опасен

```javascript run
function price(size) {
    let sum = 0;
    switch (size) {
        case "большой":
            sum += 40;
        case "средний":
            sum += 30;
        case "маленький":
            sum += 20;
    }
    return sum;
}
console.log(price("маленький"), price("средний"), price("большой"));
```

```text output
20 50 90
```

`break` забыли везде, и большой стакан собрал цены всех трёх. Ошибки нет, числа просто неверные.

```quiz js-q-479
Как сделать, чтобы забыть `break` было невозможно?
- [ ] Поставить комментарий
- [x] Вернуть ответ сразу: `return 40`
- [ ] Писать внимательнее
> `return` заканчивает всю функцию, проваливаться некуда.
```

```javascript run
function price(size) {
    switch (size) {
        case "большой": return 40;
        case "средний": return 30;
        case "маленький": return 20;
        default: throw new Error(`нет размера «${size}»`);
    }
}
console.log(price("средний"));
```

```text output
30
```

```javascript run crash
function price(size) {
    switch (size) {
        case "средний": return 30;
        default: throw new Error(`нет размера «${size}»`);
    }
}
console.log(price("огромный"));
```

Честная ошибка называет, что пришло. Без `default` функция молча вернула бы `undefined`.

## Имена внутри case

```javascript run broken
switch (1) {
    case 1:
        const text = "раз";
        break;
    case 2:
        const text = "два";
        break;
}
```

Весь `switch` — это **один** блок, и имя в нём занято. Поставь фигурные скобки вокруг каждого варианта: `case 1: { ... }`.

```quiz js-q-480
Когда скобки вокруг `case` нужны?
- [x] Когда внутри создают `const` или `let`
- [ ] Всегда
- [ ] Никогда
> С ними у каждого варианта своя комната.
```

## Таблица вместо switch

Если `switch` только подбирает ответ, его заменяет запись «ключ — значение».

```javascript run
const LABELS = {
    up: "Поднимаемся",
    down: "Спускаемся",
    stop: "Стоп",
};

for (const command of ["down", "stop", "fly"]) {
    console.log(command, "→", LABELS[command] ?? "Команда не понята");
}
```

```text output
down → Спускаемся
stop → Стоп
fly → Команда не понята
```

```pairs
Соедини, что нужно, с тем, что взять.
подобрать подпись к коду = таблица
для каждой команды своё действие = таблица с функциями
правило с диапазонами = цепочка if
три варианта, по две строки действий = switch
> Таблицу можно прочитать из файла, а `switch` — нет.
```

```javascript run
let floor = 3;
const actions = {
    up: () => { floor += 1; },
    down: () => { floor -= 1; },
    home: () => { floor = 1; },
};

for (const command of ["up", "up", "down", "home"]) {
    actions[command]();
    console.log(command, floor);
}
```

```text output
up 4
up 5
down 4
home 1
```

Значением в таблице стала функция, а скобки в конце её вызвали. Про такие функции — через несколько уроков.

```fill js-q-481
Команды может не быть в таблице. Как не упасть?
---
const actions = {up: () => "вверх"};
const command = "fly";
console.log(actions[command][[?.()|()|.()]] ?? "не понял");
> `?.()` вызовет функцию, только если она есть.
```

```predict js-q-482
Что выведет программа?
---
const labels = {up: "вверх"};
console.log(labels["toString"] === undefined);
console.log(Object.hasOwn(labels, "toString"));
= false
= false
> У каждой записи есть унаследованные имена вроде `toString`. Если ключ приходит от пользователя, проверяй через `Object.hasOwn`.
```

## Лифт Кая

Каждая команда — одна строка, опечатка не двигает лифт, границы соблюдены.

```javascript run
const TOP = 9;
const BOTTOM = 1;

function next(floor, command) {
    switch (command.trim().toLowerCase()) {
        case "вверх":
        case "выше":
            return Math.min(TOP, floor + 1);
        case "вниз":
        case "ниже":
            return Math.max(BOTTOM, floor - 1);
        case "стоп":
            return floor;
        default:
            console.log(`  не понял «${command}», стою`);
            return floor;
    }
}

let floor = 8;
for (const command of ["Вверх", "выше ", "вверз", "вниз", "стоп"]) {
    floor = next(floor, command);
    console.log(command.trim(), "→ этаж", floor);
}
```

```text output
Вверх → этаж 9
выше → этаж 9
  не понял «вверз», стою
вверз → этаж 9
вниз → этаж 8
стоп → этаж 8
```

```quiz js-q-483
Что изменилось по сравнению с лифтом из истории?
- [x] Каждая ветка заканчивается `return`, и команда не проваливается в следующую
- [ ] Лифт стал быстрее
- [ ] Команд стало меньше
> А непонятная команда честно названа и ничего не делает.
```

```order
Собери вариант для команды «домой», которая ставит первый этаж.
1. switch (command) {
2.     case "домой":
3.     case "home":
4.         return 1;
5.     default:
6.         return floor;
7. }
> Два имени ведут к одному ответу, это «провал» нарочно.
```

## Что запомнить

- `switch` сравнивает строго: приводи текст к одному виду заранее.
- В функции заканчивай ветку через `return`: забыть его труднее, чем `break`.
- `default` с понятной ошибкой ловит то, чего не ждали.
- Подбор значения — работа для таблицы.
