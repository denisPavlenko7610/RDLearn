# Наблюдатели

`computed` возвращает значение. А если нужно не значение, а поступок: сохранить, запросить, записать?

## Архив Горизонта

Иона пишет заметки о ночных совах, а сохраняет их по памяти. Последняя пропала вместе со светом. Сова осталась, вывод о ней нет.

## watch: следи за этим

```vue run
<script setup>
import {ref, watch} from 'vue';

const note = ref(localStorage.getItem('note') ?? '');
const saves = ref(0);

watch(note, (now, before) => {
    localStorage.setItem('note', now);
    saves.value++;
    console.log(`было ${before.length} букв, стало ${now.length}`);
});
</script>

<template>
    <textarea v-model="note" rows="3" placeholder="Сова прилетела в 23:10…"></textarea>
    <p>Сохранений: {{ saves }}</p>
</template>
```

**`watch`** берёт источник и функцию. Функция получает новое и старое значение и вызывается **после** изменения, а не при запуске. Нужно и сразу тоже: добавь `{immediate: true}`.

За полем объекта следят через функцию: `watch(() => user.value.id, ...)`.

## watchEffect: следи за всем, что прочитал

```vue run
<script setup>
import {ref, watchEffect} from 'vue';

const topic = ref('совы');
const page = ref(1);

watchEffect(() => {
    console.log(`Загружаю «${topic.value}», страница ${page.value}`);
});
</script>

<template>
    <button @click="topic = 'маяки'">Маяки</button>
    <button @click="page++">Страница {{ page }}</button>
    <button @click="topic = 'совы'; page = 1">Всё сразу</button>
</template>
```

Он запускается сразу и сам замечает, что прочитал. Нажми «Всё сразу»: изменилось два значения, а строка одна. Vue собирает изменения и запускает наблюдателя **один раз**.

```pairs
Что подойдёт?
Итог корзины из цен = computed
Записать, что было и что стало = watch
Подписать только текст в шаблоне = Ничего, хватит `{{ }}`
Загрузить по теме и странице сразу = watchEffect
> Сначала спроси: мне нужно значение или действие? Для значения всегда `computed`.
```

## Отменить старое

Набираешь в поиске «ма», потом «маяк». Первый ответ может прийти вторым. `onWatcherCleanup` вызывают внутри наблюдателя: функция сработает перед следующим запуском.

```bug
На экране ответ на прошлый запрос. Чего не хватает?
---
watch(query, async text => {
    const result = await search(text);
    found.value = result; <-
});
> Опоздавший ответ затирает свежий. Перед записью проверяют флаг, который опустила очистка, или отменяют запрос через `AbortController`.
```

```quiz vue-q-081
Нужно показать число букв в заметке. Что взять?
- [x] `computed(() => note.value.length)`
- [ ] `watch(note, ...)` и отдельный `ref`
- [ ] `watchEffect` и отдельный `ref`
> Число букв получается из заметки, второй `ref` рано или поздно отстанет.
```

```compare vue
watch(note, now => localStorage.setItem('note', now));
=== react
useEffect(() => { localStorage.setItem('note', note); }, [note]);
> Эффект React срабатывает и при первом показе, `watch` нет. Зависимости в React перечисляют руками.
=== angular
effect(() => localStorage.setItem('note', this.note()));
> `effect` похож на `watchEffect`: запускается сразу и сам находит сигналы.
```

```work
Поиск ждёт, пока человек допечатает
Запрос на каждую букву это восемь запросов на слово «расписание». Поэтому наблюдатель ставит таймер на 300 мс, а очистка его снимает: запрос уходит, только когда человек остановился. Приём называют debounce, готовый лежит в VueUse под именем `watchDebounced`.
```

## Что запомнить

- `watch` это поступок в ответ на изменение, `computed` это значение.
- `watchEffect` запускается сразу и сам находит зависимости.
- Опоздавшую работу отменяют в `onWatcherCleanup`.
