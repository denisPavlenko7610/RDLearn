# Запрос и ответ целиком

**HTTP** это правила разговора клиента и сервера. Запрос и ответ в нём обычный текст: их можно прочитать глазами.

## Архив Горизонта

Кай получил конверт со студии. На конверте: от кого, кому, «не сгибать», «внутри песня». Песню Кай уже слышал, а вот конверт оказался интереснее: «Ответить до пятницы». Сегодня суббота.

## Три части

И запрос, и ответ устроены одинаково: первая строка, заголовки, тело.

```text
Запрос                          Ответ
GET /songs/7 HTTP/1.1           HTTP/1.1 200 OK
Host: radio.example             Content-Type: text/plain
Accept: text/plain              Content-Length: 26

(тела нет)                      Дождь над депо
```

- **Первая строка**: что сделать и с чем, а в ответе как всё прошло.
- **Заголовки**: сведения о письме, по одному на строке: `Имя: значение`.
- **Тело** после пустой строки: сами данные. Бывает и пустым.

```terminal net
setup {"hosts":[{"name":"radio.example","address":"203.0.113.60","services":[{"port":80,"pages":[{"path":"/songs/7","status":200,"body":"Дождь над депо","responseHeaders":{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"max-age=3600"}},{"path":"/old","status":301,"body":"","responseHeaders":{"Location":"/songs/7"}}]}]}]}
---
$ curl http://radio.example/songs/7
> Обычный `curl` показывает только тело.
$ curl -i http://radio.example/songs/7
> `-i` добавляет первую строку и заголовки. Код 200: всё хорошо.
$ curl -I http://radio.example/songs/7
> `-I` просит заголовки без тела: дёшево узнать, есть ли файл.
$ curl -i http://radio.example/old
> Код 301: песня переехала, новый адрес в заголовке `Location`.
$ curl -L http://radio.example/old
> `-L` просит идти по новому адресу. Браузер делает так всегда.
```

```pairs
О чём говорит заголовок?
Content-Type = что лежит в теле: текст, JSON, картинка
Accept = какой ответ хочет клиент
Location = где это теперь находится
Authorization = кто спрашивает
> Имена заголовков можно писать любыми буквами: `content-type` и `Content-Type` одно и то же.
```

```quiz net-q-071
Сервер вернул JSON, но написал `Content-Type: text/html`. Что будет?
- [x] Клиент может принять данные за страницу
- [ ] Ничего, заголовок для красоты
- [ ] Данные исчезнут
> Клиент верит заголовку. С неверным типом браузер попробует нарисовать JSON как страницу.
```

## Сервер не помнит

Каждый запрос HTTP отдельный: сервер не знает, что минуту назад спрашивал тоже ты. Поэтому всё, что важно, клиент присылает каждый раз. Например, кто он.

```compare shell
curl -i http://radio.example/songs/7
=== csharp
var response = await http.GetAsync("http://radio.example/songs/7");
Console.WriteLine((int)response.StatusCode);
var text = await response.Content.ReadAsStringAsync();
> `HttpClient` держат один на всю программу, а не создают на каждый запрос. Код 404 исключением не станет, пока не позовёшь `EnsureSuccessStatusCode`.
=== python
response = requests.get("http://radio.example/songs/7", timeout=10)
print(response.status_code, response.text)
> `requests` ставят отдельно. Без `timeout` он готов ждать вечно.
=== javascript typescript
const response = await fetch('http://radio.example/songs/7');
console.log(response.status, await response.text());
> `fetch` считает 404 обычным ответом: ошибка будет только без связи. Проверяй `response.ok`.
=== java
var request = HttpRequest.newBuilder(URI.create("http://radio.example/songs/7")).build();
var response = client.send(request, BodyHandlers.ofString());
System.out.println(response.statusCode() + response.body());
> Как читать тело, говоришь сразу: `ofString`, `ofFile`. Код 404 исключения не вызовет.
=== kotlin
val response = client.get("http://radio.example/songs/7")
println("${response.status} ${response.bodyAsText()}")
> Это Ktor. Функции приостанавливаются, поэтому зовут их из корутины.
=== swift
let (data, response) = try await URLSession.shared.data(from: url)
let status = (response as? HTTPURLResponse)?.statusCode
> Тело приходит байтами `Data`, а код достают после приведения типа.
=== php
$response = $client->get('http://radio.example/songs/7');
echo $response->getStatusCode(), $response->getBody();
> Это Guzzle. Он на 404 бросает исключение, если не выключить `http_errors`.
=== go
resp, err := http.Get("http://radio.example/songs/7")
defer resp.Body.Close()
body, _ := io.ReadAll(resp.Body)
> Тело нужно закрыть, иначе соединения кончатся. `err` появится без связи, а не при 404.
=== rust
let response = reqwest::get("http://radio.example/songs/7").await?;
println!("{} {}", response.status(), response.text().await?);
> Знак `?` поймает только обрыв связи. Для кода 404 есть `error_for_status`.
=== cpp
auto r = cpr::Get(cpr::Url{"http://radio.example/songs/7"});
std::cout << r.status_code << r.text;
> В стандартной библиотеке C++ нет HTTP. Берут `cpr` или `libcurl`: ту самую, что внутри команды `curl`.
=== c
curl_easy_setopt(handle, CURLOPT_URL, "http://radio.example/songs/7");
CURLcode result = curl_easy_perform(handle);
> `libcurl` отдаёт тело кусками в твою функцию. Код ответа спрашивают отдельно через `curl_easy_getinfo`.
```

```work
Заголовки в отладке
Половина загадок решается чтением заголовков. Страница не обновляется? Смотри `Cache-Control`. Не скачивается, а открывается? `Content-Disposition`. Знак вопроса вместо букв? `charset`. Ещё серверы добавляют номер запроса, вроде `X-Request-Id`: его прикладывают к жалобе, и по нему находят запись в журнале среди миллионов.
```

## Что запомнить

- Первая строка, заголовки, пустая строка, тело.
- `curl -i` показывает ответ целиком.
- HTTP не помнит прошлых запросов.
