# Не мерь каждую доску отдельно

Поменял ширину одного блока, и браузеру надо заново узнать места всех остальных. Обычно он ленится и делает это один раз перед кадром. Но ты можешь заставить его сделать это сто раз подряд. Случайно.

## Архив Горизонта

Марк мерил доску, отпиливал и шёл мерить следующую. После каждой он заново перемерял весь тоннель, на всякий случай. К сотой доске тоннель был измерен лучше всех в мире. И пуст.

## Чтение, которое стоит дорого

Браузер откладывает работу, пока ты только **пишешь** стили. Но вот ты **спросил** размер. Чтобы ответить честно, он обязан посчитать всё прямо сейчас.

```html run
<button id="mixed">Мерить и пилить вперемешку</button>
<button id="split">Сначала померить, потом пилить</button>
<p id="time"></p>
<div id="boards"></div>
<style>
    #boards { height: 120px; overflow: hidden; }
    #boards div { width: 40%; height: 4px; margin: 1px; background: peru; }
</style>

<script type="module">
    const boards = document.querySelector('#boards');
    boards.innerHTML = '<div></div>'.repeat(1500);
    const all = [...boards.children];

    function measure(action) {
        all.forEach(board => board.removeAttribute('style'));
        boards.offsetHeight;
        const start = performance.now();
        action();
        boards.offsetHeight;
        document.querySelector('#time').textContent = `Заняло ${(performance.now() - start).toFixed(1)} мс`;
    }

    document.querySelector('#mixed').onclick = () => measure(() => {
        all.forEach(board => {
            const width = board.offsetWidth;
            board.style.width = `${width + 10}px`;
        });
    });
    document.querySelector('#split').onclick = () => measure(() => {
        const widths = all.map(board => board.offsetWidth);
        all.forEach((board, index) => {
            board.style.width = `${widths[index] + 10}px`;
        });
    });
</script>
```

Вперемешку: записал, спросил, пересчёт, записал, спросил, пересчёт. Это **layout thrashing**. Раздельно: пересчёт один.

```pairs wp-q-081
Сколько это стоит браузеру
opacity и transform = почти ничего, двигает готовое
background и color = перекрасить
width, top, font-size = заново посчитать места и перекрасить
offsetHeight после записи = посчитать места прямо сейчас
> Поэтому анимируют `transform` и `opacity`.
```

```bug wp-q-082
Список из тысячи строк растёт рывками. Какая строка дорогая?
---
for (const item of items) {
    list.append(toRow(item));
    list.scrollTop = list.scrollHeight; <-
}
> Каждый проход дописывает строку и тут же спрашивает высоту. Прокрутку делают один раз, после цикла.
```

## Меньше прикосновений

- Собери строки в массив и добавь одним `append(...rows)` или `replaceChildren`.
- Меняй **класс**, а не десять стилей по одному.
- **`requestAnimationFrame`** собирает правки к следующему кадру. Там сначала читай, потом пиши.
- **`content-visibility: auto`** разрешает не считать то, что далеко за экраном.

```quiz wp-q-083
Счётчик меняется двести раз в секунду. Как часто обновлять экран?
- [ ] Двести раз
- [x] Не чаще кадра: копить и писать в `requestAnimationFrame`
- [ ] Раз в минуту
> Экран показывает 60 или 120 кадров в секунду. Остальные записи никто не увидит.
```

```compare react
useLayoutEffect(() => { setHeight(ref.current.offsetHeight); }, []);
> React сам собирает записи вместе. Но измерение в `useLayoutEffect` вызовет вторую отрисовку, им не злоупотребляют.
=== angular
afterRenderEffect({earlyRead: () => box.offsetHeight, write: height => apply(height())});
> Angular прямо делит работу на чтение и запись.
=== vue
await nextTick();
const height = box.value.offsetHeight;
> Vue применит изменения пачкой, после `nextTick` их можно измерить.
```

```work
Фреймворк тоже умеет дёргать страницу
React, Angular и Vue собирают записи сами, и о них можно не думать. Беда приходит с чтением: всплывающие подсказки, «липкие» шапки, подгонка высоты. Для них теперь есть CSS: `position: sticky`, контейнерные запросы, `anchor` для подсказок. Измеряет браузер, код не нужен совсем.
```

## Что запомнить

- Сначала прочитай все размеры, потом меняй стили.
- Чтение после записи заставляет считать раскладку сразу.
- Двигай `transform`, добавляй строки одним разом.
