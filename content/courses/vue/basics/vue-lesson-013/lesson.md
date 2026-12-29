# Composables: своя логика в одной функции

Одинаковый кусок с `ref` и `onMounted` появился в третьем компоненте. Пора дать ему имя.

## Архив Горизонта

В цехе три автомата, и в каждом свой самодельный таймер. Спешат все по-разному. Рен собирает один и вешает на стену.

## Функция с памятью

```vue run
<script setup>
import {useCountdown} from './useCountdown.ts';

const tea = useCountdown(5);
const kiln = useCountdown(12);
</script>

<template>
    <p>🍵 Чай: {{ tea.left }} <button @click="tea.start">Заварить</button></p>
    <p>🔥 Печь: {{ kiln.left }} <button @click="kiln.start">Разжечь</button></p>
</template>

// useCountdown.ts
import {onUnmounted, reactive, ref} from 'vue';

export function useCountdown(seconds: number) {
    const left = ref(seconds);
    let timer: number | undefined;

    function start() {
        clearInterval(timer);
        left.value = seconds;
        timer = setInterval(() => (left.value > 0 ? left.value-- : clearInterval(timer)), 1000);
    }
    onUnmounted(() => clearInterval(timer));

    return reactive({left, start});
}
```

**Composable** это обычная функция, которая пользуется возможностями Vue. Имя начинают с `use`. Каждый вызов создаёт своё состояние, поэтому чай и печь друг другу не мешают.

Хук `onUnmounted` внутри привяжется к тому компоненту, который вызвал функцию. Компонент даже не знает, что за ним убирают.

```pairs
Что куда вынести?
Одинаковая разметка = В компонент
Одинаковая логика с ref и хуками = В composable
Одинаковый расчёт без Vue = В обычную функцию
Данные, общие для всей страницы = В хранилище
> Composable делит между компонентами логику, а не сами данные.
```

## Что возвращать

Обычно возвращают объект из `ref`: `return {x, y}`. Его можно разобрать, и связь не порвётся: `const {x, y} = useMouse()`.

```vue run
<script setup>
import {useMouse} from './useMouse.ts';

const {x, y} = useMouse();
</script>

<template>
    <div style="height: 180px">Мышь: {{ x }}, {{ y }}</div>
</template>

// useMouse.ts
import {onMounted, onUnmounted, ref} from 'vue';

export function useMouse() {
    const x = ref(0);
    const y = ref(0);
    const move = (event: MouseEvent) => {
        x.value = event.clientX;
        y.value = event.clientY;
    };
    onMounted(() => window.addEventListener('mousemove', move));
    onUnmounted(() => window.removeEventListener('mousemove', move));
    return {x, y};
}
```

```bug
Хук не срабатывает, а в консоли предупреждение. Какая строка?
---
<script setup>
async function open() {
    const {x} = useMouse(); <-
}
</script>
> `onMounted` внутри ищет компонент, который сейчас настраивается. Вызывать composable нужно сразу в `<script setup>`, а не по нажатию.
```

```quiz vue-q-131
Два компонента вызвали `useCountdown(10)`. Сколько отсчётов?
- [x] Два, каждый со своим числом
- [ ] Один общий
- [ ] Зависит от порядка вызова
> Состояние создаётся внутри функции. Если объявить `ref` снаружи неё, он станет общим для всех.
```

```compare vue
export function useCountdown(seconds) { const left = ref(seconds); return {left}; }
=== react
export function useCountdown(seconds) { const [left, setLeft] = useState(seconds); return {left}; }
> Свой хук React вызывается при каждом рендере, поэтому у него строгие правила. Composable вызывается один раз.
=== angular
@Injectable() class Countdown { left = signal(10); }
> В Angular логику выносят в сервис и получают через `inject`.
```

```work
Половина уже написана
VueUse собрал больше двухсот таких функций: размер окна, буфер обмена, тёмная тема, хранилище, отсчёт. Перед своим `useLocalStorage` загляни туда. Свои оставляют для правил именно этого проекта: `useCart`, `usePermissions`.
```

## Что запомнить

- Composable это функция `use…` с `ref` и хуками внутри.
- Каждый вызов получает своё состояние.
- Вызывают её сразу в `<script setup>`.
