# Описание, из которого растёт всё

Документацию пишут, забывают и перестают ей верить. **OpenAPI** это описание API, которое читают программы. Из него сами получаются страница документации, клиент для любого языка и проверки.

## Архив Горизонта

Инструкция к чайнику говорила: «нажмите зелёную кнопку». Кнопку год назад сделали красной. Новый сотрудник искал зелёную две недели. Нашёл на лифте. Чай, конечно, не вскипел, зато на крыше красивый вид.

## Как выглядит

```walk #1
openapi: 3.2.0
info: { title: Кухня, version: 1.4.0 }
paths:
  /orders/{id}:
    get:
      operationId: getOrder
      parameters:
        - { name: id, in: path, required: true, schema: { type: integer } }
      responses:
        '200':
          content:
            application/json:
              schema: { $ref: '#/components/schemas/Order' }
        '404': { description: Нет такого заказа }
components:
  schemas:
    Order:
      type: object
      required: [id, dish]
      properties:
        id: { type: integer }
        dish: { type: string, examples: [суп] }
---
Версия самого стандарта и версия твоего API. Это разные числа.
> 1-2
Адрес и метод. `operationId` станет именем функции в готовом клиенте: `getOrder(7)`.
> 4-6
Что приходит в запросе: откуда, какого типа и обязательно ли.
> 7-8
Все ответы, и плохие тоже. Про 404 клиент должен знать заранее.
> 9-14
Форма заказа описана один раз, остальные места ссылаются на неё через `$ref`.
> 15-22
```

```quiz ad-q-112
Поле `dish` есть в `properties`, но нет в `required`. Что это значит?
- [ ] Поле всегда приходит
- [x] Поля может не быть, и клиент должен это пережить
- [ ] Поле запрещено
> Забытый `required` самая частая неточность в описаниях. Готовый клиент из-за неё везде заставит проверять на `undefined`.
```

## Сначала описание или сначала код

```pairs ad-q-113
Подход и когда он хорош
сначала описание = две команды начинают одновременно
сначала код = одна команда, API меняется каждый день
готовый макет сервера из описания = сайт пишут, пока сервера ещё нет
проверка ответов в тестах = описание не разойдётся с кодом
> Важно не с чего начать, а чтобы расхождение ловила машина. Человек не заметит, что кнопка покраснела.
```

```javascript run
const schema = { required: ['id', 'dish'], properties: { id: 'number', dish: 'string' } };

function problems(body) {
    const missing = schema.required.filter(name => !(name in body)).map(name => `нет ${name}`);
    const wrong = Object.keys(body)
        .filter(name => schema.properties[name] && typeof body[name] !== schema.properties[name])
        .map(name => `${name} не того типа`);
    return [...missing, ...wrong].join(', ') || 'всё по описанию';
}

console.log(problems({ id: 7, dish: 'суп' }));
console.log(problems({ id: '7' }));
```

```text output
всё по описанию
нет dish, id не того типа
```

```bug ad-q-114
Описание есть, проверка зелёная, а сайт упал на пустом меню.
---
Menu:
  type: object
  properties:
    dishes: { type: array, items: { type: string } }
    chef: { type: string } <-
> Повар в отпуске, и сервер вернул `chef: null`. По описанию там всегда строка. Честно так: `type: [string, 'null']`.
```

```compare express
app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapi));
=== aspnet
builder.Services.AddOpenApi(); app.MapOpenApi();
> Описание строится из кода. Страницу к нему ставят отдельно, например Scalar.
=== fastapi
app = FastAPI(title="Заказы")  # /docs
> Ничего подключать не нужно: описание строится из типов.
=== django
path("schema/", SpectacularAPIView.as_view())
> Пакет `drf-spectacular` читает сериализаторы.
=== spring
springdoc-openapi-starter-webmvc-ui
> Одна зависимость, и по адресу `/swagger-ui.html` готова страница.
```

```work
Пример стоит страницы текста
Документацию открывают, чтобы скопировать рабочий запрос. Поэтому пример кладут первым: полный, с настоящими значениями, и рядом ответ. Второе по пользе это список ошибок: какая бывает и что с ней делать. Длинное вступление о миссии проекта не прочитал ещё никто.
```

## Что запомнить

- Одно описание: документация, клиент, макет, проверки.
- `required` и `null` пиши честно.
- Пусть расхождение с кодом ловит CI.
