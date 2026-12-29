# JSON: данные в теле

Программы на разных языках договорились записывать данные одинаково. Самый частый такой формат: **JSON**.

## Архив Горизонта

Дельта прислала анкету на кота: «чёрный, 4, любит, да». Приёмная задумалась. Четыре года или четыре кота? Любит что? Пришлось придумать правило: сначала название, потом значение. Кот правило одобрил, хвостом.

## Как он записан

```text
{
  "name": "Байт",
  "age": 4,
  "awake": false,
  "friends": ["Дельта", "Рен"],
  "home": { "deck": 3 }
}
```

- `{ }` это **объект**: пары `"имя": значение`.
- `[ ]` это **массив**: значения по порядку.
- Значение бывает строкой в кавычках, числом, `true`, `false`, `null`, объектом или массивом.

Строгие правила: кавычки только **двойные**, после последнего значения запятой нет, комментариев нет.

```bug
Сервер отвечает «400: неверный JSON». Какая строка виновата?
---
{
  "station": "north",
  "temperature": 21,
  'online': true, <-
  "pumps": [1, 2]
}
> Имя в одинарных кавычках. JavaScript такое простит, JSON нет.
```

```quiz net-q-101
Чем отличаются `"4"` и `4`?
- [x] Первое строка, второе число
- [ ] Ничем
- [ ] `"4"` это ошибка
> Если сервер ждёт число, строка `"4"` может не пройти проверку.
```

## Отправить

Тело само по себе просто текст. Что это JSON, говорит заголовок `Content-Type: application/json`.

```terminal net
setup {"hosts":[{"name":"sensors.example","address":"203.0.113.95","services":[{"port":80,"pages":[{"path":"/latest","status":200,"body":"{\"station\":\"north\",\"temperature\":21}","responseHeaders":{"Content-Type":"application/json"}},{"method":"POST","path":"/readings","headers":{"content-type":"application/json"},"status":201,"body":"{\"id\":15}"},{"method":"POST","path":"/readings","status":415,"body":"жду application/json"}]}]}]}
---
$ curl -i http://sensors.example/latest
> Сервер сам говорит в `Content-Type`, что внутри JSON.
$ curl -X POST -d '{"temperature": 22}' http://sensors.example/readings
> Данные верные, а заголовка нет. Сервер не стал угадывать.
$ curl -X POST -H "Content-Type: application/json" -d '{"temperature": 22}' http://sensors.example/readings
> С заголовком принято: создана запись 15.
```

Тело берут в одинарные кавычки: внутри JSON уже полно двойных.

```compare shell
curl -X POST -H "Content-Type: application/json" -d '{"temperature": 22}' "$URL"
=== csharp
var response = await http.PostAsJsonAsync(url, new { Temperature = 22 });
> Имя станет `temperature`: веб-настройки сами пишут первую букву маленькой.
=== python
response = requests.post(url, json={"temperature": 22})
> Параметр `json=` ставит и тело, и заголовок. С `data=` ушла бы форма, а не JSON.
=== javascript typescript
await fetch(url, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({temperature: 22}),
});
> `fetch` объект сам не превратит: без `JSON.stringify` уйдёт текст `[object Object]`.
=== java
var body = mapper.writeValueAsString(Map.of("temperature", 22));
var request = HttpRequest.newBuilder(uri).header("Content-Type", "application/json")
    .POST(BodyPublishers.ofString(body)).build();
> JSON в стандартной библиотеке нет, `mapper` это Jackson.
=== kotlin
client.post(url) {
    contentType(ContentType.Application.Json)
    setBody(Reading(temperature = 22))
}
> Класс помечают `@Serializable`, и Ktor сам делает из него JSON.
=== swift
request.httpMethod = "POST"
request.setValue("application/json", forHTTPHeaderField: "Content-Type")
request.httpBody = try JSONEncoder().encode(Reading(temperature: 22))
> Структуре нужен `Codable`, остальное делает `JSONEncoder`.
=== php
$client->post($url, ['json' => ['temperature' => 22]]);
> Ключ `json` в Guzzle ставит заголовок и кодирует массив сам.
=== go
body, _ := json.Marshal(Reading{Temperature: 22})
resp, err := http.Post(url, "application/json", bytes.NewReader(body))
> В JSON попадут только поля с большой буквы, имя задаёт метка `json:"temperature"`.
=== rust
let response = client.post(url).json(&Reading { temperature: 22 }).send().await?;
> `json` требует `Serialize` у структуры, это даёт `serde`.
=== cpp
nlohmann::json body = {{"temperature", 22}};
auto r = cpr::Post(cpr::Url{url}, cpr::Body{body.dump()},
                   cpr::Header{{"Content-Type", "application/json"}});
> JSON и HTTP это две разные библиотеки, заголовок ставят руками.
=== c
headers = curl_slist_append(NULL, "Content-Type: application/json");
curl_easy_setopt(handle, CURLOPT_HTTPHEADER, headers);
curl_easy_setopt(handle, CURLOPT_POSTFIELDS, "{\"temperature\": 22}");
> JSON здесь обычная строка с экранированными кавычками. Список заголовков потом освобождают.
```

```work
Не верь чужому JSON
Пришедшие данные проверяют на границе: поле могло исчезнуть, число стать строкой. В TypeScript для этого берут `zod`, в ASP.NET Core типы и атрибуты, в Python `pydantic`. Большие числа, вроде номера заказа из 18 цифр, отправляют строкой: JavaScript округлит их молча. Даты пишут одинаково для всех: `2026-12-29T18:00:00Z`.
```

## Что запомнить

- Объект `{}`, массив `[]`, имена и строки в двойных кавычках.
- Вместе с JSON отправляют `Content-Type: application/json`.
- Чужие данные проверяют до использования.
