# JavaScript вышел из браузера

Язык тот же: `const`, стрелки, `await`. А вот вокруг всё другое. **Node.js** это программа, которая выполняет JavaScript на компьютере или сервере, без страницы и кнопок.

## Архив Горизонта

Кай пытался покрасить сервер в синий. Написал `document.body.style`. Сервер ответил: «Какое боди?» Кай обиделся и пошёл красить сервер кисточкой. Кисточку нашли в вентиляторе.

## Что внутри

```javascript run
console.log('Папка:', process.cwd());
console.log('Система:', process.platform);
console.log('document здесь', typeof document);
console.log('process здесь', typeof process);
```

```text output
Папка: /home/user/app
Система: linux
document здесь undefined
process здесь object
```

- **`process`** это сама запущенная программа: папка, аргументы, настройки, выход.
- `console`, `fetch`, `setTimeout`, `URL` есть и там, и тут.
- `document`, `window`, `localStorage` остались в браузере: страницы нет.

```pairs nd-q-011
Где это живёт
document.querySelector = только браузер
process.argv = только Node.js
node:fs = файлы на диске, только Node.js
fetch = и там и там
> Язык описывает стандарт ECMAScript, а всё вокруг него даёт среда.
```

## Запуск

Программу запускают из терминала: `node app.js`. Слова после имени файла попадают в **`process.argv`**. Первые два места заняты: там путь к самому Node.js и путь к файлу.

```javascript run
process.argv.push('чай', '3');

const [, , drink, count] = process.argv;
console.log(`Готовлю: ${drink}, ${count} шт.`);
console.log(typeof count);
```

```text output
Готовлю: чай, 3 шт.
string
```

```quiz nd-q-012
Запустили `node app.js чай 3`. Что лежит в `count`?
- [ ] Число 3
- [x] Строка `'3'`
- [ ] `undefined`
> Из терминала приходит только текст. Нужно число, напиши `Number(count)`.
```

`node --watch app.js` перезапускает программу после каждого сохранения. С ним удобно учиться.

```compare javascript
const [, , name] = process.argv;
=== typescript
const [, , name] = process.argv;
> Node.js запускает `.ts` сам: он просто стирает типы, не проверяя их.
=== python
name = sys.argv[1]
> Занято только нулевое место: там имя файла.
=== csharp
var name = args[0];
> Лишних мест нет, сразу твои слова.
=== java
String name = args[0];
> `main` получает массив `args`.
=== kotlin
fun main(args: Array<String>) = println(args[0])
> Так же, как в Java.
=== swift
let name = CommandLine.arguments[1]
> На нулевом месте путь программы.
=== rust
let name = std::env::args().nth(1);
> Вернётся `Option`: слова может и не быть.
=== go
name := os.Args[1]
> На нулевом месте программа. Для флагов есть пакет `flag`.
=== php c cpp
char *name = argv[1];
> Во всех трёх на нулевом месте имя программы.
```

```work
Какую версию ставят
На серверах берут версию с пометкой **LTS**: её чинят несколько лет. Номер записывают в проект, в файл `.nvmrc` или в поле `engines`, чтобы у всех и на сервере было одно и то же. «У меня работает» чаще всего значит «у меня другая версия».
```

## Что запомнить

- Node.js выполняет JavaScript без браузера.
- `process` это сама программа: аргументы, папка, выход.
- Аргументы приходят строками, с третьего места.
