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

```walk
GET /api/stock?item=bolt HTTP/1.1
Host: warehouse.example
Accept: application/json

HTTP/1.1 200 OK
Content-Type: application/json
{"item": "bolt", "count": 7}
---
Запрос: что сделать, по какому адресу, с какими условиями
> 1-2
«Хочу ответ в виде JSON»
> 3
Код состояния: получилось
> 5
Чем является тело и само тело
> 6-7
```

```pairs
Соедини код с тем, что делать программе.
200 = разобрать тело
404 = сказать, что такого нет
401 = войти заново
429 = подождать и спросить реже
503 = повторить позже
> Первая цифра говорит, чья вина: 4 — запроса, 5 — сервера.
```

```pairs
Соедини действие с методом запроса.
узнать остаток = GET
создать заказ = POST
изменить одно поле = PATCH
удалить черновик = DELETE
> Только `GET` можно повторять, не задумываясь.
```

```python run crash
import json

def count_from(status, body):
    return json.loads(body)["count"]

print(count_from(200, '{"count": 7}'))
print(count_from(500, "<h1>Internal Server Error</h1>"))
```

```bug
На экране ноль деталей, хотя сервер сломан. Какая строка врёт?
---
def stock(status, body):
    if status != 200:
        return 0  <-
    return json.loads(body)["count"]
> «Не знаю» и «ноль» — разные ответы. Верни `None` или вызови ошибку, и на складе не закажут сто лишних.
```

```predict py-q-837
Что выведет программа?
---
import json

body = '{"items": [{"name": "болт", "count": 7}, {"name": "реле", "count": 0}], "next": null}'
data = json.loads(body)
print([item["name"] for item in data["items"] if item["count"] == 0])
print(data["next"] is None)
= ['реле']
= True
> `null` стал `None`: следующей страницы нет.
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

```quiz py-q-838
Чем плох запрос без `timeout`?
- [ ] Его не отправят
- [x] Сервер может молчать часами, и программа зависнет вместе с ним
- [ ] Он медленнее
> Ставь предел каждому запросу.
```

В живых проектах вместо `urllib` берут библиотеку **httpx** или **requests**. Суть та же.

```python
import httpx

response = httpx.get(
    "https://warehouse.example/api/stock",
    params={"item": "bolt"},
    headers={"Authorization": f"Bearer {token}"},
    timeout=5,
)
response.raise_for_status()
print(response.json()["count"])
```

```pairs
Соедини строку с её работой.
params = дописать к адресу ?item=bolt
headers = сказать, кто мы
timeout = не ждать дольше пяти секунд
raise_for_status() = превратить плохой код в исключение
response.json() = разобрать тело
> `raise_for_status` легко забыть. Тогда ошибка сервера поедет дальше как данные.
```

```fill py-q-839
Прежде чем разбирать тело, нужно убедиться, что всё хорошо. Что вставить?
---
response = httpx.get(url, timeout=5)
response.[[raise_for_status()|json()|close()]]
data = response.json()
> На 200 ничего не произойдёт, на 500 возникнет ошибка.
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

## Собрать адрес

Пробелы и русские буквы в адресе нужно закодировать. Не склеивай адрес руками.

```python run
from urllib.parse import parse_qs, urlencode, urlsplit

query = urlencode({"item": "болт М6", "page": 2})
url = "https://warehouse.example/api/stock?" + query
print(url)

parts = urlsplit(url)
print(parts.hostname, parts.path)
print(parse_qs(parts.query))
```

```text output
https://warehouse.example/api/stock?item=%D0%B1%D0%BE%D0%BB%D1%82+%D0%9C6&page=2
warehouse.example /api/stock
{'item': ['болт М6'], 'page': ['2']}
```

```quiz py-q-840
Что сломается, если написать `f"?item={name}"` с именем `болт & гайка`?
- [ ] Ничего
- [ ] Python выдаст ошибку
- [x] Знак `&` начнёт новый параметр, и сервер получит не то
> С чужим текстом это ещё и опасно: через него подсовывают лишние параметры.
```

## Много страниц

Сервер отдаёт длинный список частями и говорит, где продолжение.

```python run
import json

PAGES = {
    None: {"items": ["болт", "гайка"], "next": "p2"},
    "p2": {"items": ["реле"], "next": "p3"},
    "p3": {"items": ["насос"], "next": None},
}

def fetch(cursor):
    return 200, json.dumps(PAGES[cursor])

def all_items(fetch):
    cursor = None
    while True:
        status, body = fetch(cursor)
        if status != 200:
            raise RuntimeError(f"сервер ответил {status}")
        page = json.loads(body)
        yield from page["items"]
        cursor = page["next"]
        if cursor is None:
            return

print(list(all_items(fetch)))
```

```text output
['болт', 'гайка', 'реле', 'насос']
```

```quiz py-q-841
Почему это удобно сделать генератором?
- [ ] Он быстрее
- [x] Следующую страницу спросят, только когда она понадобится
- [ ] Иначе нельзя
> Нужны первые два товара — запрос будет один.
```

## Не верить телу на слово

Код 200, а внутри не то, что ждали: поле переименовали, число пришло строкой.

```python run
import json

class BadAnswer(Exception):
    pass

def read_stock(body):
    try:
        data = json.loads(body)
    except json.JSONDecodeError as error:
        raise BadAnswer("это не JSON") from error
    count = data.get("count") if isinstance(data, dict) else None
    if type(count) is not int or count < 0:
        raise BadAnswer(f"странный count: {count!r}")
    return count

for body in ['{"count": 7}', '{"count": "7"}', '{"amount": 7}', "<html>"]:
    try:
        print(read_stock(body))
    except BadAnswer as error:
        print("отказ:", error)
```

```text output
7
отказ: странный count: '7'
отказ: странный count: None
отказ: это не JSON
```

```quiz py-q-842
Кому поможет понятный отказ?
- [ ] Серверу
- [ ] Никому
- [x] Тебе через месяц, когда сервер изменится без предупреждения
> Проверяй только те поля, которыми пользуешься.
```

## Сколько раз пробовать

```python run
import time

RETRY = {429, 502, 503, 504}

def request(fetch, path, attempts=4):
    pause = 0.01
    for attempt in range(1, attempts + 1):
        try:
            status, body = fetch(path)
        except TimeoutError:
            status, body = 504, ""
        if status not in RETRY or attempt == attempts:
            return status, body, attempt
        time.sleep(pause)
        pause *= 2

answers = iter([(503, ""), (503, ""), (200, "7")])
print(request(lambda path: next(answers), "/stock"))
print(request(lambda path: (404, ""), "/none"))
```

```text output
(200, '7', 3)
(404, '', 1)
```

```quiz py-q-843
Почему 404 не повторяют?
- [ ] Это успех
- [ ] Сервер обидится
- [x] Товара нет, и через секунду он не появится
> Повторяют то, что может пройти само: перегрузку, обрыв, молчание.
```

## Экран Кая

Теперь экран различает «ноль», «не знаю» и «сломалось» и не заказывает лишнего.

```python run
import json

def stock(fetch, item):
    """('ok', число) или ('unknown', причина)."""
    try:
        status, body = fetch(f"/stock/{item}")
    except TimeoutError:
        return "unknown", "сервер молчит"
    if status == 404:
        return "unknown", "нет такого товара"
    if status != 200:
        return "unknown", f"сервер ответил {status}"
    try:
        return "ok", int(json.loads(body)["count"])
    except (ValueError, KeyError, TypeError):
        return "unknown", "непонятный ответ"

def silent(path):
    raise TimeoutError

SERVERS = {
    "работает": lambda path: (200, '{"count": 0}'),
    "сломан": lambda path: (500, "Internal Server Error"),
    "молчит": silent,
    "обновился": lambda path: (200, '{"amount": 3}'),
}
for name, fetch in SERVERS.items():
    kind, value = stock(fetch, "bolt")
    order = "заказать 100" if kind == "ok" and value == 0 else "не заказывать"
    print(f"{name}: {value}, {order}")
```

```text output
работает: 0, заказать 100
сломан: сервер ответил 500, не заказывать
молчит: сервер молчит, не заказывать
обновился: непонятный ответ, не заказывать
```

```quiz py-q-844
В каком случае экран закажет новые детали?
- [ ] Всегда
- [x] Только если сервер честно ответил, что их ноль
- [ ] Когда сервер сломан
> Раньше поломка и пустой склад выглядели одинаково.
```

## Что запомнить

- Сначала код, потом тело. 4xx — ошибка в запросе, 5xx — на сервере.
- У каждого запроса есть `timeout`.
- «Не знаю» — не ноль. Говори об ошибке отдельно.
- Адрес собирай через `urlencode` или `params`.
- Поля ответа проверяй. Повторяй только 429, 502–504 и обрывы.
- Функцию запроса передавай параметром: так код проверяют без сети.
