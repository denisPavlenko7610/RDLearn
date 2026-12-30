# HTTP и JSON API

Научимся разбирать ответ сервера и не считать всякий ответ удачным.

## Архив Горизонта

Кай показывал остатки со склада. Когда сервер сломался, на экране появился ноль деталей, и заказали сто новых.

## Статус, потом тело

```python run
import json

def parse(status, body):
    if status != 200:
        return f"ошибка {status}"
    return json.loads(body)["count"]

print(parse(200, '{"count": 7}'))
print(parse(500, "Internal Server Error"))
```

```text output
7
ошибка 500
```

HTTP API — сервер, которому программа шлёт запросы. В ответе есть код состояния и тело. 2xx — успех, 4xx — ошибка в запросе, 5xx — поломка на сервере. Тело разбирают только после проверки кода: при ошибке там часто не JSON.

```quiz py-q-243
Сервер вернул 404. Что это значит?
- [x] Запрошенного не нашли
- [ ] Всё в порядке
- [ ] Сломалась сеть на твоём компьютере
> Если ответ пришёл, сеть сработала; 404 говорит о запросе.
```

## Таймаут и подмена

Настоящий запрос из стандартной библиотеки выглядит так. В браузере он не выполняется:

```python
import urllib.request

with urllib.request.urlopen("https://example.com/api/stock", timeout=5) as response:
    data = response.read()
```

У `urlopen` ответы 4xx и 5xx приходят исключением `HTTPError`. Чтобы проверить код без сети, функцию запроса передают параметром:

```python run
def stock(fetch):
    try:
        status, body = fetch("/stock")
    except TimeoutError:
        return "сервер молчит"
    return body if status == 200 else f"ошибка {status}"

def silent(path):
    raise TimeoutError

print(stock(lambda path: (200, "7")))
print(stock(silent))
```

```text output
7
сервер молчит
```

Без `timeout` программа может ждать ответа бесконечно. Повторяют только то, что повторять безопасно: чтение — да, заказ — только с ключом операции.

```pairs py-q-244
Соедини код и смысл.
200 = успех
401 = не подтверждена личность
404 = не найдено
503 = сервис временно недоступен
> Код состояния читают раньше тела.
```

```compare python
status, body = fetch("/stock")
if status != 200:
    raise RuntimeError(status)
=== javascript typescript
const response = await fetch(url);
if (!response.ok) throw new Error(response.status);
> fetch не бросает ошибку на 404, код проверяют сами.
=== java
var response = client.send(request, BodyHandlers.ofString());
> Код берут из response.statusCode().
=== csharp
var response = await client.GetAsync(url);
response.EnsureSuccessStatusCode();
> Метод превращает неуспешный код в исключение.
=== c cpp
curl_easy_perform(curl);
> Обычно берут библиотеку libcurl и читают код отдельно.
=== php
$body = file_get_contents($url);
> Для кодов и таймаутов чаще берут cURL.
=== go
resp, err := http.Get(url)
// resp.StatusCode
> err не означает 404: код проверяют отдельно.
=== kotlin
val response = client.send(request, BodyHandlers.ofString())
> Используют те же классы Java или Ktor.
=== swift
let (data, response) = try await URLSession.shared.data(from: url)
> Код читают из HTTPURLResponse.
=== rust
let response = reqwest::get(url).await?.error_for_status()?;
> reqwest — внешняя библиотека.
```

## Найди ошибку

```python run crash
import json

print(json.loads("Internal Server Error")["count"])
```

Тело ошибки разобрали как JSON, не посмотрев на код. Сначала проверь статус.

```work
Нулю не верят
«Не ответил» и «ответил: ноль» обязаны выглядеть по-разному. Поэтому сначала `raise_for_status()`, потом разбор. Повтор делают для сбоев сервера, а не для своей ошибки 400: она и в пятый раз будет такой же.
```

## Что запомнить

- Сначала код состояния, потом тело.
- Всегда задавай таймаут.
- Для тестов подменяй функцию запроса.
