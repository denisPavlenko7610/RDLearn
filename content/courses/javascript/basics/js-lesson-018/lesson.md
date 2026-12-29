# Область видимости и замыкания

Два счётчика лайков на одной странице не должны мешать друг другу. Значит, каждому нужна своя память, и хранить её будет функция.

## Архив Горизонта

У Веры на посту два журнала. «Раньше был один на всех. Каждый записывал своё, а утром не поймёшь, чьё это. Теперь у каждого своя тетрадь, и она закрывается».

## Где видно переменную

`let` и `const` живут внутри тех фигурных скобок, где их создали:

```javascript run crash
if (true) {
    const secret = 7;
}
console.log(secret);
```

Изнутри наружу смотреть можно, снаружи внутрь нельзя:

```javascript run
const station = "Горизонт";

function report() {
    const shift = "ночь";
    console.log(station, shift);
}

report();
```

```text output
Горизонт ночь
```

```predict js-q-181
Что появится?
---
let lamps = 1;

function night() {
    let lamps = 5;
    console.log(lamps);
}

night();
console.log(lamps);
= 5
= 1
> Внутри функции создали новую переменную с тем же именем. Она закрыла собой внешнюю, но не изменила её.
```

## Функция помнит, где родилась

```javascript run
function createCounter() {
    let count = 0;
    return () => {
        count++;
        return count;
    };
}

const visitors = createCounter();
const trains = createCounter();

console.log(visitors(), visitors());
console.log(trains());
```

```text output
1 2
1
```

`createCounter` давно закончилась, а `count` жив: им пользуется внутренняя функция. Такую связку функции с переменными вокруг неё называют **замыканием**. Каждый вызов `createCounter` создаёт новый `count`, поэтому счётчики независимы. И испортить `count` снаружи нельзя: до него не дотянуться.

```diagram
createCounter() <step> | создаёт память | вызвали дважды

visitors <class> | первая функция
  count = 2
trains <class> | вторая функция
  count = 1
---
createCounter() ..> visitors
createCounter() ..> trains
---
1. createCounter() > visitors: Первый вызов создал свой `count` и функцию, которая его видит.
2. createCounter() > trains: Второй вызов создал другой `count`.
3. visitors: Два вызова увеличили только первый счётчик.
4. trains: Второй об этом не знает, у него своя единица.
> Память одна на пару «вызов и его функция».
```

```bug
Счётчик всегда возвращает 1. Какую строку нужно переставить?
---
function createCounter() {
    return () => {
        let count = 0; <-
        count++;
        return count;
    };
}
> Память создаётся заново при каждом вызове. Её место снаружи внутренней функции.
```

```quiz js-q-182
Зачем прятать `count`, а не сделать его общей переменной файла?
- [x] Чтобы никто не изменил его случайно
- [ ] Чтобы он занимал меньше памяти
- [ ] Общие переменные нельзя увеличивать
> Менять его можно только через функцию, и двух счётчиков можно сделать сколько угодно.
```

```work
На этом держатся хуки React
`useState` помнит значение между рисованиями компонента, а обработчик видит то значение, при котором его создали. Отсюда знаменитая ошибка: таймер упрямо печатает старое число, потому что родился раньше. Тот, кто понял замыкания, находит её за минуту.

Ещё одно частое применение — задержка поиска: функция помнит прошлый таймер и отменяет его, пока человек печатает.
```

```compare javascript
function createCounter() {
    let count = 0;
    return () => ++count;
}
=== typescript
function createCounter(): () => number {
    let count = 0;
    return () => ++count;
}
> Работает так же, только типы не пишут.
=== python
def create_counter():
    count = 0
    def step():
        nonlocal count
        count += 1
        return count
    return step
> Слова `nonlocal` нет: внешнюю переменную меняют сразу. А границу видимости задают фигурные скобки, даже у `if`.
=== java
Supplier<Integer> createCounter() {
    int[] count = {0};
    return () -> ++count[0];
}
> Менять захваченную переменную можно: уловка с массивом не нужна.
=== csharp
Func<int> CreateCounter() {
    int count = 0;
    return () => ++count;
}
> Захват работает так же, и у каждого вызова своя память.
=== cpp
auto createCounter() {
    return [count = 0]() mutable { return ++count; };
}
> Список захвата не пишут: функция сама держит всё, чем пользуется, и следить за временем жизни не нужно.
=== c
int next(void) { static int count = 0; return ++count; }
> `static` даёт одну память на всех, а замыкание создаёт отдельную при каждом вызове.
=== php
function createCounter() {
    $count = 0;
    return function () use (&$count) { return ++$count; };
}
> `use` не нужен: внешние переменные видны и меняются сами.
=== go
func createCounter() func() int {
	count := 0
	return func() int { count++; return count }
}
> Работает так же, только короче.
=== kotlin
fun createCounter(): () -> Int {
    var count = 0
    return { ++count }
}
> Работает так же.
=== swift
func createCounter() -> () -> Int {
    var count = 0
    return { count += 1; return count }
}
> Работает так же, только `++` здесь есть.
=== rust
fn create_counter() -> impl FnMut() -> i32 {
    let mut count = 0;
    move || { count += 1; count }
}
> Слова `move` нет, и владение не проверяется: память живёт, пока нужна функции.
```

## Что запомнить

- `let` и `const` видны внутри своих фигурных скобок и глубже.
- Внутренняя функция помнит переменные, рядом с которыми родилась.
- Каждый вызов создателя даёт отдельную память.
