# Ребёнок сообщает, родитель решает

Проп менять нельзя, он чужой. Но попросить хозяина можно: отправить событие наверх.

## Архив Горизонта

Помощник Миры переставлял часы сам, из лучших побуждений. Теперь на пульте кнопка «Прошу перевести». Переводит Мира.

## Данные вниз, события вверх

```vue run
<script setup>
import {ref} from 'vue';
import Clock from './Clock.vue';

const hour = ref(9);
</script>

<template>
    <p>Главные часы: {{ hour }}:00</p>
    <Clock city="Маяк" :hour="hour" @shift="hour += $event" />
    <Clock city="Порт" :hour="hour" @shift="hour += $event" />
</template>

<!-- Clock.vue -->
<script setup lang="ts">
defineProps<{city: string; hour: number}>();
const emit = defineEmits<{shift: [hours: number]}>();
</script>

<template>
    <article>
        {{ city }} · {{ hour }}:00
        <button @click="emit('shift', -1)">−1</button>
        <button @click="emit('shift', 1)">+1</button>
    </article>
</template>
```

**`defineEmits`** перечисляет события компонента. `emit('shift', 1)` отправляет событие с числом, а родитель ловит его как обычное нажатие: `@shift`. То, что передали, лежит в `$event`.

```order
Нажали «+1» в часах порта. Что происходит?
1. Кнопка вызывает emit('shift', 1)
2. Родитель ловит @shift
3. Родитель меняет hour
4. Новое число спускается в оба компонента
> Обе таблички показывают одно время, потому что хозяин у него один.
```

## Свой v-model

Когда компонент это поле, событие и проп всегда ходят парой. Для них есть `defineModel`.

```vue run
<script setup>
import {ref} from 'vue';
import Stars from './Stars.vue';

const mark = ref(3);
</script>

<template>
    <Stars v-model="mark" />
    <p>Оценка: {{ mark }}</p>
    <button @click="mark = 5">Поставить пять</button>
</template>

<!-- Stars.vue -->
<script setup>
const value = defineModel();
</script>

<template>
    <button v-for="n in 5" :key="n" @click="value = n">{{ n <= value ? '★' : '☆' }}</button>
</template>
```

`value` выглядит как обычный `ref`, но запись в него отправляет событие родителю.

```quiz vue-q-101
Во что превращается `<Stars v-model="mark" />`?
- [x] В проп `modelValue` и событие `update:modelValue`
- [ ] В общий `ref`, который принадлежит обоим
- [ ] В `localStorage`
> До появления `defineModel` эту пару писали руками, её легко встретить в старом коде.
```

```bug
Родитель ничего не получает. Почему?
---
<!-- в компоненте -->
emit('itemAdded', item);
<!-- в родителе -->
<Shelf @item-add="add" /> <-
> Имена разные: `itemAdded` ловят как `@item-added`. В шаблоне принято писать через дефис, Vue сам сопоставит.
```

```compare vue
const emit = defineEmits<{shift: [hours: number]}>(); emit('shift', 1);
=== react
<Clock hour={hour} onShift={h => setHour(hour + h)} />
> Событий у компонентов React нет: вниз передают функцию, и ребёнок её вызывает.
=== angular
shift = output<number>(); this.shift.emit(1);
> Родитель ловит `(shift)="move($event)"`. Для пары «проп и событие» есть `model()`.
```

```work
Событие называют тем, что случилось
`@delete-requested` честнее, чем `@delete-item`: ребёнок не удаляет, он сообщает о нажатии. Тогда родитель волен спросить «точно?», проверить права или отменить. А компонент без изменений переезжает на другую страницу.
```

## Что запомнить

- Пропсы идут вниз, события вверх.
- `emit('имя', данные)` отправляет, `@имя` ловит.
- `defineModel` делает компонент полем со своим `v-model`.
