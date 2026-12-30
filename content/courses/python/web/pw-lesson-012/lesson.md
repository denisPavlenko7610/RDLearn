# Стража у входа: middleware, CORS и свои ошибки

Есть дела, которые касаются всех маршрутов: записать в журнал, измерить время, выдать номер запросу. Для них есть **middleware**, код вокруг каждого запроса.

## Архив Горизонта

Дельта охраняла вход и выдавала каждому бирку. Бирки носили гости, курьеры и один голубь. Голубь теперь числится посетителем номер сорок и имеет право на обед.

## Обернуть запрос

```fastapi run
from fastapi import FastAPI, Request

app = FastAPI()
count = 0


@app.middleware("http")
async def tag(request: Request, call_next):
    global count
    count += 1
    print(f"вошёл №{count}: {request.method} {request.url.path}")
    response = await call_next(request)
    response.headers["X-Request-Id"] = str(count)
    print(f"вышел №{count}: {response.status_code}")
    return response


@app.get("/lunch")
def lunch():
    return "суп"
---
GET /lunch

GET /pigeon
```

```text output
GET /lunch
вошёл №1: GET /lunch
вышел №1: 200
200 OK
X-Request-Id: 1
"суп"

GET /pigeon
вошёл №2: GET /pigeon
вышел №2: 404
404 Not Found
X-Request-Id: 2
{"detail":"Not Found"}
```

- До **`call_next`** запрос идёт внутрь, после него ответ идёт наружу.
- Middleware видит всё, даже `404`.
- `X-Request-Id` попадёт в журнал и к клиенту. По нему потом находят, что случилось.

```order pw-q-121
В каком порядке сработают части?
1. Код до `call_next`
2. Зависимости маршрута
3. Функция маршрута
4. Код после `call_next`
> Как слои луковицы: снаружи внутрь и обратно.
```

```quiz pw-q-122
Проверка «это администратор?» нужна трём маршрутам из ста. Куда её положить?
- [ ] В middleware
- [x] В зависимость
- [ ] В каждый маршрут
> Middleware работает для всех. Избирательное живёт в `Depends`.
```

## CORS: кому можно спрашивать из браузера

Страница с `https://horizont.city` просит данные у `https://api.horizont.city`. Для браузера это **чужой адрес**, и он отдаст ответ странице, только если сервер разрешил.

```fastapi run
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://horizont.city"],
    allow_methods=["GET", "POST"],
)


@app.get("/news")
def news():
    return ["голубь поел"]
---
GET /news
Origin: https://horizont.city

GET /news
Origin: https://evil.example
```

```text output
GET /news
200 OK
Access-Control-Allow-Origin: https://horizont.city
["голубь поел"]

GET /news
200 OK
["голубь поел"]
```

Сервер ответил обоим. Но во втором ответе нет заголовка **`Access-Control-Allow-Origin`**, и браузер спрячет его от чужой страницы.

```bug pw-q-123
Сайт работает, но прочитать ответы API из браузера может любая страница мира. Где дыра?
---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], <-
    allow_methods=["GET"],
)
> Звёздочка разрешает всех. Для открытых справочников это нормально, для своих данных нет.
```

## Одна форма для всех ошибок

Правила дела бросают свои исключения. Чтобы не ловить их в каждом маршруте, назначают **обработчик** один раз.

```fastapi run
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

app = FastAPI()


class LunchError(Exception):
    def __init__(self, reason: str):
        self.reason = reason


@app.exception_handler(LunchError)
async def show(request: Request, error: LunchError):
    return JSONResponse({"code": "lunch", "message": error.reason}, status_code=409)


@app.post("/lunch/{guest}")
def eat(guest: str):
    if guest == "голубь":
        raise LunchError("Голубь уже обедал")
    return {"приятного": guest}
---
POST /lunch/Кай

POST /lunch/голубь
```

```text output
POST /lunch/Кай
200 OK
{"приятного":"Кай"}

POST /lunch/голубь
409 Conflict
{"code":"lunch","message":"Голубь уже обедал"}
```

Так же можно переписать и встроенные ошибки: `RequestValidationError` для `422` и `HTTPException`.

```compare fastapi
@app.middleware("http")
async def tag(request, call_next): ...
=== aspnet
app.Use(async (context, next) => { … await next(); … });
> Та же луковица, и порядок подключения важен.
=== express
app.use((req, res, next) => { next(); });
> После ответа код сам не выполнится: подписываются на событие `finish`.
=== django
class TagMiddleware:
    def __call__(self, request): return self.get_response(request)
> Класс добавляют в список `MIDDLEWARE` в настройках.
=== spring
class TagFilter extends OncePerRequestFilter { … }
> Это фильтр. Ошибки собирают отдельно, в `@RestControllerAdvice`.
```

```work
Что делает middleware в бою
Почти в каждом сервере есть четыре: номер запроса, журнал со временем, CORS и сжатие `GZipMiddleware`. Ограничение частоты запросов чаще ставят раньше, на входном прокси вроде Nginx. А у ошибок договариваются об одной форме: код для программы и текст для человека.
```

## Что запомнить

- Middleware оборачивает каждый запрос.
- CORS разрешает чужим страницам читать ответы.
- `exception_handler` превращает своё исключение в ответ.
