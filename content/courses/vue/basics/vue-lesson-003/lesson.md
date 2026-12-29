# Пропсы: настройки компонента

Одинаковая карточка с одинаковым текстом нужна редко. Нужна одна форма и разные данные.

## Архив Горизонта

Тимур носит пять путевых листов, отличаются они только номером. «Можно мне один лист и пять номеров?»

## Передать и принять

```vue run
<script setup>
import RouteCard from './RouteCard.vue';
</script>

<template>
    <RouteCard name="Кольцевая" :minutes="12" />
    <RouteCard name="Порт" :minutes="35" slow />
</template>

<!-- RouteCard.vue -->
<script setup lang="ts">
const {name, minutes, slow = false} = defineProps<{
    name: string;
    minutes: number;
    slow?: boolean;
}>();
</script>

<template>
    <article>
        <strong>{{ name }}</strong>
        <p>{{ minutes }} мин {{ slow ? '🐢' : '⚡' }}</p>
    </article>
</template>
```

Здесь два файла: второй начинается со строки `<!-- RouteCard.vue -->`.

**`defineProps`** перечисляет, что компонент принимает. Знак вопроса значит «можно не передавать», а запасное значение пишут при разборе: `slow = false`.

Строку передают без двоеточия, а число, массив и логическое значение с двоеточием: `:minutes="12"`. Без него пришёл бы текст `"12"`.

```quiz vue-q-031
Написали `<RouteCard name="Порт" minutes="35" />`. Что не так?
- [x] `minutes` придёт строкой, и Vue предупредит об этом в консоли
- [ ] Всё верно
- [ ] Карточка не нарисуется
> `minutes + 5` дало бы `355`. Двоеточие превращает `35` в число.
```

## Данные текут вниз

Проп принадлежит родителю. Дочерний компонент его только читает.

```bug
В консоли предупреждение: «props are readonly». Какая строка виновата?
---
const props = defineProps<{minutes: number}>();
function delay() {
    props.minutes += 5; <-
}
> Число живёт у родителя, менять его должен он. Как попросить его об этом, будет в уроке про события.
```

```order
Собери путь данных от родителя к экрану.
1. const minutes = ref(12)
2. <RouteCard :minutes="minutes" />
3. defineProps<{minutes: number}>()
4. <p>{{ minutes }} мин</p>
> Родитель хранит, передаёт, ребёнок принимает и показывает.
```

```compare vue
const {name, slow = false} = defineProps<{name: string; slow?: boolean}>();
=== react
function RouteCard({name, slow = false}: {name: string; slow?: boolean}) {}
> В React пропсы это аргумент функции. Во Vue их разбор остаётся реактивным: Vue сам следит за `props.name`.
=== angular
name = input.required<string>(); slow = input(false);
> Каждый вход отдельный сигнал, и читают его вызовом: `name()`.
```

```work
Пропсы это договор
Когда компонентом пользуется вся команда, его пропсы меняют осторожно, как открытый API. Добавить необязательный легко, переименовать дорого. Поэтому пять похожих флагов `big`, `small`, `red` сразу заменяют одним: `size: 'big' | 'small'`. Невозможных сочетаний становится меньше.
```

## Что запомнить

- `defineProps` описывает, что принимает компонент.
- Число и логическое значение передают с двоеточием.
- Дочерний компонент пропсы не меняет.
