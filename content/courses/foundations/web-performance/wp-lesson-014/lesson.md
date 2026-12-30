# Окно, из которого можно выйти

Всплывающее окно кажется простым: блок посередине. Но оно обязано забрать фокус, не выпускать его, закрыться по Escape и вернуть человека туда, где он был. Браузер всё это умеет. Надо только попросить.

## Архив Горизонта

Арсен сделал дверь, в которую легко войти. Про выход забыл. Комната стала самым посещаемым местом станции: никто не смог уйти. Чай им носят через окошко.

## Готовый dialog

Открой окно, походи клавишей Tab, нажми Escape:

```html run
<button id="open">Удалить вагон</button>
<p id="out" role="status"></p>

<dialog aria-labelledby="title">
    <h2 id="title">Точно удалить?</h2>
    <p>Вагон номер 7 исчезнет вместе с чаем.</p>
    <form method="dialog">
        <button value="no" autofocus>Оставить</button>
        <button value="yes">Удалить</button>
    </form>
</dialog>
<style>dialog::backdrop { background: rgb(0 0 0 / 60%); }</style>

<script type="module">
    const dialog = document.querySelector('dialog');
    document.querySelector('#open').onclick = () => dialog.showModal();
    dialog.onclose = () => {
        document.querySelector('#out').textContent = dialog.returnValue === 'yes' ? 'Вагон уехал' : 'Вагон цел';
    };
</script>
```

Что сделал **`showModal()`** сам:

- поставил окно поверх всего и затемнил остальное;
- увёл фокус внутрь и не выпускает к странице под окном;
- закрывает по Escape;
- вернул фокус на кнопку, которая окно открыла.

**`method="dialog"`** закрывает окно без запроса, а `value` кнопки попадает в `returnValue`. Фокус ставим на безопасную кнопку: случайный Enter не должен ничего удалить.

```quiz wp-q-141
Чем `dialog.show()` отличается от `dialog.showModal()`?
- [ ] Ничем
- [x] `show()` не держит фокус и не закрывает страницу под окном
- [ ] `show()` работает только в формах
> `show()` подходит для плавающей панели, а вопрос «Точно удалить?» требует `showModal()`.
```

## Ещё три подарка

```html
<details><summary>Правила проезда</summary><p>Чай не разливать.</p></details>

<button popovertarget="help">?</button>
<div id="help" popover>Подсказка закроется по клику мимо.</div>

<input list="cities"><datalist id="cities"><option>Порт</option><option>Маяк</option></datalist>
```

**`popover`** для меню и подсказок: лежит поверх всего, закрывается кликом мимо и по Escape. Кода нет совсем.

```pairs wp-q-142
Чем открыть
вопрос, без ответа на который дальше нельзя = <dialog> и showModal()
меню или подсказка = popover
раскрывающийся ответ в списке вопросов = <details>
список из пяти вариантов = <select>
> Чем меньше своего кода, тем меньше забытых клавиш.
```

```bug wp-q-143
Окно закрылось, и человек с клавиатурой оказался в начале страницы. Какая строка виновата?
---
function closeWindow() {
    panel.hidden = true; <-
    overlay.hidden = true;
}
> Фокус был внутри, элемент исчез, и фокус пропал вместе с ним. Самодельному окну нужно запомнить `document.activeElement` и вернуть фокус. `<dialog>` делает это сам.
```

```compare react
useEffect(() => { if (isOpen) ref.current.showModal(); else ref.current.close(); }, [isOpen]);
> Готовые доступные наборы: Radix, React Aria, Headless UI.
=== angular
this.dialog.open(DeleteWagon, {ariaLabelledBy: 'title'});
> `Dialog` из `@angular/cdk/dialog` держит фокус и возвращает его.
=== vue
watch(isOpen, open => open ? dialog.value.showModal() : dialog.value.close());
> Готовые наборы: Reka UI и Headless UI.
```

```work
Не пиши свой выпадающий список
Самодельный `select` со стрелками, набором букв, прокруткой и голосом это недели работы и годы ошибок. Берут настоящий `<select>`, его теперь можно и оформить через `appearance: base-select`. Не хватает, берут проверенную библиотеку без стилей. И спрашивают дизайнера, правда ли нужен поиск среди четырёх пунктов.
```

## Что запомнить

- Важный вопрос: `<dialog>` и `showModal()`.
- Меню и подсказки: `popover`, раскрывашки: `<details>`.
- Закрылось окно, фокус вернулся туда, откуда пришёл.
