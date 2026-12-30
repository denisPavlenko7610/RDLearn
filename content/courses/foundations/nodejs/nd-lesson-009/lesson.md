# Байты и кодировки: Buffer

На диске и в сети нет букв. Там **байты**, числа от 0 до 255. Node.js хранит их в **`Buffer`**. Обычно он прячется, но однажды выглянет, и лучше быть знакомыми.

## Архив Горизонта

Дельта принимала письмо по кусочкам. Один кусок кончился посередине буквы «щ». Вместо борща экипажу пообещали «бор��». Рен попробовал. Говорит, пресновато.

## Буквы и числа

```javascript run
const word = Buffer.from('чай', 'utf8');

console.log(word);
console.log('букв', 'чай'.length, 'байтов', word.length);
console.log(word.toString('utf8'), word[0]);
console.log(Buffer.from('tea'));
```

```text output
<Buffer d1 87 d0 b0 d0 b9>
букв 3 байтов 6
чай 209
<Buffer 74 65 61>
```

Латинская буква занимает один байт, русская два, эмодзи четыре. Так устроена кодировка **UTF-8**.

```predict nd-q-091
Сколько байтов и сколько букв?
---
const text = 'ок, чай';
console.log(text.length, Buffer.byteLength(text));
console.log(Buffer.from(text).subarray(0, 4).toString());
= 7 12
= ок
> Пять русских букв по два байта и два знака по одному: 12. Первые четыре байта это ровно «ок».
```

## Другие одежды

Байты можно показать буквами: `hex` пишет каждый байт двумя знаками, `base64` короче, `base64url` годится для адресов.

```javascript run
const secret = Buffer.from('мёд');

console.log(secret.toString('hex'));
console.log(secret.toString('base64'));
console.log(Buffer.from('0LzRkdC0', 'base64').toString());
```

```text output
d0bcd191d0b4
0LzRkdC0
мёд
```

```quiz nd-q-092
В заголовке пришло `Basic a2FpOmdv`. Надёжно ли спрятан пароль?
- [ ] Да, его не прочитать
- [x] Нет, base64 это одежда, а не замок
- [ ] Да, если сайт красивый
> `Buffer.from('a2FpOmdv', 'base64').toString()` даст `kai:go`. Прячет пароль HTTPS, а не base64.
```

## Разрезанная буква

```bug nd-q-093
Иногда в тексте появляются `�`.
---
let text = '';
for await (const chunk of request) {
    text += chunk.toString(); <-
}
console.log(text);
> Кусок может кончиться посередине буквы. Собери все куски и превращай один раз: `Buffer.concat(chunks).toString()`. Или скажи потоку `request.setEncoding('utf8')`.
```

```javascript run
const word = Buffer.from('щи');
const parts = [word.subarray(0, 1), word.subarray(1)];

console.log(parts.map(part => part.toString()).join(''));
console.log(Buffer.concat(parts).toString());
```

```text output
��и
щи
```

```pairs nd-q-094
Что пришло и как прочитать
текст из файла = readFile(name, 'utf8')
картинка = Buffer, без кодировки
куски тела запроса = Buffer.concat(chunks)
первые байты, чтобы узнать PNG = subarray(0, 4)
> У PNG они всегда `89 50 4e 47`. По ним и узнают тип, а не по имени файла.
```

```compare javascript
Buffer.from('чай').toString('hex');
=== typescript
const bytes: Uint8Array = Buffer.from('чай');
> `Buffer` это `Uint8Array` с добавками. В браузере бери `TextEncoder`.
=== python
"чай".encode("utf-8").hex()
> Тип `bytes`, со строкой его не спутать: сложить нельзя.
=== csharp
Convert.ToHexString(Encoding.UTF8.GetBytes("чай"));
> Обычный массив `byte[]`.
=== java kotlin
byte[] bytes = "чай".getBytes(StandardCharsets.UTF_8);
> Байты в Java со знаком: от −128 до 127.
=== swift
let bytes = Data("чай".utf8)
> Тип `Data`.
=== rust
let bytes = "чай".as_bytes();
> Строка и есть байты UTF-8, поэтому разрезать букву не дадут.
=== go
bytes := []byte("чай")
> `len("чай")` в Go это 6: считают байты.
=== php c cpp
printf("%zu", strlen("чай"));
> Во всех трёх `strlen` считает байты, а не буквы.
```

```work
Длина бывает разная
«Не больше 100 символов» в форме, `varchar(100)` в базе и `Content-Length` в запросе считают разное. В JavaScript `'🙂'.length` это 2. В PostgreSQL `varchar(100)` считает буквы, а лимит на имя файла обычно в байтах: русских букв влезет вдвое меньше.
```

## Что запомнить

- В сети и на диске байты, буквы делает кодировка.
- Куски сначала склей, потом превращай в текст.
- base64 это запись, а не защита.
