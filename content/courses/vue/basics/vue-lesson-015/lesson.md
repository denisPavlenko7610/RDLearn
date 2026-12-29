# Загрузка данных

Сервер отвечает не сразу, а иногда не отвечает. У экрана должно найтись слово на каждый случай.

## Архив Горизонта

Кай вызывает маяк и слушает шум. «Они молчат или я не дождался?» Для диспетчера это две очень разные ночи.

## Всё состояние запроса рядом

```vue run
<script setup>
import {ref} from 'vue';
import {useRequest} from './useRequest.ts';

// Вместо сети: порт не отвечает, остальные отвечают через полсекунды.
const load = place => new Promise((done, fail) =>
    setTimeout(() => (place === 'Порт' ? fail(new Error('Порт не отвечает')) : done(place === 'Маяк' ? ['08:10', '08:40'] : [])), 500));

const place = ref('Маяк');
const {data, error, loading} = useRequest(place, load);
</script>

<template>
    <button v-for="name in ['Маяк', 'Порт', 'Архив']" :key="name" @click="place = name">{{ name }}</button>
    <h3>{{ place }}</h3>
    <p v-if="loading">⏳ Спрашиваю станцию…</p>
    <p v-else-if="error">⚠️ {{ error }}</p>
    <p v-else-if="!data.length">Рейсов нет.</p>
    <ul v-else><li v-for="time in data" :key="time">{{ time }}</li></ul>
</template>

// useRequest.ts
import {onWatcherCleanup, ref, watch, type Ref} from 'vue';

export function useRequest<K, T>(key: Ref<K>, load: (key: K) => Promise<T>) {
    const data = ref<T>();
    const error = ref('');
    const loading = ref(false);
    watch(key, now => {
        let current = true;
        onWatcherCleanup(() => (current = false));
        loading.value = true;
        error.value = '';
        load(now)
            .then(answer => current && (data.value = answer))
            .catch(problem => current && (error.value = problem.message))
            .finally(() => current && (loading.value = false));
    }, {immediate: true});
    return {data, error, loading};
}
```

Ветки в шаблоне идут по порядку: ждём, ошибка, пусто, данные. А флаг `current` не пускает опоздавший ответ: нажми «Маяк» и сразу «Архив».

```quiz vue-q-151
Зачем `{immediate: true}`?
- [x] Чтобы загрузить и при первом показе, а не только при смене места
- [ ] Чтобы запрос ушёл быстрее
- [ ] Чтобы `watch` ждал ответа
> Без него `watch` молчал бы до первого нажатия.
```

```order
Нажали «Порт», потом сразу «Архив».
1. Уходит запрос про порт
2. Очистка опускает флаг порта
3. Уходит запрос про архив
4. Отказ порта приходит и его отбрасывают
5. На экране архив
> Отбросить ответ и отменить запрос не одно и то же. Настоящий запрос ещё и отменяют через `AbortController`.
```

## Компонент, который ждёт сам

Vue разрешает писать `await` прямо в `<script setup>`. Такой компонент ждёт снаружи `<Suspense>`:

```vue run
<script setup>
import Menu from './Menu.vue';
</script>

<template>
    <Suspense>
        <Menu />
        <template #fallback><p>⏳ Повар пишет меню…</p></template>
    </Suspense>
</template>

<!-- Menu.vue -->
<script setup>
const dishes = await new Promise(done => setTimeout(() => done(['Суп', 'Какао']), 900));
</script>

<template><ul><li v-for="dish in dishes" :key="dish">{{ dish }}</li></ul></template>
```

`Suspense` во Vue всё ещё помечен как экспериментальный. На нём построен Nuxt, а в обычном приложении чаще берут готовую библиотеку запросов.

```compare vue
watch(place, load, {immediate: true});
=== react
useEffect(() => { let current = true; load(place).then(d => current && setData(d)); return () => { current = false; }; }, [place]);
> Защита от опоздавшего ответа нужна и там. Разница в том, где пишут очистку.
=== angular
trains = httpResource(() => `/trains/${this.place()}`);
> Готовый ресурс хранит данные, ошибку и ожидание, а прошлый запрос отменяет сам.
```

```work
Свой useRequest это учебный пример
В проекте берут TanStack Query, Pinia Colada или `useFetch` из Nuxt. Они помнят ответы, не шлют два одинаковых запроса, повторяют при ошибке и обновляют данные, когда человек вернулся на вкладку. Понимать, что внутри, полезно: тогда ясно, что означают их настройки.
```

## Что запомнить

- Четыре случая: ждём, ошибка, пусто, данные.
- Опоздавший ответ отбрасывают в очистке наблюдателя.
- В проекте запросы поручают библиотеке.
