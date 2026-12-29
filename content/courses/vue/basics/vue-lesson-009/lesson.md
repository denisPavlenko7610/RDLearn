# Поля ввода и v-model

Поле показывает данные и меняет их. `v-model` держит эту связь в обе стороны одним словом.

## Архив Горизонта

Вера заводит читательские билеты: гость говорит, Вера пишет, потом перечитывает вслух. Ошибок всё равно две: в имени и в имени.

## Связь в обе стороны

```vue run
<script setup>
import {ref} from 'vue';

const form = ref({name: '', age: 20, genre: 'сказки', days: [], news: false});
</script>

<template>
    <p><label>Имя <input v-model.trim="form.name"></label></p>
    <p><label>Возраст <input type="number" v-model.number="form.age"></label></p>
    <p><label>Жанр
        <select v-model="form.genre"><option>сказки</option><option>карты</option></select>
    </label></p>
    <p>Дни:
        <label v-for="day in ['пн', 'ср', 'пт']" :key="day"><input type="checkbox" :value="day" v-model="form.days"> {{ day }} </label>
    </p>
    <label><input type="checkbox" v-model="form.news"> присылать новости</label>
    <pre>{{ form }}</pre>
</template>
```

Одна галочка даёт `true` или `false`. Несколько галочек с общим массивом собирают список. Vue сам понимает, что за поле перед ним.

Добавки: **`.trim`** срезает пробелы по краям, **`.number`** превращает текст в число, **`.lazy`** ждёт, пока из поля уйдут.

```pairs
Что окажется в данных?
<input v-model="x"> = Строка
<input v-model.number="x"> = Число, если текст похож на число
<input type="checkbox" v-model="x"> = true или false
Галочки с value и общим массивом = Массив выбранных значений
> Обычное поле всегда отдаёт строку, даже если в нём цифры. У `type="number"` Vue превращает её в число сам.
```

## Из чего он сделан

```vue run
<script setup>
import {ref} from 'vue';

const name = ref('Вера');
</script>

<template>
    <input v-model="name">
    <input :value="name" @input="name = $event.target.value">
    <p>Оба поля делают одно и то же: {{ name }}</p>
</template>
```

`v-model` это привязка `:value` и событие `@input` вместе.

## Проверить до отправки

```vue run
<script setup>
import {computed, ref} from 'vue';

const name = ref('');
const touched = ref(false);
const error = computed(() => (name.value.trim().length < 2 ? 'Имя короче двух букв' : ''));
const done = ref('');

function submit() {
    touched.value = true;
    if (!error.value) done.value = `Билет выдан: ${name.value}`;
}
</script>

<template>
    <form @submit.prevent="submit">
        <label>Имя <input v-model="name" :aria-invalid="touched && !!error" @blur="touched = true"></label>
        <p v-if="touched && error" role="alert" style="color: crimson">{{ error }}</p>
        <button>Выдать билет</button>
    </form>
    <p>{{ done }}</p>
</template>
```

Ошибка это `computed`: она всегда соответствует полю. А `touched` не даёт ругаться раньше, чем человек начал.

```quiz vue-q-091
Поле возраста без `type="number"` и без добавок. Ввели 20. Чему равно `age + 1`?
- [x] `'201'`
- [ ] `21`
- [ ] Ошибка
> Поле отдало строку `'20'`, а плюс со строкой склеивает.
```

```compare vue
<input v-model="name">
=== react
<input value={name} onChange={e => setName(e.target.value)} />
> React показывает обе половины связи явно. Короткой записи нет.
=== angular
<input [formField]="form.name">
> Поле связывают с моделью формы, и в ней же описаны проверки. Раньше писали `[(ngModel)]="name"`.
```

```work
Форму из двадцати полей не проверяют руками
Берут VeeValidate или FormKit, а правила описывают схемой Zod. Ту же схему использует сервер, поэтому правила не расходятся. И ещё: у каждого поля есть `label`, а у полей имени и почты `autocomplete`. Браузер заполнит форму сам, и человек скажет спасибо.
```

## Что запомнить

- `v-model` это `:value` и `@input` вместе.
- `.trim` и `.number` приводят ввод в порядок.
- Ошибка формы это `computed`, а не ещё один `ref`.
