# Файлы и пути

Первая суперсила Node.js это диск. В браузере страница до твоих файлов не дотянется, а здесь пожалуйста. Модуль называется **`node:fs`**, а его удобная часть лежит в `node:fs/promises`.

## Архив Горизонта

Рен вёл дневник в файле `дневник.txt`. Запустил программу из другой папки, и появился второй дневник. Потом третий. Во вторник Рен прочитал, что он, оказывается, в отпуске.

## Прочитать и записать

```javascript run
import { readFile, writeFile, appendFile } from 'node:fs/promises';

await writeFile('дневник.txt', 'Понедельник. Ел кашу.\n');
await appendFile('дневник.txt', 'Вторник. Тоже ел.\n');

const text = await readFile('дневник.txt', 'utf8');
console.log(text.trimEnd().split('\n').length, 'записи');
console.log(text);
```

```text output
2 записи
Понедельник. Ел кашу.
Вторник. Тоже ел.

```

- **`writeFile`** заменяет файл целиком, **`appendFile`** дописывает в конец.
- Без `'utf8'` вернутся не буквы, а байты, `Buffer`.
- Файлы здесь живут на учебном диске и исчезают после запуска. Экспериментируй смело.

```quiz nd-q-081
Два запроса одновременно читают счётчик из файла, прибавляют один и записывают. Было 5. Что станет?
- [ ] Точно 7
- [x] Может остаться 6: оба прочитали 5
- [ ] Файл сломается
> Чтение и запись это два разных шага, и между ними успевает влезть другой. Общие данные держат в базе, там для этого есть транзакции.
```

## Откуда считать путь

`'дневник.txt'` ищут не рядом с программой, а в **текущей папке**, откуда её запустили. Поэтому у Рена три дневника. Папку самого файла знает `import.meta.dirname`.

```javascript run
import { join, resolve, basename, dirname, extname } from 'node:path';

const file = join('логи', '2026', '..', 'ночь.txt');
console.log(file);
console.log(dirname(file), basename(file), extname(file));
console.log(resolve('/data', file) === join('/data', file));
console.log(import.meta.dirname === process.cwd());
```

```text output
логи/ночь.txt
логи ночь.txt .txt
true
true
```

```pairs nd-q-082
Что нужно и чем сделать
склеить части пути = join('data', name)
папка этой программы = import.meta.dirname
только имя файла = basename(file)
расширение вместе с точкой = extname(file)
> Не клей пути через `+`: `join` сам разберётся с чертами, даже на Windows.
```

## Когда файла нет

```javascript run
import { readFile } from 'node:fs/promises';

async function readOr(file, fallback) {
    try {
        return await readFile(file, 'utf8');
    } catch (error) {
        if (error.code === 'ENOENT') return fallback;
        throw error;
    }
}

console.log(await readOr('настройки.json', '{}'));
```

```text output
{}
```

У ошибок диска есть **`code`**: `ENOENT` нет такого, `EACCES` нельзя, `EEXIST` уже есть. Смотри на код, а не на текст.

```bug nd-q-083
Проверка есть, а программа иногда всё равно падает на чтении.
---
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';

if (existsSync('меню.txt')) { <-
    console.log(await readFile('меню.txt', 'utf8'));
}
> Между проверкой и чтением файл могли удалить. Просто читай и лови `ENOENT`: одно действие вместо двух.
```

```compare javascript
const text = await readFile('menu.txt', 'utf8');
=== typescript
const text: string = await readFile('menu.txt', 'utf8');
> С кодировкой тип `string`, без неё `Buffer`.
=== python
text = Path("menu.txt").read_text(encoding="utf-8")
> `Path` склеивает пути через `/`.
=== csharp
var text = await File.ReadAllTextAsync("menu.txt");
> Путь считают тоже от текущей папки.
=== java kotlin
String text = Files.readString(Path.of("menu.txt"));
> В Kotlin короче: `File("menu.txt").readText()`.
=== swift
let text = try String(contentsOfFile: "menu.txt", encoding: .utf8)
> Ошибку заставят обработать через `try`.
=== rust
let text = std::fs::read_to_string("menu.txt")?;
> Знак `?` отдаёт ошибку наверх.
=== go
data, err := os.ReadFile("menu.txt")
> Вернутся байты, строку делает `string(data)`.
=== php
$text = file_get_contents("menu.txt");
> При беде вернёт `false`.
=== c cpp
std::ifstream file("menu.txt");
> В C это `fopen`, `fread` и обязательно `fclose`.
```

```work
Имя файла от гостя
Гость прислал имя `../../etc/passwd`, и `join('uploads', name)` послушно вышел из папки. Проверяют после склейки: `resolve(folder, name).startsWith(folder + sep)`. А ещё лучше хранить под своим именем: `randomUUID()` вместо того, что придумал гость.
```

## Что запомнить

- `node:fs/promises`: читать, писать, дописывать.
- Путь считают от папки запуска, а не от файла.
- Причину беды говорит `error.code`.
