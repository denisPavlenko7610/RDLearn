# Слоты: рамка с пустым местом

Пропс передаёт данные. А если нужно передать кусок разметки: заголовок с иконкой, список, форму?

## Архив Горизонта

Дельта сварила раму для объявлений и вырезала в ней окно. Что вставят в окно, раму не касается.

## Окно в рамке

```vue run
<script setup>
import Frame from './Frame.vue';
</script>

<template>
    <Frame>
        <h3>Док закрыт</h3>
        <p>Откроем в <b>полночь</b>.</p>
    </Frame>
    <Frame />
</template>

<!-- Frame.vue -->
<template>
    <section class="frame">
        <slot>Место свободно</slot>
    </section>
</template>

<style scoped>
.frame { margin: 8px 0; padding: 12px; border: 3px solid steelblue; border-radius: 12px; }
</style>
```

**`<slot>`** это место, куда встанет всё, что написали между тегами. Текст внутри самого `<slot>` покажется, если не вставили ничего.

## Несколько окон

Окон бывает несколько, тогда у них есть имена. Вставляют через `<template #имя>`.

```vue run
<script setup>
import {ref} from 'vue';
import Dialog from './Dialog.vue';

const opened = ref(false);
</script>

<template>
    <button @click="opened = true">Погасить маяк…</button>
    <Dialog v-if="opened">
        <template #title>⚠️ Погасить маяк?</template>
        Корабли будут недовольны.
        <template #actions>
            <button @click="opened = false">Оставить гореть</button>
        </template>
    </Dialog>
</template>

<!-- Dialog.vue -->
<template>
    <article>
        <h3><slot name="title" /></h3>
        <slot />
        <footer><slot name="actions" /></footer>
    </article>
</template>
```

```pairs
Куда попадёт?
<template #title>Стоп</template> = В <slot name="title" />
Текст без template = В <slot /> без имени
Ничего не вставили = Покажется запасное содержимое слота
<template #footer>, а слота footer нет = Никуда, Vue его не нарисует
> Решётка это короткая запись `v-slot:`.
```

## Слот отдаёт данные обратно

Список умеет листать и сортировать, но не знает, как выглядит строка. Он отдаёт строку наружу, а рисует её родитель.

```vue run
<script setup>
import SortedList from './SortedList.vue';

const ships = [{name: 'Чайка', tons: 12}, {name: 'Кит', tons: 90}, {name: 'Искра', tons: 3}];
</script>

<template>
    <SortedList :items="ships" by="tons" v-slot="{item, place}">
        {{ place }}. <b>{{ item.name }}</b> {{ item.tons }} т {{ '▪'.repeat(item.tons / 6) }}
    </SortedList>
</template>

<!-- SortedList.vue -->
<script setup>
import {computed} from 'vue';

const {items, by} = defineProps(['items', 'by']);
const sorted = computed(() => items.toSorted((a, b) => b[by] - a[by]));
</script>

<template>
    <ul>
        <li v-for="(item, index) in sorted" :key="item.name"><slot :item="item" :place="index + 1" /></li>
    </ul>
</template>
```

```quiz vue-q-111
Кто видит данные родителя внутри слота?
- [x] Содержимое слота написано в родителе, оно видит его данные
- [ ] Оно видит данные только дочернего компонента
- [ ] Никто, всё передают пропсами
> Чтобы увидеть данные ребёнка, их отдают явно: `<slot :item="item" />`.
```

```compare vue
<Frame><h3>Док закрыт</h3></Frame> <!-- внутри Frame: <slot /> -->
=== react
function Frame({children}) { return <section>{children}</section>; }
> `children` это обычный проп. Именованный слот это проп с разметкой, а слот с данными это проп-функция.
=== angular
<ng-content select="[title]" />
> Содержимое выбирают селектором. Для слота с данными берут `ng-template`.
```

```work
Из чего сделаны библиотеки компонентов
PrimeVue, Vuetify, Reka UI: таблица, окно и меню в них держатся на слотах. Библиотека отвечает за клавиатуру, фокус и доступность, а вид строки остаётся твоим. Поэтому перед своим выпадающим списком стоит посмотреть готовый: в хорошем уже учтено то, о чём вспоминают последним.
```

## Что запомнить

- `<slot />` это место для чужой разметки.
- Имя слота вставляют через `<template #имя>`.
- Слот может отдавать данные: `<slot :item="item" />`.
