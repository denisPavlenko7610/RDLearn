# Запрос к серверу

Почти любая страница берёт данные с сервера. Делает это `fetch`, и у него есть привычка, которая удивляет всех: ответ «такого нет» он считает успехом.

## Архив Горизонта

Дельта отправила запрос на склад. «Ответ получен. Содержание ответа: „детали нет“. Предыдущая модель доложила бы об успехе. Ответ ведь получен».

## Две остановки

В песочнице урока сети нет, поэтому `fetch` здесь учебный: он отвечает так же, как настоящий.

```javascript run
const server = { "/api/tea": { name: "Чай", price: 40 } };
const fetch = async url => ({
    ok: url in server,
    status: url in server ? 200 : 404,
    json: async () => server[url],
});

const response = await fetch("/api/tea");
console.log(response.ok, response.status);

const tea = await response.json();
console.log(tea.name, tea.price);
```

```text output
true 200
Чай 40
```

Первый `await` дожидается заголовков: код ответа уже известен, тело ещё идёт. Второй дочитывает тело и разбирает JSON.

## 404 это не исключение

```javascript run
const fetch = async () => ({ ok: false, status: 404, json: async () => ({}) });

async function loadDrink(name) {
    const response = await fetch(`/api/${name}`);
    if (!response.ok) throw new Error(`Сервер ответил ${response.status}`);
    return response.json();
}

try {
    await loadDrink("кофе");
} catch (error) {
    console.log(error.message);
}
```

```text output
Сервер ответил 404
```

`fetch` отклоняет обещание, только если до сервера не дошёл: нет сети, неверный адрес. Коды 404 и 500 это полученный ответ, и проверять `ok` нужно самому.

```bug
Страница показывает `undefined ₽` вместо сообщения об ошибке. Чего не хватает после этой строки?
---
const response = await fetch("/api/coffee"); <-
const drink = await response.json();
show(`${drink.price} ₽`);
> Проверки `if (!response.ok)`. Сервер ответил 404, а тело ошибки приняли за напиток.
```

```pairs
Что говорит код ответа?
200 = всё хорошо, данные в теле
404 = такого адреса нет
401 = сначала войди
500 = сломалось на сервере
> Первая цифра главная: 2 удача, 4 ошибка запроса, 5 ошибка сервера.
```

## Отправить данные

```javascript
await fetch("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ drink: "какао", count: 2 }),
});
```

Без настроек `fetch` просит данные методом GET. Чтобы создать заказ, называют метод, вид данных и кладут JSON в тело.

```fill js-q-371
В поиске человек ввёл «чай & мёд». Как безопасно вставить это в адрес?
---
fetch(`/api/search?q=${[[encodeURIComponent(text)|text|JSON.stringify(text)]]}`);
> Знак `&` в адресе отделяет параметры. Без кодирования сервер увидел бы только «чай ».
```

```quiz js-q-372
Где хранить секретный ключ от платной службы?
- [x] На своём сервере
- [ ] В коде страницы
- [ ] В переменной с непонятным именем
> Всё, что пришло в браузер, видно любому: достаточно открыть вкладку Network.
```

```compare javascript
const response = await fetch("/api/tea");
if (!response.ok) throw new Error(`${response.status}`);
const tea = await response.json();
=== typescript
const response = await fetch("/api/tea");
if (!response.ok) throw new Error(`${response.status}`);
const tea = (await response.json()) as Tea;
> Запись та же, а верность данных не проверяет ни тот, ни другой.
=== python
response = requests.get("https://example.com/api/tea")
response.raise_for_status()
tea = response.json()
> `raise_for_status` заменяет проверка `ok`. И `json()` тоже нужно ждать.
=== java
var response = client.send(request, BodyHandlers.ofString());
> Клиент и сборщик запроса не нужны, а тело читают отдельным ожиданием.
=== csharp
var tea = await client.GetFromJsonAsync<Tea>("/api/tea");
> `GetFromJsonAsync` сам бросит ошибку при 404. Здесь `ok` проверяют вручную.
=== cpp
auto response = cpr::Get(cpr::Url{"https://example.com/api/tea"});
> Библиотека не нужна, запросы встроены.
=== c
curl_easy_setopt(curl, CURLOPT_URL, "https://example.com/api/tea");
curl_easy_perform(curl);
> Библиотека не нужна, и разбор JSON уже внутри.
=== php
$tea = json_decode(file_get_contents("https://example.com/api/tea"));
> Программа не стоит, пока ждёт: `await` отпускает её к другим делам.
=== go
resp, err := http.Get("https://example.com/api/tea")
> Как и в Go, 404 не ошибка: код проверяют сами. Но закрывать тело не нужно.
=== kotlin
val tea: Tea = client.get("https://example.com/api/tea").body()
> Клиент создавать не нужно, а код ответа проверяют сами.
=== swift
let (data, response) = try await URLSession.shared.data(from: url)
> Код ответа тоже проверяют сами, а JSON разбирается без отдельного декодера.
=== rust
let tea: Tea = reqwest::get(url).await?.error_for_status()?.json().await?;
> `error_for_status` заменяет проверка `ok`, остальное похоже.
```

```work
Четыре состояния экрана
Загрузка, данные, пусто, ошибка. Новички рисуют второе, а люди встречают все четыре. Поэтому в React, Vue и Angular берут готовые средства вроде TanStack Query: они сами хранят состояние, повторяют запрос после сбоя и не грузят одно и то же дважды.
```

## Что запомнить

- `await fetch` даёт ответ, `await response.json()` данные.
- 404 и 500 не исключение: проверяй `response.ok`.
- Введённое человеком кодируют через `encodeURIComponent`.
