# Когда main.py стал длинным

Сто маршрутов в одном файле это уже не сервер, а роман. **`APIRouter`** работает как маленькое приложение: собирает маршруты одной темы, а главный файл подключает их все.

## Архив Горизонта

Аравинд хранил все чертежи города в одном рулоне. Чтобы найти кран на кухне, рулон раскатывали от мэрии до порта. Троллейбусы ходили по чертежу канализации.

## Два файла

```fastapi run
# main.py
from fastapi import FastAPI

from routers.pipes import router as pipes

app = FastAPI()
app.include_router(pipes)


@app.get("/health")
def health():
    return "живём"


# routers/pipes.py
from fastapi import APIRouter

router = APIRouter(prefix="/pipes", tags=["трубы"])


@router.get("/")
def read_all():
    return ["холодная", "горячая"]


@router.get("/{name}")
def read_one(name: str):
    return {"труба": name}
---
GET /pipes/

GET /pipes/горячая

GET /health
```

```text output
GET /pipes/
200 OK
["холодная","горячая"]

GET /pipes/горячая
200 OK
{"труба":"горячая"}

GET /health
200 OK
"живём"
```

Строка вида `# routers/pipes.py` в уроках начинает новый файл. В проекте это настоящие файлы в папках.

- **`prefix`** добавляется ко всем адресам роутера.
- `tags` соберёт их в группу на `/docs`.
- Без **`include_router`** роутер ни на что не отвечает.

```quiz pw-q-101
У роутера `prefix="/pipes"`, а маршрут `@router.get("/pipes/all")`. По какому адресу он живёт?
- [ ] `/pipes/all`
- [x] `/pipes/pipes/all`
- [ ] `/all`
> Префикс приклеивается всегда. В самом роутере пишут только хвост адреса.
```

## Общий замок на роутер

Зависимость, которая нужна всем маршрутам темы, ставят один раз.

```fastapi run
from typing import Annotated

from fastapi import APIRouter, Depends, FastAPI, Header, HTTPException


def only_plumber(x_role: Annotated[str, Header()] = "") -> None:
    if x_role != "plumber":
        raise HTTPException(403, "Вентиль только для сантехника")


router = APIRouter(prefix="/valves", dependencies=[Depends(only_plumber)])


@router.post("/{number}/close")
def close(number: int):
    return {"закрыт": number}


app = FastAPI()
app.include_router(router)
---
POST /valves/3/close

POST /valves/3/close
X-Role: plumber
```

```text output
POST /valves/3/close
403 Forbidden
{"detail":"Вентиль только для сантехника"}

POST /valves/3/close
200 OK
{"закрыт":3}
```

## Как раскладывают папки

```text
app/
├── main.py          собирает приложение
├── settings.py      настройки
├── db.py            соединение с базой
├── pipes/
│   ├── routes.py    адреса и коды
│   ├── models.py    модели Pydantic
│   └── service.py   правила, без FastAPI
└── valves/
    └── …
```

Главное разделение: **маршрут знает про HTTP, сервис знает про дело**. Сервис не бросает `HTTPException`, он вообще не слышал про коды.

```pairs pw-q-102
Куда положить код
Разобрать адрес и выбрать код ответа = routes.py
Описать тело запроса = models.py
Решить, можно ли закрыть вентиль = service.py
Подключить роутеры = main.py
> По такой карте новичок находит нужный файл за минуту.
```

```bug pw-q-103
При запуске ошибка `cannot import name 'router'` из-за круга. Какая строка его замкнула?
---
# main.py
from routers.pipes import router
app = FastAPI()

# routers/pipes.py
from main import app <-
router = APIRouter()
> Главный файл знает о роутерах, но не наоборот. Общее выносят в третий файл.
```

```compare fastapi
router = APIRouter(prefix="/pipes")
app.include_router(router)
=== aspnet
var pipes = app.MapGroup("/pipes"); pipes.MapGet("/", ReadAll);
> Группа маршрутов с общим префиксом. Замок ставят `RequireAuthorization()`.
=== express
const pipes = express.Router(); app.use('/pipes', pipes);
> Почти одинаково: роутер и место, куда его подключить.
=== django
path("pipes/", include("pipes.urls"))
> Проект делят на приложения, у каждого свой файл `urls.py`.
=== spring
@RestController @RequestMapping("/pipes") class PipesController { … }
> Тему собирает класс, подключать его не нужно: Spring найдёт сам.
```

```work
Делить по темам, а не по видам
Папки `routes`, `models`, `services` на весь проект удобны, пока тем пять. На пятидесяти правка одной кнопки открывает три дальних папки. Поэтому большие команды кладут рядом то, что меняется вместе: папка на тему. Файл запуска указывают в `pyproject.toml`: `[tool.fastapi] entrypoint = "app.main:app"`.
```

## Что запомнить

- `APIRouter` собирает маршруты темы, `include_router` их подключает.
- Префикс, теги и общий замок задают на роутере.
- Правила дела живут отдельно от HTTP.
