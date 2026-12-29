# Вычисляемые значения

Сумму заказа не хранят, её считают. Во Vue для этого есть значение, которое пересчитывает себя само.

## Архив Горизонта

Марк ведёт смету: цены в одной тетради, итог в другой. Цены меняются каждый день, итог Марк помнит с марта.

## Значение с формулой

```vue run
<script setup>
import {computed, ref} from 'vue';

const price = ref(120);
const count = ref(3);
const total = computed(() => price.value * count.value);
const sale = computed(() => (total.value > 500 ? total.value * 0.9 : total.value));
</script>

<template>
    <p>{{ price }} × <input type="number" v-model.number="count" min="1"></p>
    <p>Всего {{ total }}, со скидкой {{ sale }}</p>
</template>
```

**`computed`** принимает функцию и возвращает `ref` только для чтения. Список зависимостей писать не нужно: Vue запоминает, что функция прочитала. Одно вычисление можно строить на другом.

## Память

Функция в шаблоне считает каждый раз, когда компонент обновляется. `computed` помнит ответ, пока его источники прежние.

```vue run
<script setup>
import {computed, ref} from 'vue';

const people = ref(['Кай', 'Мира', 'Рен']);
const clicks = ref(0);

const byComputed = computed(() => {
    console.log('computed считает');
    return people.value.toSorted().join(', ');
});
function byFunction() {
    console.log('функция считает');
    return people.value.toSorted().join(', ');
}
</script>

<template>
    <p>{{ byComputed }}</p>
    <p>{{ byFunction() }}</p>
    <button @click="clicks++">Посторонняя кнопка: {{ clicks }}</button>
    <button @click="people.push('Ада')">Добавить Аду</button>
</template>
```

```quiz vue-q-071
Нажали постороннюю кнопку. Кто посчитает заново?
- [x] Только функция
- [ ] Только `computed`
- [ ] Оба
> Список людей не менялся, поэтому `computed` вернул готовый ответ.
```

```bug
Компонент работает, но порядок в исходном списке портится. Где ошибка?
---
const sorted = computed(() => {
    return people.value.sort(); <-
});
> `sort` меняет сам массив. Внутри `computed` ничего не меняют: нужен `toSorted()` или копия.
```

```fill vue-q-072
Имя целиком из двух полей.
---
const full = [[computed|ref|watch]](() => `${first.value} ${last.value}`);
> `ref` сохранил бы имя один раз. `watch` пришлось бы сочетать ещё с одним `ref`.
```

```compare vue
const total = computed(() => price.value * count.value);
=== react
const total = price * count;
> Компонент React и так вызывается заново, поэтому формулу пишут обычной строкой. Для тяжёлых есть `useMemo`.
=== angular
total = computed(() => this.price() * this.count());
> Имя и смысл те же. Зависимости Angular тоже находит сам.
```

```work
Отфильтрованный список это всегда computed
Поиск, сортировка, итог, «есть ли ошибки в форме», «можно ли отправить»: всё это вычисления. Если рядом с данными завели второй `ref` и обновляют его руками, однажды кто-то забудет. Такую пару первой замечают на ревью.
```

## Что запомнить

- `computed` пересчитывается сам и помнит ответ.
- Внутри только считают, ничего не меняют.
- Если значение можно получить из другого, не храни его.
