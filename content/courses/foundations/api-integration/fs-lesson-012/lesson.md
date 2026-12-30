# Фотография кота весом в мегабайт

Файл не похож на остальные данные: он большой, он медленный, и внутри может быть что угодно. JSON для него не подходит, есть отдельный формат, **`multipart/form-data`**.

## Архив Горизонта

Лада отправила фото кота. Сервер пожаловался, что кот весит сорок мегабайт. Кот обиделся и сел на диету. На диете он съел провод от сервера, и вопрос решился сам.

## FormData сделает всё сам

```html run
<input type="file" accept="image/*" aria-label="Фото">
<button id="sample">Взять готового кота</button>
<p><img hidden alt="Выбранное фото" width="120"></p>
<p id="answer"></p>

<script type="module">
    const image = document.querySelector('img');
    const answer = document.querySelector('#answer');

    async function send(file) {
        if (file.size > 2 * 1024 * 1024) {
            answer.textContent = 'Больше двух мегабайт. Возьми кота поменьше.';
            return;
        }
        image.src = URL.createObjectURL(file);
        image.hidden = false;
        const form = new FormData();
        form.append('photo', file);
        form.append('title', 'Кот Лады');
        const response = await fetch('/api/photos', {method: 'POST', body: form});
        const saved = await response.json();
        answer.textContent = `${saved.title}: ${saved.name}, ${saved.size} байт`;
    }

    document.querySelector('input').onchange = event => event.target.files[0] && send(event.target.files[0]);
    document.querySelector('#sample').onclick = () => {
        const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><text y="9" font-size="9">🐈</text></svg>';
        send(new File([svg], 'cat.svg', {type: 'image/svg+xml'}));
    };
</script>
<!-- server.js -->
export default async function (request) {
    const form = await request.formData();
    const photo = form.get('photo');
    return Response.json({title: form.get('title'), name: photo.name, size: photo.size}, {status: 201});
}
```

- `Content-Type` **не пишем**. Браузер поставит его сам вместе с секретной границей между частями.
- `URL.createObjectURL` показывает фото сразу, до всякой загрузки.
- `accept` лишь подсказывает, что выбрать. Проверкой он не служит.

```bug fs-q-121
Сервер отвечает: «Missing content-type boundary». Какая строка лишняя?
---
await fetch('/api/photos', {
    method: 'POST',
    headers: {'Content-Type': 'multipart/form-data'}, <-
    body: form,
});
> Граница (`boundary`) случайная, её знает только браузер. Убери заголовок, и он напишет верный.
```

## Сервер не верит никому

На сервере файл приходит как `IFormFile`:

```csharp
app.MapPost("/api/photos", async (IFormFile photo) =>
{
    if (photo.Length > 2 * 1024 * 1024) return Results.StatusCode(413);
    var name = $"{Guid.NewGuid()}.png";
    await using var target = File.Create(Path.Combine("/data/photos", name));
    await photo.CopyToAsync(target);
    return Results.Created($"/photos/{name}", new { name });
});
```

Имя файла придумал человек, и там может стоять `../../appsettings.json`. Поэтому на диск кладут под **своим** именем. А тип смотрят по первым байтам, а не по расширению:

```aspnet run
var app = WebApplication.CreateBuilder(args).Build();

app.MapPost("/api/raw", async (HttpRequest request) =>
{
    using MemoryStream file = new();
    await request.Body.CopyToAsync(file);
    var isPdf = file.ToArray().AsSpan().StartsWith("%PDF"u8);
    return isPdf
        ? Results.Ok(new { bytes = file.Length })
        : Results.Problem("Внутри не PDF", statusCode: 415);
});
app.Run();
---
POST /api/raw
Content-Type: application/pdf

%PDF-2.0 билет до Маяка

POST /api/raw
Content-Type: application/pdf

<script>alert('я тоже билет')</script>
```

```text output
POST /api/raw
200 OK
{"bytes":35}

POST /api/raw
415 Unsupported Media Type
Content-Type: application/problem+json
{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.16","title":"Unsupported Media Type","status":415,"detail":"Внутри не PDF"}
```

```quiz fs-q-122
Зачем хранить загруженные файлы на отдельном адресе?
- [ ] Так быстрее искать
- [x] Чужой HTML или SVG не выполнится от имени твоего сайта
- [ ] Иначе не хватит места
> Скрипт внутри файла, открытого с твоего адреса, получит права твоей страницы.
```

```compare react
<input type="file" onChange={event => upload(event.target.files[0])} />
=== angular
http.post('/api/photos', form, {reportProgress: true, observe: 'events'})
> `HttpClient` умеет сообщать, сколько процентов уже ушло.
=== vue
<input type="file" @change="upload($event.target.files[0])">
> `v-model` с файлами не дружит: значение поля нельзя записать из кода.
```

```work
Большие файлы мимо твоего сервера
Видео на гигабайт через свой сервер не гоняют. Он выдаёт **подписанный адрес** в облачном хранилище на пять минут, страница грузит туда напрямую и потом сообщает: готово. Процент загрузки показывает `XMLHttpRequest`, у `fetch` такого события нет. А фото с телефона сначала уменьшают прямо в браузере, через `canvas`.
```

## Что запомнить

- Файл везёт `FormData`, а `Content-Type` ставит браузер.
- Размер и содержимое проверяет сервер, по байтам.
- Имя для диска придумывает сервер, а не человек.
