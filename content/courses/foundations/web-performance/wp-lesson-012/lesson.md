# Как звучит твоя страница

Человек, который не видит экран, слушает страницу. **Программа чтения** идёт по элементам и говорит, что это и как называется: «Заказать, кнопка». Если имени нет, она скажет просто «кнопка». Угадай, какая.

## Архив Горизонта

Сэм повесил меню из одних картинок. Гость с закрытыми глазами спросил, что там. «Картинка, картинка, картинка, кнопка», — честно прочитал робот. Гость заказал кнопку. Сэм её сварил.

## Послушай сам

Вот маленькая программа чтения. Она говорит то же, что услышит человек. Поправь код и нажми «Прочитать» снова:

```html run
<main>
    <img src="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='30' height='30'><circle cx='15' cy='15' r='14' fill='brown'/></svg>" alt="Кружка какао">
    <button>🗑</button>
    <button aria-label="Удалить заказ">🗑</button>
    <input placeholder="Имя">
    <label>Телефон <input></label>
</main>
<button id="read">Прочитать</button>
<ol id="speech"></ol>

<script type="module">
    const kinds = {IMG: 'картинка', BUTTON: 'кнопка', INPUT: 'поле'};

    function getName(element) {
        return element.getAttribute('aria-label')
            ?? element.getAttribute('alt')
            ?? (element.labels?.[0]?.textContent.trim() || element.textContent.trim() || 'без имени');
    }

    document.querySelector('#read').onclick = () => {
        const items = [...document.querySelectorAll('main img, main button, main input')];
        document.querySelector('#speech').replaceChildren(...items.map(element =>
            Object.assign(document.createElement('li'), {textContent: `${getName(element)}, ${kinds[element.tagName]}`})));
    };
</script>
```

Первая корзина звучит как «мусорное ведро» или вовсе никак: значок не слово. Подсказка в поле (`placeholder`) исчезает при вводе, именем её считать нельзя.

## Откуда берётся имя

```pairs wp-q-121
Чем назвать
картинка = alt
поле ввода = <label>
кнопка со словом = её текст
кнопка со значком = aria-label
> Сначала обычный HTML, и только потом `aria-label`.
```

Для картинки спроси себя: что пропадёт, если её убрать? Это и есть `alt`. Картинка ради красоты получает **пустой `alt=""`**, и её пропустят. А если атрибута нет вовсе, прочитают имя файла: «IMG underscore 4031 final final 2».

```quiz wp-q-122
Какой `alt` у фото кружки рядом с подписью «Какао, 40 грн»?
- [x] `alt=""`, подпись уже всё сказала
- [ ] `alt="Картинка кружки какао на столе у окна"`
- [ ] Никакого, атрибут не нужен
> Повтор утомляет. Представь, что каждое блюдо в меню называют дважды.
```

## Новости вслух

Страница изменилась, а человек этого не видит. Пометь место, где появляются сообщения:

```html
<p role="status"></p>
<p role="alert"></p>
```

**`role="status"`** дочитает фразу и скажет. **`role="alert"`** перебьёт сразу, это для настоящих ошибок. Блок должен быть на странице заранее, а текст в него кладут потом.

```bug wp-q-123
Поле с ошибкой покраснело, но программа чтения молчит. Чего не хватает?
---
input.classList.add('red'); <-
error.textContent = 'Телефон без цифр не звонит';
> Цвет слышно плохо. Полю нужны `aria-invalid="true"` и `aria-describedby="phone-error"`: тогда ошибку прочитают вместе с полем.
```

**ARIA** это атрибуты `role` и `aria-*`. Они меняют только то, что слышно, а не то, что работает. Первое правило ARIA гласит: есть подходящий тег, бери тег.

```compare react
const id = useId();
<label htmlFor={id}>Телефон</label><input id={id} aria-invalid={!!error} aria-describedby={`${id}-error`} />
=== angular
<input [attr.aria-invalid]="phone.invalid()" aria-describedby="phone-error">
> Для сообщений вслух есть служба `LiveAnnouncer` из CDK.
=== vue
<input :id="id" :aria-invalid="Boolean(error)" :aria-describedby="`${id}-error`">
> `useId()` есть и здесь, с версии 3.5.
```

```work
Включи её хоть раз
В Windows бесплатно ставят NVDA, на Mac уже есть VoiceOver (Cmd+F5), на Android TalkBack. Закрой глаза и попробуй купить что-нибудь на своём сайте. Десять минут объяснят больше, чем десять статей. А в DevTools на вкладке Accessibility видно имя и роль любого элемента.
```

## Что запомнить

- У каждой кнопки, поля и картинки есть имя.
- Красивое без смысла получает `alt=""`.
- Сообщения кладут в `role="status"`, ошибки в `role="alert"`.
