# Пароли, куки и сессии

HTTP всё забывает: каждый запрос для сервера как первый. Чтобы узнать гостя, нужны две вещи: проверить пароль **один раз** и дать номерок, который он будет показывать дальше.

## Архив Горизонта

Дельта записывала пароли в тетрадь «Пароли, не читать». Прочитали все. У троих был пароль «тетрадь». Рен сменил на «тетрадь2» и теперь смотрит свысока.

## Пароль не хранят

Хранят **хеш**: отпечаток, из которого пароль не достать. К паролю добавляют случайную **соль**, чтобы у одинаковых паролей были разные отпечатки.

```javascript run
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const makeKey = promisify(scrypt);

async function hashPassword(password) {
    const salt = randomBytes(16);
    const key = await makeKey(password, salt, 32);
    return `${salt.toString('hex')}:${key.toString('hex')}`;
}
async function checkPassword(password, saved) {
    const [salt, key] = saved.split(':').map(part => Buffer.from(part, 'hex'));
    return timingSafeEqual(await makeKey(password, salt, 32), key);
}

const saved = await hashPassword('тетрадь2');
console.log(saved.length, saved === await hashPassword('тетрадь2'));
console.log(await checkPassword('тетрадь2', saved), await checkPassword('тетрадь', saved));
```

```text output
97 false
true false
```

**`scrypt`** нарочно медленный и жадный до памяти: перебирать миллиарды паролей становится дорого. `timingSafeEqual` сравнивает за одно и то же время, где бы ни была ошибка.

```quiz nd-q-161
Почему нельзя взять быстрый `sha256`?
- [ ] Он устарел
- [x] Он слишком быстрый: видеокарта переберёт все простые пароли за вечер
- [ ] Из него можно достать пароль обратно
> SHA-256 хорош для файлов и подписей. Для паролей берут `scrypt`, `bcrypt` или `argon2`.
```

## Номерок

После входа сервер придумывает случайный номер, запоминает его и отдаёт в **куки**. Браузер сам вернёт её с каждым запросом.

```javascript run
import express from 'express';
import { randomUUID } from 'node:crypto';

const sessions = new Map();
const app = express();

app.post('/login', (request, response) => {
    const id = randomUUID();
    sessions.set(id, { name: 'Рен' });
    response.cookie('sid', id, { httpOnly: true, secure: true, sameSite: 'lax', maxAge: 3_600_000 });
    response.send('входи');
});
app.get('/me', (request, response) => {
    const id = /sid=([^;]+)/.exec(request.get('Cookie') ?? '')?.[1];
    const guest = sessions.get(id);
    if (!guest) return response.status(401).send('ты кто?');
    response.send(`привет, ${guest.name}`);
});

const server = app.listen(3000);
const login = await fetch('http://localhost:3000/login', { method: 'POST' });
const cookie = login.headers.get('set-cookie');
console.log(cookie.replace(/sid=[^;]+/, 'sid=…').replace(/Expires=[^;]+; /, ''));

const headers = { Cookie: cookie.split(';')[0] };
console.log(await (await fetch('http://localhost:3000/me', { headers })).text());
console.log((await fetch('http://localhost:3000/me')).status);
server.close();
```

```text output
sid=…; Max-Age=3600; Path=/; HttpOnly; Secure; SameSite=Lax
привет, Рен
401
```

```pairs nd-q-162
Приписка к куке и от чего спасает
HttpOnly = скрипт на странице её не прочитает
Secure = не уедет без HTTPS
SameSite=Lax = чужой сайт не отправит запрос от твоего имени
Max-Age = номерок протухнет сам
> Все четыре ставят почти всегда. `fetch` в Node.js куки сам не хранит, поэтому в примере мы вернули её руками.
```

```bug nd-q-163
Гость вышел, а старый номерок всё ещё пускает.
---
app.post('/logout', (request, response) => {
    response.clearCookie('sid'); <-
    response.send('пока');
});
> Куку убрали только в браузере. Удали сессию на сервере: `sessions.delete(id)`. Тогда и украденный номерок умрёт.
```

```compare express
response.cookie('sid', id, { httpOnly: true, secure: true });
=== aspnet
await context.SignInAsync(new ClaimsPrincipal(identity));
> Куку шифрует сам, внутри лежат сведения о человеке.
=== fastapi
response.set_cookie("sid", id, httponly=True, secure=True, samesite="lax")
> Куку ставят сами. Готовых сессий с базой нет, есть только подписанная кука `SessionMiddleware`.
=== django
login(request, user)
> Сессии и пароли готовы из коробки, хеш по умолчанию PBKDF2.
=== spring
http.formLogin(withDefaults())
> Spring Security берёт на себя и форму, и сессию.
```

```work
Сессия или токен
Сессия лежит на сервере: можно выгнать гостя в ту же секунду, но серверам нужен общий Redis. **JWT** носит сведения сам, подписанные ключом: ходить в базу не надо, но до конца срока его не отозвать. Для обычного сайта сессия проще и надёжнее. А «войти через Google» пишут не сами: берут готовое, например Passport или Auth.js.
```

## Что запомнить

- Пароль превращают в хеш с солью через `scrypt`.
- Номерок случайный, кука с `HttpOnly`, `Secure`, `SameSite`.
- Выход удаляет сессию на сервере.
