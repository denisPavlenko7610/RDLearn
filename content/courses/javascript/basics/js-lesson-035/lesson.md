# async и await

Цепочка из пяти `then` работает, но читать её тяжело. `await` позволяет записать то же самое обычными строками.

## Архив Горизонта

Рен чинит насос по шагам. «Слил воду. Подождал. Открыл крышку. Не раньше! Раньше я уже пробовал, потом полдня вытирал».

## Подожди и продолжай

```javascript run
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

async function repair() {
    console.log("Сливаю воду");
    await wait(20);
    console.log("Открываю крышку");
    return "Насос готов";
}

const result = await repair();
console.log(result);
```

```text output
Сливаю воду
Открываю крышку
Насос готов
```

- `await` ставит **эту функцию** на паузу, пока обещание не выполнится. Остальная программа работает.
- `async` нужен функции, в которой есть `await`.
- Такая функция всегда возвращает обещание, даже если внутри простой `return`.

```predict js-q-351
Что появится?
---
async function load() {
    console.log("2");
    await null;
    console.log("4");
}
console.log("1");
load();
console.log("3");
= 1
= 2
= 3
= 4
> До первого `await` функция идёт как обычная. Потом она уступает место, и печатается «3».
```

```bug
Печатается `[object Promise]` вместо цены. Где забыли слово?
---
async function getPrice() {
    return 90;
}
const price = getPrice(); <-
console.log(`Цена: ${price}`);
> `async` функция вернула обещание. Нужно `await getPrice()`.
```

## Ошибки как обычно

Отклонённое обещание превращается в исключение, и его ловит знакомый `try`:

```javascript run
async function loadPart(name) {
    if (name === "катушка") throw new Error("На складе пусто");
    return `${name} в пути`;
}

try {
    console.log(await loadPart("болт"));
    console.log(await loadPart("катушка"));
} catch (error) {
    console.log(`Не вышло: ${error.message}`);
} finally {
    console.log("Склад закрыт");
}
```

```text output
болт в пути
Не вышло: На складе пусто
Склад закрыт
```

```quiz js-q-352
`try { return load(); } catch { … }` внутри `async` функции не поймал ошибку. Почему?
- [x] Без `await` ошибка случится уже снаружи `try`
- [ ] `return` запрещён внутри `try`
- [ ] `catch` не работает с обещаниями
> Функция отдала обещание и вышла. Напиши `return await load()`, и ошибка останется внутри.
```

```fill js-q-353
Нужно обработать список по одному, ожидая каждый. Что поставить?
---
[[for (const id of ids)|ids.forEach(async id =>|ids.map(async id =>]] {
    await save(id);
}
> `forEach` не ждёт: он запустит всё сразу и пойдёт дальше.
```

```work
Не забудь про потерянное обещание
Самая частая ошибка на ревью: вызвали `save()` без `await`. Экран пишет «Сохранено», а запрос ещё идёт или уже упал. Линтеры ловят это правилом `no-floating-promises`. Если ждать правда не нужно, пишут `void save()`, чтобы было видно: это решение, а не забывчивость.
```

```compare javascript
async function repair() {
    const part = await loadPart("болт");
    return part;
}
=== typescript
async function repair(): Promise<string> {
    const part = await loadPart("болт");
    return part;
}
> Без типов забытый `await` заметят только по странному выводу.
=== python
async def repair():
    part = await load_part("болт")
    return part
> Запускать цикл через `asyncio.run` не нужно, а вызов без `await` всё равно начнёт работу.
=== java
CompletableFuture<Part> repair() {
    return loadPart("болт");
}
> В Java слова `await` нет, там ждут `join()` или берут виртуальный поток.
=== csharp
async Task<Part> RepairAsync() {
    var part = await LoadPartAsync("болт");
    return part;
}
> Почти то же. `ConfigureAwait` не нужен: поток всего один.
=== cpp
task<Part> repair() {
    co_return co_await load_part("болт");
}
> `co_await` это `await`, а тип задачи писать самому не нужно.
=== c
load_part("болт", on_part_ready);
> Функцию для ответа отдельно писать не нужно: продолжение стоит следующей строкой.
=== php
$part = await(loadPart("болт"));
> В PHP это функция библиотеки, а здесь слово языка.
=== go
part, err := loadPart("болт")
> В Go любой вызов может ждать, и помечать это не нужно. Здесь ожидание видно по слову `await`.
=== kotlin
suspend fun repair(): Part {
    return loadPart("болт")
}
> `suspend` это `async`, но `await` здесь пишут при каждом вызове.
=== swift
func repair() async throws -> Part {
    try await loadPart("болт")
}
> Слово `try` перед `await` не нужно, любой вызов может бросить ошибку.
=== rust
async fn repair() -> Result<Part, Error> {
    load_part("болт").await
}
> `await` стоит перед вызовом, а ошибка летит исключением, без `?`.
```

## Что запомнить

- `await` ждёт обещание, не останавливая остальную программу.
- `async` функция всегда возвращает обещание.
- Ошибки ловит `try`, если вызов стоит с `await`.
