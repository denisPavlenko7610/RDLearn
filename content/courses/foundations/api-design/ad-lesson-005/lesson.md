# Отбор и сортировка

Список на тысячу заказов никому не нужен целиком. Клиент просит часть: «оплаченные, новые сверху». Всё это помещается в параметры адреса. Осталось решить, что можно просить.

## Архив Горизонта

Кладовщик разрешил сортировать склад «по чему угодно». Аравинд отсортировал по коду от сейфа. Сейф ничего не сказал, но порядок полок всё выдал. Теперь на складе сортируют по цене. И по цвету, для настроения.

## Белый список

```javascript run
const orders = [
    { id: 1, status: 'paid', total: 300 },
    { id: 2, status: 'new', total: 100 },
    { id: 3, status: 'paid', total: 200 },
];
const filters = ['status'];
const sorts = ['id', 'total'];

function list(query) {
    let result = orders;
    for (const name of filters) {
        if (query[name]) result = result.filter(order => order[name] === query[name]);
    }
    const down = (query.sort ?? 'id').startsWith('-');
    const field = (query.sort ?? 'id').replace('-', '');
    if (!sorts.includes(field)) return { status: 400 };
    result = [...result].sort((a, b) => (a[field] - b[field]) * (down ? -1 : 1));
    return { status: 200, ids: result.map(order => order.id) };
}

console.log(JSON.stringify(list({ status: 'paid', sort: '-total' })));
console.log(JSON.stringify(list({ sort: 'password' })));
```

```text output
{"status":200,"ids":[1,3]}
{"status":400}
```

Минус перед именем значит «по убыванию»: `?sort=-total`. Так делают многие API, и спрашивать о нём не приходится.

```quiz ad-q-051
Почему опечатка `?statsu=paid` должна давать 400, а не полный список?
- [ ] Так быстрее
- [x] Клиент примет чужие заказы за отобранные и ничего не заметит
- [ ] Иначе упадёт база
> Молчаливая ошибка хуже громкой. Особенно если по этому списку потом что-то удаляют.
```

## Договорись о мелочах

```pairs ad-q-052
Запрос и его смысл
status=paid,new = любой из двух
created_from=2027-01-01 = не раньше этого дня
sort=-total,id = дорогие сверху, при равных по номеру
fields=id,total = только два поля
> Второе поле в сортировке нужно почти всегда: без него равные строки могут меняться местами от запроса к запросу.
```

```bug ad-q-053
Проверка безопасности нашла дыру в сортировке.
---
const { sort } = request.query;
const rows = await db.query(
    `SELECT id, total FROM orders ORDER BY ${sort}`); <-
> Имя столбца нельзя передать параметром, поэтому его часто клеят в строку. Сюда попадёт любой кусок SQL. Спасает белый список: `sorts[sort] ?? 'id'`.
```

```compare express
const sort = allowed[request.query.sort] ?? 'id';
=== aspnet
app.MapGet("/orders", (string? status, string sort = "id") => List(status, sort));
> Параметры адреса становятся аргументами. Лишние молча отбрасываются, их проверяют отдельно.
=== fastapi
sort: Literal["id", "total"] = "id"
> Белый список это сам тип. Чужое слово получит 422.
=== django
filter_backends = [DjangoFilterBackend, OrderingFilter]
ordering_fields = ["id", "total"]
> Белый список встроен. Не задал `ordering_fields`, и открыты все поля, которые отдаёт сериализатор.
=== spring
Page<Order> list(@RequestParam Optional<Status> status, Pageable page)
> `Pageable` сам читает `?sort=total,desc`. Допустимые поля проверяют руками.
```

```work
Каждый фильтр просит индекс
Разрешил отбор по полю, и завтра по нему будут искать в таблице на десять миллионов строк. Поэтому список фильтров согласуют с тем, кто смотрит за базой. Полезное правило: не можешь назвать экран, где это нужно, не добавляй. Просьба придёт сама, вместе с причиной.
```

## Что запомнить

- Отбор и порядок живут в параметрах, минус значит «по убыванию».
- Разрешены только поля из белого списка.
- На незнакомый параметр отвечай ошибкой.
