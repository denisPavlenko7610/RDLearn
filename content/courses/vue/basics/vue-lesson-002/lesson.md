# Привязать атрибут, класс и стиль

Скобки `{{ }}` работают только в тексте. Для адреса картинки, выключенной кнопки или цвета нужна привязка.

## Архив Горизонта

Дельта красит лампы состояния вручную: зелёная, красная, снова зелёная. «Лампа и так знает, что насос стоит. Почему она спрашивает меня?»

## Двоеточие перед атрибутом

```vue run
<script setup>
import {ref} from 'vue';

const running = ref(true);
const hint = ref('Насос второго яруса');
</script>

<template>
    <p :title="hint">Наведи на меня курсор</p>
    <button :disabled="running">Починить</button>
    <button @click="running = !running">{{ running ? 'Остановить' : 'Запустить' }}</button>
</template>
```

Без двоеточия в атрибуте лежит **текст**. С двоеточием лежит **выражение**: `:title="hint"` возьмёт значение переменной. Полная запись `v-bind:title`, но её почти никто не пишет.

```pairs
Что получит браузер?
title="hint" = Слово hint как есть
:title="hint" = Значение переменной hint
:disabled="false" = Атрибута disabled не будет
@click="stop" = Вызов stop при нажатии
> Двоеточие для данных, собачка для событий.
```

## Классы и стили

Класс обычно зависит от условия. Для этого есть особая форма: объект, где имя класса слева, а условие справа.

```vue run
<script setup>
import {ref} from 'vue';

const heat = ref(40);
</script>

<template>
    <input type="range" v-model.number="heat" max="100">
    <p class="lamp" :class="{hot: heat > 70, cold: heat < 20}">{{ heat }} °C</p>
    <div class="bar" :style="{width: heat + '%'}"></div>
</template>

<style scoped>
.lamp { padding: 8px 12px; border-radius: 8px; background: lavender; }
.hot { background: tomato; color: white; }
.cold { background: lightskyblue; }
.bar { height: 12px; border-radius: 6px; background: orange; }
</style>
```

Обычный `class` и `:class` живут вместе: первый стоит всегда, второй добавляется. В `:style` ключи пишут как в JavaScript: `backgroundColor`.

```fill vue-q-021
Кнопка выключена, пока поле пустое.
---
<button [[:disabled|disabled|{{disabled}}]]="text === ''">Отправить</button>
> Без двоеточия условие стало бы простым текстом, а любой непустой `disabled` выключает кнопку навсегда.
```

```quiz vue-q-022
`:class="{big: size > 5}"`, а рядом обычный `class="card"`. Какие классы у тега при `size = 7`?
- [x] `card` и `big`
- [ ] Только `big`, второй заменил первый
- [ ] Только `card`
> Vue складывает оба атрибута. При `size = 3` остался бы один `card`.
```

```bug
Картинка не грузится, а в адресе видны скобки. Почему?
---
<h3>{{ title }}</h3>
<img src="{{ photo }}" alt=""> <-
> Скобки в атрибутах не работают. Нужно `:src="photo"`.
```

```compare vue
<p :class="{hot: heat > 70}" :style="{width: heat + '%'}">…</p>
=== react
<p className={heat > 70 ? 'hot' : ''} style={{width: heat + '%'}}>…</p>
> В React всё это выражения JavaScript, особой формы для классов нет: берут библиотеку `clsx`.
=== angular
<p [class.hot]="heat() > 70" [style.width.%]="heat()">…</p>
> Квадратные скобки играют роль двоеточия, а единицу измерения пишут прямо в имени.
```

```work
Цвет не единственный знак
Красную лампу не увидит каждый двенадцатый мужчина: столько людей хуже различают красный и зелёный. Поэтому к цвету добавляют текст или значок. И состояние кнопки дублируют атрибутом `:aria-pressed`, чтобы его услышал экранный диктор.
```

## Что запомнить

- `:атрибут` берёт значение из данных.
- `:class` принимает объект «имя: условие».
- Скобки `{{ }}` только для текста.
