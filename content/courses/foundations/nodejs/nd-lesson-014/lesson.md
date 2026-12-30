# Роутеры и слои

Пока адресов пять, хватает одного файла. На пятидесятом в нём живут комары. Спасает простое правило: **каждый файл знает только своё**.

## Архив Горизонта

Повар сам принимал заказы, сам варил и сам мыл. Однажды он принял посуду, сварил заказ и подал воду с мылом. Аравинд доел. Из вежливости.

## Роутер

`Router` это маленькое приложение, которое подключают к большому по адресу.

```javascript run
import express from 'express';
import { teas } from './teas.js';

const app = express();
app.use('/teas', teas);

const server = app.listen(3000);
for (const path of ['/teas', '/teas/улун']) {
    console.log(await (await fetch(`http://localhost:3000${path}`)).json());
}
server.close();

// teas.js
import { Router } from 'express';

export const teas = Router();
teas.get('/', (request, response) => response.json(['улун', 'пуэр']));
teas.get('/:name', (request, response) => response.json({ name: request.params.name }));
```

```text output
[ 'улун', 'пуэр' ]
{ name: 'улун' }
```

Внутри роутера адреса короткие: слово `/teas` знает только главный файл.

## Три слоя

```diagram
Роутер <actor> | знает про HTTP
Сервис <step> | знает правила
Хранилище <step> | знает про базу
---
Роутер -> Сервис: обычные данные
Сервис -> Хранилище: найди, сохрани
Хранилище -> Сервис: объекты
Сервис -> Роутер: результат
---
1. Роутер > Сервис: достал поля из запроса и позвал функцию
2. Сервис > Хранилище: спросил, есть ли такой чай
3. Хранилище > Сервис: вернул объект, а не строку таблицы
4. Сервис > Роутер: правило выполнено или ошибка
> Сервис не знает слов `request` и `status`. Поэтому его проверяют без сервера.
```

```javascript run
import { createTeaService } from './service.js';

const saved = [];
const service = createTeaService({
    findByName: async name => saved.find(tea => tea.name === name),
    save: async tea => void saved.push(tea),
});

console.log(await service.add('улун', 120));
await service.add('улун', 90).catch(error => console.log(error.message));

// service.js
export function createTeaService(store) {
    return {
        async add(name, price) {
            if (await store.findByName(name)) throw new Error('такой чай уже есть');
            const tea = { name, price };
            await store.save(tea);
            return tea;
        },
    };
}
```

```text output
{ name: 'улун', price: 120 }
такой чай уже есть
```

Хранилище сервис получил **снаружи**, параметром. В тесте это массив, на сервере база.

```pairs nd-q-141
Строка кода и её место
request.params.id = роутер
«скидка только с третьей чашки» = сервис
SELECT * FROM teas = хранилище
app.listen(3000) = главный файл, отдельно от app
> `listen` держат отдельно, чтобы тесты могли поднять приложение на своём порту.
```

```bug nd-q-142
Правило не получается проверить без сервера.
---
export async function buy(request, response) {
    const tea = await store.find(request.params.id);
    const price = tea.price * (request.body.cups > 2 ? 0.9 : 1); <-
    response.json({ price });
}
> Скидка застряла между запросом и ответом. Вынеси `getPrice(tea, cups)`: одна строка, один тест, и пригодится в отчёте.
```

```quiz nd-q-143
В проекте три адреса и один разработчик. Сколько слоёв делать?
- [ ] Шесть, на вырост
- [x] Начать с роутера и функций, хранилище вынести, когда появится база
- [ ] Ни одного и никогда
> Слои платят за себя, когда правил много. Пустой слой, который только передаёт вызов дальше, это просто лишний файл.
```

```compare express
app.use('/teas', createTeaRouter(createTeaService(store)));
=== aspnet
builder.Services.AddScoped<TeaService>();
> Собирает контейнер: сам создаст сервис и передаст ему хранилище.
=== fastapi
app.include_router(teas.router, prefix="/teas")
> Службу маршрут просит через `Depends`, собирать цепочку руками не приходится.
=== django
path("teas/", include("teas.urls"))
> Приложения и `include`, а модель сама и хранилище, и правила.
=== spring
@Service class TeaService { TeaService(TeaRepository store) { … } }
> Те же три слоя, их подписывают `@RestController`, `@Service`, `@Repository`.
```

```work
Папки по темам
Сначала складывают по видам: `routes/`, `services/`, `stores/`. Когда тем больше пяти, удобнее по смыслу: `teas/`, `orders/`, `guests/`, и в каждой свои три файла. Правишь чай, открыта одна папка. Удаляешь чай, удаляешь одну папку.
```

## Что запомнить

- Роутер про HTTP, сервис про правила, хранилище про базу.
- Зависимости приходят параметром.
- Слоёв столько, сколько есть правил.
