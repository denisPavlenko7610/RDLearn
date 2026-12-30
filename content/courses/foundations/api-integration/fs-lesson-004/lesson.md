# Один договор на двоих

Сервер написан на C#, страница на TypeScript. Компилятор каждого следит только за своими. Переименовали поле на сервере, и страница молча показывает `undefined`. Нужен общий договор.

## Архив Горизонта

Марк договорился с Аравиндом о свидании двух тоннелей. Марк мерил в шагах, Аравинд в метрах. Тоннели прошли мимо друг друга, вежливо и с опозданием. Теперь в городе два тупика и один очень длинный коридор.

## Договор пишет сервер

```aspnet run
var app = WebApplication.CreateBuilder(args).Build();

app.MapGet("/api/tunnels/{id:int}", (int id) => new Tunnel(id, "Северный", 120.5m, DateOnly.Parse("2027-03-01"), null))
    .WithName("getTunnel");
app.Run();

record Tunnel(int Id, string Name, decimal Meters, DateOnly OpensOn, string? Guard);
---
GET /api/tunnels/7
```

```text output
GET /api/tunnels/7
200 OK
{"id":7,"name":"Северный","meters":120.5,"opensOn":"2027-03-01","guard":null}
```

Сервер умеет описать себя сам. Нужен пакет `Microsoft.AspNetCore.OpenApi` и две строки:

```csharp
builder.Services.AddOpenApi();
app.MapOpenApi();
```

Теперь по адресу `/openapi/v1.json` лежит описание: какие адреса, какие поля, что может быть пустым. Из него делают типы:

```bash
npx openapi-typescript http://localhost:5000/openapi/v1.json -o src/api.d.ts
npm install openapi-fetch
```

И страница зовёт сервер так, что ошибиться нельзя:

```typescript
import createClient from 'openapi-fetch';
import type {paths} from './api';

const api = createClient<paths>({baseUrl: '/'});
const {data, error} = await api.GET('/api/tunnels/{id}', {params: {path: {id: 7}}});
```

Опечатка в адресе, забытый параметр, старое имя поля: всё это теперь красная строка в редакторе.

```quiz fs-q-041
На сервере поле `Meters` стало `LengthMeters`. Типы пересоздали. Где покажется ошибка?
- [x] При сборке страницы, в каждом месте, где было `meters`
- [ ] У людей в браузере
- [ ] Нигде, TypeScript догадается
> Ради этого всё и затевалось: поломка видна до выпуска.
```

## Что меняется по дороге

JSON знает только строку, число, правду, пустоту, список и объект. Остальное договариваются передавать так:

```pairs fs-q-042
Во что превратится тип C#
DateOnly и DateTimeOffset = строка по стандарту ISO 8601
enum без настройки = число
string? = строка или null
Guid = строка
> Enum обычно переводят в строку: `JsonStringEnumConverter`. Число 2 ничего не говорит ни человеку, ни журналу.
```

Проверим на странице типов: дата пришла строкой, и работать с ней как с датой нельзя.

```typescript run
interface Tunnel {
    id: number;
    meters: number;
    opensOn: string;
    guard: string | null;
}

const text = '{"id":7,"meters":120.5,"opensOn":"2027-03-01","guard":null}';
const tunnel: Tunnel = JSON.parse(text);

console.log(typeof tunnel.opensOn);
console.log(tunnel.opensOn.split('-').reverse().join('.'));
console.log(tunnel.guard?.toUpperCase() ?? 'сторожа нет');
```

```text output
string
01.03.2027
сторожа нет
```

```bug fs-q-043
Типы говорят, что всё хорошо, а на странице `undefined`. Какая строка обманула компилятор?
---
const response = await fetch('/api/tunnels/7');
const tunnel = (await response.json()) as Tunnel; <-
title.textContent = tunnel.name;
> `as` ничего не проверяет, это обещание. Если типы писали руками, а сервер ушёл вперёд, обещание ложное.
```

Чужому серверу верят меньше: его ответ проверяют на ходу, например схемой **Zod**. Своему хватает типов из договора.

```compare react
const {data} = $api.useQuery('get', '/api/tunnels/{id}', {params: {path: {id}}});
=== angular
npx ng-openapi-gen --input http://localhost:5000/openapi/v1.json
> Генератор создаёт службы Angular с готовыми методами и типами.
=== vue
const {data} = await api.GET('/api/tunnels/{id}', {params: {path: {id}}});
> `openapi-fetch` не знает о фреймворках и подходит везде.
```

```work
Проверка в CI
Файл `api.d.ts` хранят в репозитории, а сборка создаёт его заново и сравнивает. Отличается, значит кто-то поменял сервер и забыл страницу. Ещё полезнее сравнивать сам `openapi.json` со старым: пропало поле, и мобильное приложение прошлой версии сломается, хотя страница уже исправлена.
```

## Что запомнить

- Договор это описание OpenAPI, его пишет сервер.
- Типы страницы создают из него, а не пишут руками.
- Даты приходят строками, `as` ничего не проверяет.
