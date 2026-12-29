# Состояния и переходы

Навёл мышь, кнопка чуть посветлела. Нажал, она утонула. Мелочь, но без неё непонятно, живая страница или картинка.

## Архив Горизонта

Сэм протирает звонок на стойке. «Люди жмут дважды. Не потому, что злятся. Просто первый раз он не ответил ни звуком, ни светом».

## Навёл, выбрал, нажал

```html run
<style>
    button {
        padding: 12px 24px;
        border: 0;
        border-radius: 8px;
        background: slateblue;
        color: white;
        font-size: 18px;
        transition: [[background 0.2s, transform 0.2s|none|all 2s]];
    }
    button:hover { background: mediumpurple; }
    button:focus-visible { outline: 3px solid gold; outline-offset: 2px; }
    button:active { transform: translateY(2px); }
</style>
<button>Позвать Сэма</button>
```

- `:hover` пока курсор над элементом. На телефоне курсора нет.
- `:focus-visible` когда до элемента дошли с клавиатуры. Нажми Tab.
- `:active` пока держат кнопку.
- `transition` превращает скачок в плавное движение: что меняется и за сколько.

```pairs
Какое состояние?
Курсор над ссылкой = :hover
До поля дошли клавишей Tab = :focus-visible
Галочка поставлена = :checked
Кнопку нельзя нажать = :disabled
> Состояние пишут сразу после селектора, без пробела.
```

```bug
Пользователь с клавиатурой не видит, где он находится. Какую строку убрать?
---
a { color: teal; }
a:hover { color: coral; }
a:focus { outline: none; } <-
> Обводку прячут «для красоты», а вместе с ней прячут страницу от тех, кто без мыши. Можно изменить, нельзя убрать.
```

## Выбор без скриптов

Селектор `+` берёт следующего соседа, а `:has()` смотрит внутрь:

```html run
<style>
    label { display: block; padding: 12px; margin: 6px 0; border: 2px solid silver; border-radius: 8px; }
    label:has(:checked) { border-color: seagreen; background: honeydew; }
</style>
<label><input type="radio" name="drink" checked> Какао</label>
<label><input type="radio" name="drink"> Чай</label>
```

Раньше для такой рамки писали скрипт. Теперь родитель сам видит, что внутри него выбрано.

```quiz html-q-181
Что лучше двигать в переходе, чтобы страница не подтормаживала?
- [x] `transform` и `opacity`
- [ ] `width` и `height`
- [ ] `margin` и `top`
> От ширины и отступов браузер каждый кадр заново считает места всех соседей. Сдвиг и прозрачность никого не трогают.
```

```work
Сколько длится «сразу»
Отклик на нажатие укладывают в 100–200 миллисекунд, появление окна в 200–300. Дольше человек уже ждёт. А тем, кого движение укачивает, система передаёт настройку, и её уважают: внутри `@media (prefers-reduced-motion: reduce)` движение выключают.
```

## Что запомнить

- `:hover`, `:focus-visible`, `:active`, `:disabled` описывают состояния.
- `transition: свойство время` делает смену плавной.
- Обводку фокуса не убирают, а делают красивой.
