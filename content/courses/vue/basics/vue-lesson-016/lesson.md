# Вкладки, KeepAlive и анимация

Вкладки, шаги мастера, страницы: на одном месте по очереди стоят разные компоненты.

## Архив Горизонта

Иона открывает атлас, потом справочник, потом снова атлас. Каждый раз он раскрыт на первой странице. «Мог бы и запомнить!»

## Компонент на выбор

```vue run
<script setup>
import {shallowRef} from 'vue';
import Atlas from './Atlas.vue';
import Guide from './Guide.vue';

const tab = shallowRef(Atlas);
</script>

<template>
    <button @click="tab = Atlas">Атлас</button>
    <button @click="tab = Guide">Справочник</button>
    <KeepAlive>
        <component :is="tab" />
    </KeepAlive>
</template>

<!-- Atlas.vue -->
<script setup>
import {ref} from 'vue';

const page = ref(1);
</script>

<template><p>🗺 Страница {{ page }} <button @click="page++">Дальше</button></p></template>

<!-- Guide.vue -->
<template><p>📖 Заметка: <input placeholder="напиши и переключись"></p></template>
```

**`<component :is="…">`** ставит на место тот компонент, который лежит в переменной. Без **`<KeepAlive>`** старый уничтожается вместе со всем, что помнил. С ним он ждёт в стороне: пролистай атлас, уйди и вернись.

`shallowRef` взяли потому, что внутри компонента следить не за чем.

```quiz vue-q-161
Компонент внутри `KeepAlive` спрятали. Сработает ли `onUnmounted`?
- [x] Нет, сработает `onDeactivated`, а при возвращении `onActivated`
- [ ] Да, как обычно
- [ ] Сработают оба
> Компонент жив, просто не на странице. Таймер в нём продолжит тикать, если не остановить его в `onDeactivated`.
```

## Плавное появление

```vue run
<script setup>
import {ref} from 'vue';

const open = ref(true);
</script>

<template>
    <button @click="open = !open">Занавес</button>
    <Transition name="curtain">
        <p v-if="open" class="note">Совы прилетают в полночь.</p>
    </Transition>
</template>

<style scoped>
.note { padding: 12px; border-radius: 10px; background: lavender; }
.curtain-enter-active, .curtain-leave-active { transition: all 0.4s ease; }
.curtain-enter-from, .curtain-leave-to { opacity: 0; transform: translateY(-12px); }
</style>
```

**`<Transition>`** сам ничего не двигает. Он вовремя добавляет и снимает классы, а движение описано в CSS. При уходе он ещё и ждёт конца анимации, и только потом убирает тег.

```pairs
Когда стоит этот класс?
curtain-enter-from = Самый первый миг появления
curtain-enter-active = Всё время появления
curtain-leave-to = Конец ухода, перед удалением
curtain-leave-active = Всё время ухода
> Начало слова берут из `name`. Без имени было бы `v-enter-from`.
```

Для списков есть `<TransitionGroup>`: он умеет ещё и плавно сдвигать соседей через класс `имя-move`.

```vue run
<script setup>
import {ref} from 'vue';

const birds = ref(['Сова', 'Чайка', 'Стриж', 'Синица']);
</script>

<template>
    <button @click="birds = birds.toSorted(() => Math.random() - 0.5)">Перелететь</button>
    <button @click="birds = birds.slice(1)">Улететь первой</button>
    <TransitionGroup name="bird" tag="ul">
        <li v-for="bird in birds" :key="bird">{{ bird }}</li>
    </TransitionGroup>
</template>

<style scoped>
.bird-move, .bird-leave-active { transition: all 0.5s ease; }
.bird-leave-to { opacity: 0; transform: translateX(40px); }
.bird-leave-active { position: absolute; }
</style>
```

```compare vue
<KeepAlive><component :is="tab" /></KeepAlive>
=== react
<Activity mode={tab === 'atlas' ? 'visible' : 'hidden'}><Atlas /></Activity>
> `Activity` тоже сохраняет состояние, но на время скрытия выключает эффекты.
=== angular
@switch (tab()) { @case ('atlas') { <app-atlas /> } @case ('guide') { <app-guide /> } }
> Готового аналога `KeepAlive` для блока нет, состояние выносят в сервис. Анимации пишут через `animate.enter`.
```

```work
Страницы это тоже компоненты на выбор
Vue Router работает так же: адрес выбирает компонент, а `<RouterView>` показывает его. Страницы загружают лениво: `component: () => import('./Map.vue')`, и код карты скачается, только когда её откроют. А анимации отключают для тех, кто попросил об этом в системе: `@media (prefers-reduced-motion: reduce)`.
```

## Что запомнить

- `<component :is>` ставит нужный компонент, `KeepAlive` хранит его состояние.
- `Transition` управляет классами, движение описывает CSS.
- Спрятанный компонент жив: таймеры останавливай в `onDeactivated`.
