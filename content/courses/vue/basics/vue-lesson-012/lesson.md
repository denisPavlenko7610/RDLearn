# Жизнь компонента и обновление экрана

Код в `<script setup>` выполняется, когда тегов ещё нет. А таймер продолжает тикать, когда их уже нет. Для этих двух минут и нужны хуки.

## Архив Горизонта

Иона уходит домой и забывает выключить радио. Утром ночные совы знают прогноз погоды лучше метеостанции.

## Появился и ушёл

```vue run
<script setup>
import {ref} from 'vue';
import Radio from './Radio.vue';

const inRoom = ref(true);
</script>

<template>
    <button @click="inRoom = !inRoom">{{ inRoom ? 'Уйти' : 'Вернуться' }}</button>
    <Radio v-if="inRoom" />
</template>

<!-- Radio.vue -->
<script setup>
import {onMounted, onUnmounted, ref} from 'vue';

const seconds = ref(0);
let timer;

onMounted(() => {
    console.log('радио включили');
    timer = setInterval(() => seconds.value++, 1000);
});
onUnmounted(() => {
    clearInterval(timer);
    console.log('радио выключили');
});
</script>

<template>
    <p>📻 играет {{ seconds }} с</p>
</template>
```

**`onMounted`** вызывается, когда теги уже на странице. **`onUnmounted`** вызывается, когда их убрали. Всё, что включили в первом, выключают во втором: таймер, подписку, карту.

## Дотянуться до тега

```vue run
<script setup>
import {onMounted, useTemplateRef} from 'vue';

const search = useTemplateRef('search');

onMounted(() => search.value.focus());
</script>

<template>
    <input ref="search" placeholder="Курсор уже здесь">
    <button @click="search.focus()">Вернуть курсор</button>
</template>
```

`ref="search"` помечает тег, **`useTemplateRef('search')`** достаёт его. До появления на странице там `null`.

## Экран обновляется не сразу

Меняешь данные три раза подряд — Vue рисует один раз, чуть позже. Поэтому сразу после изменения на странице ещё старое.

```vue run
<script setup>
import {nextTick, ref, useTemplateRef} from 'vue';

const count = ref(0);
const text = useTemplateRef('text');

async function add() {
    count.value++;
    console.log('сразу на экране:', text.value.textContent);
    await nextTick();
    console.log('после nextTick:', text.value.textContent);
}
</script>

<template>
    <p ref="text">{{ count }}</p>
    <button @click="add">Прибавить</button>
</template>
```

**`nextTick`** возвращает промис: он выполнится, когда экран догонит данные.

```order
Нажали кнопку, которая дважды меняет count.
1. count становится 1
2. count становится 2
3. Функция закончилась
4. Vue обновляет страницу один раз
5. Срабатывает код после await nextTick()
> Числа 1 никто на экране не увидит, и это хорошо: лишней работы нет.
```

```quiz vue-q-121
Новое сообщение добавили в чат, нужно прокрутить вниз. Когда?
- [x] После `await nextTick()`
- [ ] Сразу после `push`
- [ ] В `onUnmounted`
> Сразу после `push` новой строки ещё нет на странице, и прокрутка остановится на прошлой.
```

```compare vue
onMounted(start); onUnmounted(stop);
=== react
useEffect(() => { start(); return stop; }, []);
> В React включение и выключение пишут рядом в одном эффекте. Во Vue это два хука.
=== angular
constructor() { afterNextRender(start); inject(DestroyRef).onDestroy(stop); }
> Роль та же. В старом коде это методы `ngAfterViewInit` и `ngOnDestroy`.
```

```work
Забытая очистка это утечка памяти
Открыли и закрыли страницу десять раз, а десять таймеров работают. Приложение тяжелеет к вечеру, и утром это «не воспроизводится». Проверяют просто: открывают и закрывают экран несколько раз и смотрят в консоль или во вкладку Memory. Подписки из VueUse, например `useEventListener`, убирают за собой сами.
```

## Что запомнить

- `onMounted`: теги есть. `onUnmounted`: пора выключить.
- `useTemplateRef` достаёт тег по метке.
- После изменения данных экран обновится чуть позже, дождись `nextTick`.
