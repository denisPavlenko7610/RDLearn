# Куда пропадает this

Метод работает, пока вызываешь его сам. Отдаёшь кнопке или таймеру — и `Cannot read properties of undefined`. Это самая знаменитая ловушка языка, и правило у неё одно.

## Архив Горизонта

Сэм оставляет записку: «Этот чайник не включать». К утру не включён ни один. «Слово „этот“ понятно, только пока стоишь рядом».

## Смотри, что слева от точки

`this` решается не там, где метод написан, а там, где его **вызвали**. Слева от точки стоит объект, он и есть `this`:

```javascript run
const kettle = {
    name: "Зелёный",
    boil() {
        return `${this.name} закипел`;
    },
};

const pan = { name: "Кастрюля", boil: kettle.boil };

console.log(kettle.boil());
console.log(pan.boil());
```

```text output
Зелёный закипел
Кастрюля закипел
```

Функция одна, а `this` разный. Если точки нет, нет и `this`:

```javascript run crash
const kettle = {
    name: "Зелёный",
    boil() {
        return `${this.name} закипел`;
    },
};

const action = kettle.boil;
console.log(action());
```

```quiz js-q-311
Почему `setTimeout(kettle.boil, 1000)` не сработает как надо?
- [x] Таймер вызовет функцию без объекта слева
- [ ] Таймер не умеет запускать методы
- [ ] Через секунду объект удалится
> Передали саму функцию. Кому она принадлежала, таймер не знает.
```

## Как не потерять

Передай стрелку, внутри которой вызов с точкой:

```javascript run
const kettle = {
    name: "Зелёный",
    boil() {
        return `${this.name} закипел`;
    },
};

const action = () => kettle.boil();
console.log(action());
```

```text output
Зелёный закипел
```

У стрелочной функции **своего `this` нет**: она берёт его снаружи, оттуда, где написана. Поэтому внутри метода стрелки безопасны:

```javascript run
class Timer {
    seconds = 0;
    run(times) {
        [...Array(times)].forEach(() => this.seconds++);
        return this.seconds;
    }
}

console.log(new Timer().run(3));
```

```text output
3
```

```bug
Стрелка на месте метода портит объект. Где она?
---
const kettle = {
    name: "Зелёный",
    boil: () => `${this.name} закипел`, <-
};
console.log(kettle.boil());
> Стрелка взяла `this` снаружи, а не от чайника. Методы пишут как `boil() { … }`.
```

```fill js-q-312
Кнопка должна увеличить счётчик. Что передать?
---
button.onClick([[() => counter.add()|counter.add|counter.add()]]);
> Второй вариант потеряет `this`, третий вызовет метод сразу.
```

```predict js-q-313
Что появится?
---
const cat = {
    name: "Байт",
    hello() {
        return this.name;
    },
};
const robot = { name: "Дельта" };
robot.hello = cat.hello;
console.log(robot.hello());
= Дельта
> Слева от точки `robot`, значит `this.name` это «Дельта».
```

```work
Почему вокруг стало меньше this
Функциональные компоненты React и Composition API во Vue обходятся вовсе без него: данные лежат в обычных переменных, потерять нечего. А в классах, например в Angular или в играх на Phaser, обработчик записывают полем со стрелкой: `onClick = () => { … }`. Он навсегда привязан к своему экземпляру.

В старом коде встретишь `.bind(this)`: то же самое, только длиннее.
```

```compare javascript
const action = () => kettle.boil();
=== typescript
const action = () => kettle.boil();
> Ловушка та же, но с включённой строгостью часть случаев TypeScript подчеркнёт.
=== python
action = kettle.boil
> Здесь метод, взятый отдельно, забывает свой объект. В Python он его помнит.
=== java
Runnable action = kettle::boil;
> Взятый отдельно метод забывает объект. `kettle::boil` его помнит, а `kettle.boil` здесь нет.
=== csharp
Action action = kettle.Boil;
> Делегат помнит объект, а здесь метод, взятый отдельно, его забывает.
=== cpp
auto action = [&kettle] { kettle.boil(); };
> `this` зависит от вызова, а не от того, где метод объявлен. Захват писать не нужно.
=== c
boil(&kettle);
> Объект передаётся неявно: он слева от точки. Забыл точку — забыл аргумент.
=== php
$action = $kettle->boil(...);
> Такая запись помнит объект, а `kettle.boil` без вызова здесь его теряет.
=== go
action := kettle.Boil
> Взятый метод в Go помнит получателя, а здесь забывает.
=== kotlin
val action = kettle::boil
> Ссылка на метод помнит объект, а `kettle.boil` здесь его теряет.
=== swift
let action = kettle.boil
> Взятый метод в Swift помнит объект, а здесь забывает.
=== rust
let action = || kettle.boil();
> `self` передаётся по точке, как и здесь. Но забытый объект заметят только при запуске.
```

## Что запомнить

- `this` это то, что стоит слева от точки при вызове.
- Метод без объекта теряет `this`: передавай `() => obj.method()`.
- У стрелочной функции своего `this` нет.
