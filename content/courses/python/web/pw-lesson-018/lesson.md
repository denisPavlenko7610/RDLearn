# Войти можно, трогать нельзя

**Аутентификация** отвечает на вопрос «кто ты?». **Авторизация** на вопрос «а тебе это можно?». Первое ты уже умеешь, теперь второе.

## Архив Горизонта

Рену выдали пропуск во все двери, чтобы он не застревал в лифте. Теперь у Рена есть свой кабинет, два чужих и должность, которую он придумал сам. На двери написано «Директор двери».

## Зависимость с параметром

Роль нужна разная, поэтому делаем функцию, которая **создаёт** зависимость.

```fastapi run
from typing import Annotated

from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel


class User(BaseModel):
    name: str
    roles: set[str]


users = {
    "vera": User(name="Вера", roles={"admin", "editor"}),
    "ren": User(name="Рен", roles={"guest"}),
}
app = FastAPI()


def current_user(authorization: Annotated[str, Header()] = "") -> User:
    user = users.get(authorization.removeprefix("Bearer "))
    if user is None:
        raise HTTPException(401, "Представься")
    return user


def require(role: str):
    def check(user: Annotated[User, Depends(current_user)]) -> User:
        if role not in user.roles:
            raise HTTPException(403, f"Нужна роль {role}")
        return user

    return check


@app.delete("/doors/{number}", dependencies=[Depends(require("admin"))])
def remove(number: int):
    return {"снята": number}


@app.post("/news")
def publish(user: Annotated[User, Depends(require("editor"))]):
    return {"автор": user.name}
---
DELETE /doors/3

DELETE /doors/3
Authorization: Bearer ren

DELETE /doors/3
Authorization: Bearer vera

POST /news
Authorization: Bearer vera
```

```text output
DELETE /doors/3
401 Unauthorized
{"detail":"Представься"}

DELETE /doors/3
403 Forbidden
{"detail":"Нужна роль admin"}

DELETE /doors/3
200 OK
{"снята":3}

POST /news
200 OK
{"автор":"Вера"}
```

Чтобы не отвлекаться, вместо настоящего токена здесь имя. Проверку подписи ты уже знаешь.

```pairs pw-q-181
Какой код вернуть
401 = не знаем, кто это
403 = знаем, но нельзя
404 = нельзя, и знать об этом не надо
> Код 401 значит «войди», 403 значит «вход не поможет».
```

## Чужая запись

Роль не спасёт от самой частой дыры: человек вошёл честно и поменял номер в адресе. Это называют **IDOR**, доступ к чужому объекту.

```fastapi run
from typing import Annotated

from fastapi import Depends, FastAPI, Header, HTTPException

app = FastAPI()
letters = {
    1: {"owner": "ren", "text": "Купить торт"},
    2: {"owner": "vera", "text": "Уволить Рена?"},
}


def current_user(x_user: Annotated[str, Header()]) -> str:
    return x_user


def own_letter(letter_id: int, user: Annotated[str, Depends(current_user)]) -> dict:
    letter = letters.get(letter_id)
    if letter is None or letter["owner"] != user:
        raise HTTPException(404, "Письма нет")
    return letter


@app.get("/unsafe/{letter_id}")
def unsafe(letter_id: int, user: Annotated[str, Depends(current_user)]):
    return letters[letter_id]


@app.get("/letters/{letter_id}")
def safe(letter: Annotated[dict, Depends(own_letter)]):
    return letter
---
GET /unsafe/2
X-User: ren

GET /letters/2
X-User: ren

GET /letters/1
X-User: ren
```

```text output
GET /unsafe/2
200 OK
{"owner":"vera","text":"Уволить Рена?"}

GET /letters/2
404 Not Found
{"detail":"Письма нет"}

GET /letters/1
200 OK
{"owner":"ren","text":"Купить торт"}
```

На чужое письмо ответ **`404`**, а не `403`: незачем подсказывать, что оно существует.

```quiz pw-q-182
Кнопку «Удалить» спрятали от гостей на странице. Этого достаточно?
- [ ] Да, гость её не нажмёт
- [x] Нет, запрос можно отправить и без кнопки
- [ ] Да, если страница на HTTPS
> Интерфейс прячет лишнее ради удобства. Решает всегда сервер.
```

```bug pw-q-183
Любой вошедший может сделать себя администратором. Какая строка это позволила?
---
class Profile(BaseModel):
    name: str
    roles: set[str] = {"guest"} <-

@app.put("/me")
def update(profile: Profile, user: UserDep):
    save(user, profile)
> Роль приняли из тела запроса. Во входной модели не должно быть полей, которыми человек не распоряжается.
```

```compare fastapi
@app.delete("/doors/{number}", dependencies=[Depends(require("admin"))])
=== aspnet
app.MapDelete("/doors/{id}", Remove).RequireAuthorization("AdminOnly");
> Правила называют политиками и описывают в `AddAuthorization`.
=== express
app.delete('/doors/:id', requireRole('admin'), remove);
> Функция создаёт промежуточную функцию, почти как здесь.
=== django
@permission_required("doors.delete_door")
> Права на создание, правку и удаление Django заводит для каждой таблицы сам.
=== spring
@PreAuthorize("hasRole('ADMIN')") void remove(int id) { … }
> Аннотация понимает выражения, можно сравнить и владельца.
```

```work
Как не забыть про замок
Опаснее всего новый маршрут, на который забыли повесить проверку. Поэтому делают наоборот: весь роутер закрыт, а открытое помечают отдельно. И пишут один тест, который обходит все адреса без токена и ждёт `401` от каждого. Забыл замок, сборка красная.
```

## Что запомнить

- `401` это «кто ты», `403` это «тебе нельзя».
- Роль проверяет зависимость, созданная функцией.
- У каждой записи проверяют владельца, чужая это `404`.
