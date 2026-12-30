# Вход по токену

HTTP ничего не помнит: каждый запрос для сервера как первый. Поэтому человек один раз называет пароль, получает **токен** и дальше показывает его вместо паспорта.

## Архив Горизонта

Дверь мастерской спрашивала у Зои пароль каждый раз. Зоя ходила за чаем и кричала его через коридор. К обеду пароль знал весь этаж. К вечеру из него сделали песню.

## Пароль не хранят

В базе лежит не пароль, а **отпечаток**: из него пароль обратно не достать. К каждому добавляют случайную **соль**, чтобы у одинаковых паролей отпечатки были разные.

```fastapi run
import hmac
import secrets


def stretch(password: str, salt: str) -> str:
    digest = password.encode()
    for _ in range(2000):
        digest = hmac.digest(salt.encode(), digest, "sha256")
    return digest.hex()


def hash_password(password: str) -> str:
    salt = secrets.token_hex(8)
    return f"{salt}${stretch(password, salt)}"


def verify(password: str, saved: str) -> bool:
    salt, digest = saved.split("$")
    return hmac.compare_digest(stretch(password, salt), digest)


first, second = hash_password("луна"), hash_password("луна")
print("отпечатки равны:", first == second)
print("верный пароль:", verify("луна", first))
print("чужой пароль:", verify("марс", first))
```

```text output
отпечатки равны: False
верный пароль: True
чужой пароль: False
```

Повторы нужны, чтобы перебор был **медленным**. Это учебная модель идеи. В проекте своё не пишут, берут готовую библиотеку с алгоритмом Argon2:

```python
from pwdlib import PasswordHash

password_hash = PasswordHash.recommended()
saved = password_hash.hash("луна")
password_hash.verify("луна", saved)
```

```quiz pw-q-171
Базу украли. Что получил вор?
- [ ] Все пароли
- [x] Отпечатки, каждый из которых надо долго подбирать
- [ ] Ничего полезного
> Слабые пароли подберут всё равно. Поэтому соль и медленный алгоритм нужны вместе с правилом «не короче».
```

## Выдать токен и узнать по нему

**JWT** это строка из трёх частей: чем подписано, данные и подпись. Данные **не зашифрованы**, их прочитает любой. Зато подделать подпись без ключа нельзя.

```fastapi run
from datetime import UTC, datetime, timedelta
from typing import Annotated

import jwt
from fastapi import Depends, FastAPI, HTTPException
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm

SECRET_KEY = "ключ-из-настроек-длинный-и-случайный"
ALGORITHM = "HS256"
passwords = {"zoya": "отвёртка"}

app = FastAPI()
bearer = OAuth2PasswordBearer(tokenUrl="token")


@app.post("/token")
def login(form: Annotated[OAuth2PasswordRequestForm, Depends()]):
    if passwords.get(form.username) != form.password:
        raise HTTPException(401, "Имя или пароль не те")
    payload = {"sub": form.username, "exp": datetime.now(UTC) + timedelta(minutes=15)}
    token = jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)
    return {"access_token": token, "token_type": "bearer"}


def current_user(token: Annotated[str, Depends(bearer)]) -> str:
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])["sub"]
    except jwt.InvalidTokenError:
        raise HTTPException(401, "Покажи пропуск", headers={"WWW-Authenticate": "Bearer"})


UserDep = Annotated[str, Depends(current_user)]


@app.get("/me")
def me(user: UserDep):
    return {"привет": user}
---
GET /me

POST /token
Content-Type: application/x-www-form-urlencoded
username=zoya&password=отвёртка

GET /me
Authorization: Bearer {{access_token}}

GET /me
Authorization: Bearer {{access_token}}подделка
```

```text output
GET /me
401 Unauthorized
WWW-Authenticate: Bearer
{"detail":"Not authenticated"}

POST /token
200 OK
{"access_token":"eyJhbGciOiJI…","token_type":"bearer"}

GET /me
200 OK
{"привет":"zoya"}

GET /me
401 Unauthorized
WWW-Authenticate: Bearer
{"detail":"Покажи пропуск"}
```

- Вход по стандарту OAuth2 присылает **форму**, а не JSON.
- **`exp`** ограничивает жизнь токена. Просрочен, значит ошибка `ExpiredSignatureError`.
- `current_user` это зависимость: любой маршрут попросит `UserDep` и получит человека.
- `{{access_token}}` в запросах урока подставляет значение из прошлого ответа. Длинный токен урок показывает сокращённо.

```diagram
Клиент <actor> | помнит токен | приложение
/token <step> | проверяет пароль | вход
/me <step> | проверяет подпись | маршрут
---
Клиент -> /token
Клиент -> /me
---
1. Клиент > /token: имя и пароль, один раз
2. /token > Клиент: подписанный токен на 15 минут
3. Клиент > /me: Authorization: Bearer …
4. /me > Клиент: привет, zoya
> Паролем рискуют один раз, дальше работает только токен.
```

```bug pw-q-172
Сервер принимает токен, который подписал сам взломщик. Где дыра?
---
data = jwt.decode(
    token,
    options={"verify_signature": False}, <-
)
> Без проверки подписи токен это просто записка «я начальник». Всегда передавай ключ и список `algorithms`.
```

```pairs pw-q-173
Что лежит в токене
sub = кто это
exp = до какого момента годен
iat = когда выдан
подпись = доказательство, что выдали мы
> Пароль, адрес и диагноз туда не кладут: данные видны всем.
```

```compare fastapi
def me(user: Annotated[str, Depends(current_user)]): ...
=== aspnet
app.MapGet("/me", (ClaimsPrincipal user) => user.Identity!.Name).RequireAuthorization();
> Проверку подключают один раз: `AddAuthentication().AddJwtBearer()`.
=== express
app.get('/me', requireUser, (req, res) => res.json(req.user));
> Токен проверяет промежуточная функция с библиотекой `jose`.
=== django
@login_required
def me(request): ...
> Из коробки вход держится на сессии и куках. Для JWT ставят Simple JWT.
=== spring
http.oauth2ResourceServer(server -> server.jwt(withDefaults()));
> Spring Security проверяет токен до контроллера.
```

```work
Короткий и длинный
Токен живёт минут пятнадцать, потому что отозвать его нельзя: сервер его не помнит. Рядом выдают **refresh token** на недели. Он лежит в базе и в куке `HttpOnly`, и по нему берут новый короткий. Украли, удалили строку в базе. Во многих проектах вход и вовсе отдают готовой службе: Keycloak, Auth0, вход через Google.
```

## Что запомнить

- Хранят отпечаток пароля с солью, не пароль.
- Токен подписан, но не зашифрован, и живёт недолго.
- Пользователя достаёт зависимость, а маршрут просто его просит.
