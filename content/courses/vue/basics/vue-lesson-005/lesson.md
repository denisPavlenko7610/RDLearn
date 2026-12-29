# События и их добавки

Собачка перед именем слушает событие. А добавка после точки избавляет от одинаковых строк в каждой функции.

## Архив Горизонта

Рен учит автомат: «Нажали рычаг — подними. Нажали дважды — не поднимай дважды. Крикнули — вообще не слушай».

## Слушать

```vue run
<script setup>
import {ref} from 'vue';

const log = ref([]);

function lift(place, event) {
    log.value.push(`${place}: нажали на <${event.target.tagName.toLowerCase()}>`);
}
</script>

<template>
    <button @click="lift('ангар', $event)">Ангар</button>
    <button @click="lift('склад', $event)">Склад</button>
    <button @click="log = []">Очистить</button>
    <ol><li v-for="(line, index) in log" :key="index">{{ line }}</li></ol>
</template>
```

В `@click` пишут три вида записи:

- имя функции: `@click="lift"`, она получит событие сама;
- вызов со своими данными: `@click="lift('ангар')"`;
- короткое выражение: `@click="log = []"`.

Если нужны и данные, и событие, его передают словом **`$event`**.

## Добавки после точки

```vue run
<script setup>
import {ref} from 'vue';

const text = ref('');
const sent = ref([]);

function send() {
    if (text.value) sent.value.push(text.value);
    text.value = '';
}
</script>

<template>
    <form @submit.prevent="send">
        <input v-model="text" @keydown.esc="text = ''" placeholder="Enter отправит, Esc сотрёт">
        <button>Отправить</button>
    </form>
    <p v-for="(line, index) in sent" :key="index">📨 {{ line }}</p>
</template>
```

```pairs
Что делает добавка?
@submit.prevent = Страница не перезагрузится
@click.stop = Нажатие не дойдёт до родителя
@click.once = Сработает один раз
@keydown.enter = Только клавиша Enter
> Это те же `preventDefault` и `stopPropagation`, только видны прямо в разметке.
```

```bug
Нажатие «Удалить» ещё и открывает карточку. Какую строку исправить?
---
<article @click="open(card)">
    <h3>{{ card.title }}</h3>
    <button @click="remove(card)">Удалить</button> <-
</article>
> Событие всплывает от кнопки к карточке. Нужно `@click.stop="remove(card)"`.
```

```quiz vue-q-051
Чем `@click="lift"` отличается от `@click="lift()"`?
- [x] В первом случае функция получит событие, во втором нет
- [ ] Второй вызовет функцию сразу при показе
- [ ] Ничем
> Во Vue обе записи верны: он сам завернёт вызов в функцию. В React `onClick={lift()}` сработал бы сразу.
```

```compare vue
<form @submit.prevent="send">…</form>
=== react
<form onSubmit={event => { event.preventDefault(); send(); }}>…</form>
> Добавок в React нет, всё пишут в функции. Для форм есть `action`, ему `preventDefault` не нужен.
=== angular
<form (submit)="send($event)">…</form>
> Круглые скобки вместо собачки. Для клавиш есть похожее: `(keydown.enter)`.
```

```work
Кнопка умеет больше, чем div
На `<div @click>` нельзя перейти клавишей Tab, а Enter его не нажмёт. Настоящая `<button>` умеет всё это сразу. А внутри формы любая кнопка по умолчанию отправляет её: если отправка не нужна, пишут `type="button"`. На этом теряли вечера многие.
```

## Что запомнить

- `@событие` слушает, `$event` даёт само событие.
- `.prevent`, `.stop`, `.once` и клавиши пишут через точку.
- Нажимаемое делают кнопкой.
