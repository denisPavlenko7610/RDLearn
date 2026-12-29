# Общие данные: provide, хранилище и Pinia

Корзину видно в шапке, на странице товара и в оплате. Тащить её пропсами через десять этажей неудобно.

## Архив Горизонта

У Марка четыре копии расписания: «новое», «новое 2», «точно новое» и «не трогать». Все разные, все правильные.

## provide и inject

```vue run
<script setup>
import {provide, ref} from 'vue';
import Hall from './Hall.vue';

const theme = ref('день');
provide('theme', theme);
</script>

<template>
    <button @click="theme = theme === 'день' ? 'ночь' : 'день'">Сменить</button>
    <Hall />
</template>

<!-- Hall.vue -->
<script setup>
import Lamp from './Lamp.vue';
</script>

<template><section>Зал ничего не знает о теме. <Lamp /></section></template>

<!-- Lamp.vue -->
<script setup>
import {inject} from 'vue';

const theme = inject('theme', 'день');
</script>

<template><p>{{ theme === 'ночь' ? '💡 горит' : '🌞 не нужна' }}</p></template>
```

Предок отдаёт через **`provide`**, любой потомок берёт через **`inject`**. Промежуточный `Hall` в этом не участвует. Второй аргумент `inject` нужен на случай, если никто ничего не отдал.

## Состояние в отдельном файле

`ref`, созданный вне компонента, один на всё приложение. Этого хватает для простого хранилища.

```vue run
<script setup>
import Shop from './Shop.vue';
import Badge from './Badge.vue';
</script>

<template><Badge /><Shop /></template>

<!-- Badge.vue -->
<script setup>
import {count} from './cart.ts';
</script>

<template><p>🧺 В корзине: {{ count }}</p></template>

<!-- Shop.vue -->
<script setup>
import {add} from './cart.ts';
</script>

<template><button v-for="name in ['Карта', 'Компас']" :key="name" @click="add(name)">{{ name }}</button></template>

// cart.ts
import {computed, ref} from 'vue';

const items = ref<string[]>([]);

export const count = computed(() => items.value.length);
export function add(name: string) {
    items.value.push(name);
}
```

Наружу отдали только число и функцию. Сам список спрятан, поэтому испортить его из компонента нельзя.

## Pinia

В проекте берут **Pinia**, официальное хранилище Vue. Код почти тот же:

```ts
export const useCart = defineStore('cart', () => {
    const items = ref<string[]>([]);
    const count = computed(() => items.value.length);
    function add(name: string) {
        items.value.push(name);
    }
    return {items, count, add};
});
```

Взамен получаешь историю изменений в Vue DevTools, правильную работу на сервере и удобные проверки.

```pairs
Где хранить?
Открыт ли этот список = ref в самом компоненте
Выбранная вкладка для двух соседей = Общий родитель и пропсы
Тема внутри одного виджета = provide и inject
Корзина и вошедший человек = Pinia
> Поднимай состояние ровно настолько, насколько нужно. Всё в хранилище складывать не стоит.
```

```bug
Число в шапке не меняется. Почему?
---
const cart = useCart();
const {count} = cart; <-
> Разбор хранилища рвёт связь, как у `reactive`. Нужен `storeToRefs(cart)` или просто `cart.count` в шаблоне.
```

```quiz vue-q-141
Страницу рисует сервер, и хранилище лежит в `ref` вне компонента. Чем это опасно?
- [x] Один `ref` окажется общим для всех посетителей
- [ ] Сервер не умеет `ref`
- [ ] Страница станет медленнее
> Чужая корзина в твоём браузере это не шутка. Pinia создаёт хранилище на каждый запрос.
```

```compare vue
provide('theme', theme); const theme = inject('theme');
=== react
<ThemeContext value={theme}>…</ThemeContext>; const theme = use(ThemeContext);
> Смысл один. При смене контекста React рисует всех читателей заново, Vue обновит только места, где тему показали.
=== angular
theme = inject(ThemeService).theme;
> Внедрение зависимостей в Angular основа всего: сервис с сигналом и есть хранилище.
```

```work
Ответ сервера это не состояние приложения
Список товаров с сервера не твой, это копия, и она стареет. Для таких данных берут TanStack Query или Pinia Colada: там кэш, обновление и повтор. В обычной Pinia остаётся то, что придумал сам человек: корзина, фильтры, тема. После такого разделения хранилище худеет вдвое.
```

## Что запомнить

- `provide` и `inject` передают данные мимо промежуточных компонентов.
- `ref` вне компонента общий для всех.
- В проекте общее состояние живёт в Pinia.
