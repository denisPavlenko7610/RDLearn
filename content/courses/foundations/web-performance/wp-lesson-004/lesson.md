# Код по мере надобности

Главная страница тянет редактор, графики и карту. Нужны они одному из двадцати. А скрипт дороже картинки того же веса: его надо не только скачать, но и разобрать, и выполнить.

## Архив Горизонта

Сэм выносил каждому гостю всё меню сразу. Гость хотел воды. До воды он добрался к десерту, грустный и сильно поправившийся.

## Динамический import

Обычный `import` вверху файла попадает в общую сборку. А **`import()`** внутри функции это просьба: «привези, когда позову».

```javascript
button.addEventListener('click', async () => {
    const {drawChart} = await import('./chart.js');
    drawChart(data);
});
```

Сборщик увидит `import()` и положит `chart.js` в отдельный файл. Это **деление кода**.

Ниже то же самое по шагам. Файл с сервера заменяет настоящий модуль. Нажми кнопку дважды и посмотри на запросы:

```html run
<button>Показать график</button>
<p id="state"></p>
<pre id="chart"></pre>

<script type="module">
    let chart;

    async function loadChart() {
        const text = await (await fetch('/assets/chart.js')).text();
        return new Function(`return ${text}`)();
    }

    document.querySelector('button').onclick = async () => {
        document.querySelector('#state').textContent = 'Везу график…';
        chart ??= loadChart();
        const drawChart = await chart;
        document.querySelector('#state').textContent = '';
        document.querySelector('#chart').textContent = drawChart([3, 7, 5, 9]);
    };
</script>
<!-- server.js -->
const wait = ms => new Promise(done => setTimeout(done, ms));

export default async function () {
    await wait(900);
    return new Response("values => values.map(value => '█'.repeat(value) + ' ' + value).join('\\n')");
}
```

Строка `chart ??= loadChart()` запоминает **обещание**. Второй клик, даже нетерпеливый, получит то же самое, и второго запроса не будет. Настоящий `import()` делает это сам.

```quiz wp-q-041
Что стоит вынести из главной сборки первым?
- [ ] Кнопки и меню
- [x] Редактор текста, который открывают по клику
- [ ] Функцию на три строки
> Ищут большое и редкое. Мелочь выносить вредно: запрос стоит дороже самой функции.
```

## Привези чуть раньше

Ждать после клика тоже обидно. Навёл человек мышь на кнопку или поставил на неё фокус, значит, скоро нажмёт. Начни качать уже сейчас:

```javascript
const load = () => import('./chart.js');
button.addEventListener('pointerenter', load, {once: true});
button.addEventListener('focus', load, {once: true});
```

```bug wp-q-042
Из библиотеки нужна одна функция, а приехала вся. Какая строка?
---
import * as tools from 'big-tools'; <-
export const total = tools['sum'](orders);
> Сборщик не смог понять, что нужно только `sum`, и взял всё. С `import {sum} from 'big-tools'` лишнее отбросит **tree shaking**.
```

```compare react
const Chart = lazy(() => import('./Chart'));
<Suspense fallback={<p>Везу график…</p>}><Chart /></Suspense>
=== angular
@defer (on interaction) { <app-chart /> } @placeholder { <button>Показать график</button> }
> Блок сам уедет в отдельный файл и загрузится по первому касанию.
=== vue
const Chart = defineAsyncComponent(() => import('./Chart.vue'));
> Загрузится, когда компонент впервые понадобится в шаблоне.
```

```work
Делят сначала по страницам
Самое выгодное деление бесплатное: каждая страница роутера в своём файле. Дальше смотрят отчёт сборки, картой прямоугольников, и ищут неожиданно большие. Там находят две версии одной библиотеки и все языки мира для одной даты. А ещё ловят ошибку загрузки: после выпуска старая вкладка просит файл, которого уже нет.
```

## Что запомнить

- `import()` привозит код, когда его позвали.
- Выносят большое и редкое, начинают со страниц.
- Наведение и фокус это повод начать раньше.
