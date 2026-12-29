# Проект: доска дежурств

Соберём всё вместе: доску дежурств. Она добавляет, отмечает, фильтрует и помнит после закрытия.

## Архив Горизонта

Мира спрашивает: «Кто дежурит у шлюза?» Трое отвечают «не я». У шлюза действительно никого.

## Разложить по полкам

Начни не с разметки, а с вопросов.

1. **Что хранить?** Список дел и выбранный фильтр.
2. **Что вычислять?** Видимые дела и число оставшихся.
3. **Где правила?** В одном файле, `duties.ts`. Компоненты только показывают и просят.

```vue run
<script setup>
import {ref} from 'vue';
import DutyRow from './DutyRow.vue';
import {add, filter, left, remove, toggle, visible} from './duties.ts';

const text = ref('');

function submit() {
    add(text.value);
    text.value = '';
}
</script>

<template>
    <h2>Дежурства: осталось {{ left }}</h2>
    <form @submit.prevent="submit">
        <input v-model="text" placeholder="Что поручить?"> <button>Добавить</button>
    </form>
    <label v-for="name in ['все', 'ждут', 'готовы']" :key="name">
        <input type="radio" :value="name" v-model="filter"> {{ name }}&nbsp;
    </label>
    <TransitionGroup name="row" tag="ul">
        <DutyRow v-for="duty in visible" :key="duty.id" :duty="duty" @toggle="toggle(duty.id)" @remove="remove(duty.id)" />
    </TransitionGroup>
    <p v-if="!visible.length">Здесь пусто. Можно смотреть на звёзды.</p>
</template>

<style>
.row-enter-active, .row-leave-active { transition: all 0.25s; }
.row-enter-from, .row-leave-to { opacity: 0; transform: translateX(-16px); }
</style>

<!-- DutyRow.vue -->
<script setup lang="ts">
import type {Duty} from './duties.ts';

defineProps<{duty: Duty}>();
defineEmits<{toggle: []; remove: []}>();
</script>

<template>
    <li>
        <label><input type="checkbox" :checked="duty.done" @change="$emit('toggle')"> <component :is="duty.done ? 's' : 'span'">{{ duty.text }}</component></label>
        <button :aria-label="`Удалить: ${duty.text}`" @click="$emit('remove')">✕</button>
    </li>
</template>

// duties.ts
import {computed, ref, watch} from 'vue';

export interface Duty { id: number; text: string; done: boolean }

const duties = ref<Duty[]>(JSON.parse(localStorage.getItem('duties') ?? '[]'));
watch(duties, list => localStorage.setItem('duties', JSON.stringify(list)), {deep: true});

export const filter = ref<'все' | 'ждут' | 'готовы'>('все');
export const left = computed(() => duties.value.filter(duty => !duty.done).length);
export const visible = computed(() =>
    duties.value.filter(duty => filter.value === 'все' || (filter.value === 'готовы') === duty.done),
);

export function add(text: string) {
    if (text.trim()) duties.value.push({id: Date.now(), text: text.trim(), done: false});
}
export function toggle(id: number) {
    const duty = duties.value.find(item => item.id === id);
    if (duty) duty.done = !duty.done;
}
export function remove(id: number) {
    duties.value = duties.value.filter(item => item.id !== id);
}
```

`{deep: true}` просит `watch` замечать и то, что меняется внутри дел. Без него галочка не сохранилась бы.

```pairs
Где искать причину?
Галочка не сохраняется = watch без deep
Удалилось не то дело = Условие в filter
Счётчик отстаёт = Число хранят вместо computed
Строки прыгают при удалении = Ключом взяли index
> Почти каждая ошибка на такой доске это одна из четырёх.
```

```quiz vue-q-181
Доску просят открыть с телефона и видеть то же самое. Что менять?
- [x] Только `duties.ts`: вместо `localStorage` обращаться к серверу
- [ ] Все компоненты
- [ ] `DutyRow`, потому что в нём галочка
> Компоненты просят «отметь», а как это хранится, знает один файл.
```

```compare vue
export const left = computed(() => duties.value.filter(d => !d.done).length);
=== react
const left = duties.filter(d => !d.done).length;
> В проекте React те же три вопроса и тот же ответ: хранить мало, вычислять остальное, правила держать вместе.
=== angular
left = computed(() => this.duties().filter(d => !d.done).length);
> Здесь это был бы сервис с сигналами. Мысль не меняется, меняются слова.
```

```work
Что добавит настоящий проект
Маршруты (Vue Router), хранилище (Pinia), запросы (Pinia Colada или TanStack Query), проверки (Vitest, Playwright), линтер и строгий TypeScript через `vue-tsc`. Если страницы должны находиться в поиске или быстро открываться, берут Nuxt: он рисует их на сервере и приносит почти всё это сразу.
```

## Что запомнить

- Сначала данные и правила, потом разметка.
- Компоненты показывают и просят, правила живут в отдельном файле.
- Хранилище легко сменить, если о нём знает один файл.
