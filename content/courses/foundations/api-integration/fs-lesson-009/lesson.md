# Сначала покажи, потом спроси

Человек поставил сердечко, и оно должно загореться сейчас, а не через полсекунды. Сервер почти всегда согласится. Поэтому страница рисует успех сразу, а если сервер отказал, честно **откатывает**. Это **оптимистичное обновление**.

## Архив Горизонта

Кай поздравил Ладу с победой в конкурсе афиш. Результаты объявляли через час. Выиграл Кай. Торт с её именем он съел сам и назвал это откатом.

## Три шага: запомни, покажи, верни

```html run
<p>Афиша Лады: <button aria-pressed="false">♡ <span>41</span></button></p>
<label><input type="checkbox" id="broken"> пусть сервер откажет</label>
<p id="note" role="status"></p>

<script type="module">
    const button = document.querySelector('button');
    let state = {liked: false, count: 41};

    function draw() {
        button.setAttribute('aria-pressed', state.liked);
        button.firstChild.data = state.liked ? '♥ ' : '♡ ';
        button.querySelector('span').textContent = state.count;
    }

    button.onclick = async () => {
        const before = state;
        const liked = !before.liked;
        state = {liked, count: before.count + (liked ? 1 : -1)};
        draw();
        button.disabled = true;
        try {
            const broken = document.querySelector('#broken').checked;
            const response = await fetch(`/api/posters/7/like?broken=${broken}`, {method: liked ? 'PUT' : 'DELETE'});
            if (!response.ok) throw new Error(`Код ${response.status}`);
            document.querySelector('#note').textContent = '';
        } catch {
            state = before;
            draw();
            document.querySelector('#note').textContent = 'Не сохранилось, вернул как было';
        } finally {
            button.disabled = false;
        }
    };
</script>
<!-- server.js -->
const wait = ms => new Promise(done => setTimeout(done, ms));

export default async function (request) {
    await wait(700);
    const isBroken = new URL(request.url).searchParams.get('broken') === 'true';
    return new Response(null, {status: isBroken ? 503 : 204});
}
```

Состояние здесь это новый объект, а старый лежит в `before` нетронутым. Откат тогда занимает одну строку. Если менять объект на месте, возвращаться будет некуда.

Обрати внимание на методы: **`PUT`** ставит сердечко, **`DELETE`** убирает. Повтори любой из них дважды, ничего не испортится. А `POST /toggle` при повторе из-за плохой связи снял бы сердечко обратно.

```quiz fs-q-091
Где оптимизм неуместен?
- [ ] Сердечко под афишей
- [ ] Галочка в списке дел
- [x] Оплата билета
> Показать «Оплачено», а через секунду забрать билет, это уже не откат, а разбитое сердце. Деньги ждут ответа сервера.
```

```order fs-q-092
Собери оптимистичное обновление
1. Запомнить, что было
2. Нарисовать новое
3. Отправить запрос
4. При ошибке вернуть старое и сказать об этом
> Молчаливый откат хуже ошибки: человек решит, что ему показалось.
```

## Новая строка ещё без номера

Добавляем запись в список, а номер выдаст сервер. До ответа ей дают временный ключ, `crypto.randomUUID()`, и рисуют бледнее. Пришёл ответ, временную строку меняют на настоящую.

```bug fs-q-093
Удалили деталь, сервер отказал, но в списке её больше нет. Где промах?
---
const before = parts;
parts.splice(index, 1); <-
draw(parts);
try { await removeOnServer(id); }
catch { draw(before); }
> `splice` меняет тот же список, на который смотрит `before`. Нужен новый: `parts = parts.filter(part => part.id !== id)`.
```

```compare react
const [shown, addOptimistic] = useOptimistic(likes, (old, change) => old + change);
> После ответа React сам вернётся к настоящему значению.
=== angular
const before = this.likes();
this.likes.update(n => n + 1);
this.http.put(url, null).subscribe({error: () => this.likes.set(before)});
> Сигнал меняют сразу, а в ошибке возвращают прежнее число.
=== vue
const before = likes.value;
likes.value++;
try { await like(); } catch { likes.value = before; }
> Для списков запоминают весь массив, а не одно число.
```

```work
Сначала узнай, где жмёт
Оптимизм добавляет код и новые ошибки, поэтому его ставят точечно: сердечки, галочки, перетаскивание карточек. Для форм хватает честного «Отправляю…». И всегда проверяют два неприятных случая: сервер отказал и человек нажал ещё раз, пока первый запрос в пути.
```

## Что запомнить

- Запомни старое, покажи новое, при ошибке верни.
- Состояние меняют новым объектом, а не на месте.
- Деньги и билеты ждут настоящего ответа.
