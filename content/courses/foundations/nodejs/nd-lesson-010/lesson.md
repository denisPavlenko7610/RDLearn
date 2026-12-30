# Потоки: пить, а не проглатывать

Файл в четыре гигабайта не прочитаешь через `readFile`: памяти не хватит. Поток читает **кусок**, отдаёт и берёт следующий. Память всегда маленькая, хоть файл с дом.

## Архив Горизонта

Кай решил выпить бак компота залпом. Бак двести литров. Доктор нарисовал Каю схему: рот, живот, бак. Теперь у Кая трубочка. Компота на всех хватает, Кай сухой.

## Кусок за куском

```javascript run
import { createReadStream } from 'node:fs';
import { writeFile } from 'node:fs/promises';

await writeFile('компот.txt', 'компот '.repeat(20));

let count = 0;
let bytes = 0;
for await (const chunk of createReadStream('компот.txt', { highWaterMark: 64 })) {
    count++;
    bytes += chunk.length;
}
console.log('кусков', count, 'байтов', bytes);
```

```text output
кусков 5 байтов 260
```

`highWaterMark` это размер глотка. Обычно 64 КБ, здесь мы взяли крохотный, чтобы увидеть куски.

```pairs nd-q-101
Поток и его работа
Readable = отдаёт: файл, тело запроса
Writable = принимает: файл, ответ сервера
Transform = принимает, меняет и отдаёт: сжатие
pipeline = соединяет и следит за ошибками
> `request` это Readable, а `response` это Writable. Ты уже работаешь с потоками.
```

## Труба

```javascript run
import { createReadStream, createWriteStream, readFileSync, writeFileSync } from 'node:fs';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';

writeFileSync('тихо.txt', 'обед готов');

const loud = new Transform({
    transform(chunk, encoding, done) {
        done(null, chunk.toString().toUpperCase() + '!');
    },
});

await pipeline(createReadStream('тихо.txt'), loud, createWriteStream('громко.txt'));
console.log(readFileSync('громко.txt', 'utf8'));
```

```text output
ОБЕД ГОТОВ!
```

**`pipeline`** делает три дела: передаёт куски, ждёт конца и закрывает всех, если кто-то упал.

```bug nd-q-102
Файл пропал, и программа падает мимо `try`.
---
import { createReadStream } from 'node:fs';
try {
    createReadStream('нет.txt').pipe(process.stdout); <-
} catch {
    console.log('поймал');
}
> `.pipe()` не передаёт ошибки, и `try` уже закончился. Пиши `await pipeline(createReadStream('нет.txt'), process.stdout)`: тогда ошибка придёт в `catch`.
```

## Противодавление

Читаем быстро, пишем медленно. Куда деваются куски? Копятся в памяти. Поэтому `write` отвечает: `true` это «давай ещё», **`false`** это «подожди, пока крикну `drain`».

```javascript run
import { once } from 'node:events';
import { Writable } from 'node:stream';

const kai = new Writable({
    highWaterMark: 6,
    write(chunk, encoding, done) {
        setTimeout(done, 5);
    },
});

console.log('ещё?', kai.write('глоток '));
await once(kai, 'drain');
console.log('проглотил, в очереди', kai.writableLength);
```

```text output
ещё? false
проглотил, в очереди 0
```

```diagram
Файл <actor> | читает быстро
Очередь <step> | память, есть отметка | highWaterMark
Сеть <actor> | пишет медленно
---
Файл -> Очередь: кусок
Очередь -> Сеть: кусок
Очередь -> Файл: стоп
---
1. Файл > Очередь: кладём куски
2. Очередь > Файл: write вернул false, отметка пройдена
3. Очередь > Сеть: медленно отдаём накопленное
4. Очередь > Файл: drain, можно продолжать
> Это и есть **противодавление**. `pipeline` и `for await` делают его за тебя.
```

```quiz nd-q-103
Сервер отдаёт видео через `readFile` и `response.end(data)`. Пришла сотня зрителей. Что будет?
- [ ] Ничего, Node.js быстрый
- [x] В памяти сто копий видео, и процесс падает
- [ ] Зрители получат видео по очереди
> `pipeline(createReadStream(file), response)` держит для каждого зрителя один кусок.
```

```compare express
await pipeline(createReadStream('film.mp4'), response);
=== aspnet
app.MapGet("/film", () => Results.File(File.OpenRead("film.mp4"), "video/mp4"));
> Поток копируется кусками сам, и перемотка включается флагом `enableRangeProcessing`.
=== fastapi
return FileResponse("film.mp4")
> Отдаёт файл частями и понимает `Range`, поэтому видео можно перематывать.
=== django
return FileResponse(open("film.mp4", "rb"))
> Отдаёт файл частями.
=== spring
return ResponseEntity.ok(new FileSystemResource("film.mp4"));
> Spring сам читает файл кусками.
```

```work
Файлы лучше отдаст не Node.js
Готовые картинки и видео обычно раздаёт CDN или nginx: они делают это быстрее и рядом с человеком. Потоки в Node.js берегут для того, что рождается на ходу: большой отчёт CSV, архив, загрузка в облако. Загрузку гостя тоже пускают потоком прямо в хранилище, не складывая на диск.
```

## Что запомнить

- Поток держит в памяти один кусок, а не всё.
- Соединяй через `pipeline`, он не теряет ошибки.
- `write` вернул `false`: подожди `drain`.
