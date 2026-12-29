# Проверить и ускорить

Компонент готов. Осталось два вопроса: работает ли он завтра, после чужих правок, и не тормозит ли он.

## Архив Горизонта

Вера проверяет замки после каждого ремонта. «Плотник говорит, что замок не трогал. Замок говорит другое».

## Проверка в три шага

Подготовь, сделай, сверь. В проекте это **Vitest** и **Testing Library**:

```ts
test('добавляет запись', async () => {
    render(Journal);
    await userEvent.type(screen.getByLabelText('Запись'), 'Смена принята');
    await userEvent.click(screen.getByRole('button', {name: 'Записать'}));
    expect(screen.getByRole('listitem')).toHaveTextContent('Смена принята');
});
```

Composable проверяют ещё проще: это функция, экран ей не нужен.

```vue run
<script setup>
import {ref} from 'vue';
import {useSteps} from './useSteps.ts';

const report = ref([]);

function check(name, passed) {
    report.value.push(`${passed ? '✓' : '✗'} ${name}`);
}

function run() {
    report.value = [];
    const {steps, step, done} = useSteps(2);
    check('начинаем с нуля', steps.value === 0);
    step();
    check('шаг прибавился', steps.value === 1);
    step();
    step();
    check('дальше предела не идём', steps.value === 2);
    check('дошли', done.value);
}
</script>

<template>
    <button @click="run">Запустить проверки</button>
    <p v-for="line in report" :key="line">{{ line }}</p>
</template>

// useSteps.ts
import {computed, ref} from 'vue';

export function useSteps(limit: number) {
    const steps = ref(0);
    const done = computed(() => steps.value >= limit);
    const step = () => { if (steps.value <= limit) steps.value++; };
    return {steps, step, done};
}
```

Одна проверка красная. Найди в `useSteps` лишний знак, исправь и запусти снова.

```quiz vue-q-171
Что проверка компонента не должна трогать?
- [x] Его внутренние `ref` и имена функций
- [ ] Текст на экране
- [ ] Отправленные события
> Внутренности меняют при каждой правке. Экран и события это договор, его и проверяют.
```

## Что Vue обновляет

Компонент обновляется, если изменилось то, что он **прочитал**. Соседи и дети без новых пропсов не тронуты.

```vue run
<script setup>
import {onUpdated, ref} from 'vue';
import Quiet from './Quiet.vue';

const text = ref('');
const places = ['Маяк', 'Порт'];
onUpdated(() => console.log('обновился App'));
</script>

<template>
    <input v-model="text" placeholder="печатай и смотри в консоль">
    <p>{{ text }}</p>
    <Quiet :places="places" />
</template>

<!-- Quiet.vue -->
<script setup>
import {onUpdated} from 'vue';

defineProps(['places']);
onUpdated(() => console.log('обновился Quiet'));
</script>

<template><p>Мест: {{ places.length }}</p></template>
```

`Quiet` молчит без всяких подсказок. А вот `:places="['Маяк', 'Порт']"` прямо в шаблоне тоже безопасно: Vue ещё при сборке видит, что список постоянный. А вот `:place="{name: text}"` каждый раз новый объект, и ребёнок обновится.

```pairs
Что лечит медленную страницу?
Десять тысяч строк в списке = Рисовать только видимые
Огромный объект, который не меняют по частям = shallowRef
Тяжёлый расчёт в шаблоне = computed
Большая страница, которую открывают редко = Загрузить её код лениво
> И только после замера: вкладка Performance и Vue DevTools покажут, кто виноват.
```

```compare vue
render(Journal); await userEvent.click(screen.getByRole('button'));
=== react
render(<Journal />); await userEvent.click(screen.getByRole('button'));
> Проверки почти одинаковы. А вот дети в React рисуются вместе с родителем, и для этого там `memo` и компилятор.
=== angular
await render(Journal); await userEvent.click(screen.getByRole('button'));
> Angular с сигналами, как и Vue, знает, какой компонент прочитал изменившееся.
```

```work
Проверяют не всё подряд
Сначала правила, за которыми деньги и данные: расчёт цены, права, отправка формы. Потом то, что уже ломалось: каждая найденная ошибка получает свою проверку. Цвет кнопки проверять незачем. Несколько главных путей целиком проходят в настоящем браузере через Playwright. А скорость растёт и сама: в Vue 3.6 появляется режим Vapor, где шаблон собирается без виртуального DOM.
```

## Что запомнить

- Проверяй экран и события, а не внутренности.
- Vue обновляет тех, кто прочитал изменившееся.
- Сначала замер, потом ускорение.
