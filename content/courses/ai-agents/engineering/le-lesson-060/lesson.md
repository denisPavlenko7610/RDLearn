# Сервис вокруг модели

Скрипт с вызовом модели и сервис для людей различаются как табуретка и мост. Модель отвечает то за секунду, то за минуту, иногда отказывает, иногда берёт деньги дважды. Сервис должен остаться предсказуемым вокруг непредсказуемого. Соберём его слоями.

## Архив Горизонта

Рен построил мостик к помощнику: одна доска. Пока по ней шёл один Рен, доска держала. В день открытия порта на доску встали двести человек. Теперь у Рена есть чертёж.

## Три слоя

```diagram
Маршрут <step> | проверить запрос, ответить кодом

Правила <step> | история, лимиты, инструменты

Порт модели <interface> | метод answer

Поставщик А <class> | настоящий
Поставщик Б <class> | запасной
Подделка <class> | для тестов
---
Маршрут -> Правила
Правила -> Порт модели
Поставщик А -> Порт модели: выполняет
Поставщик Б -> Порт модели: выполняет
Подделка -> Порт модели: выполняет
---
1. Маршрут > Правила: Маршрут знает о HTTP и ничего о моделях.
2. Правила > Порт модели: Правила знают, что кто-то умеет отвечать, но не кто.
3. Поставщик А > Порт модели: Чужая библиотека живёт только здесь.
> Смена поставщика это новый класс, а не поиск по всему проекту.
```

```fastapi run
import asyncio

from fastapi import Depends, FastAPI
from pydantic import BaseModel, Field


class Ask(BaseModel):
    text: str = Field(min_length=1, max_length=2000)


class Answer(BaseModel):
    text: str
    tokens: int


class FakeModel:
    async def answer(self, text: str) -> Answer:
        await asyncio.sleep(0.01)
        return Answer(text=f"Про «{text}» расскажу позже", tokens=len(text))


app = FastAPI()


def get_model():
    return FakeModel()


@app.post("/ask")
async def ask(body: Ask, model=Depends(get_model)) -> Answer:
    return await model.answer(body.text)
---
POST /ask
{"text": "рейс 7"}

POST /ask
{"text": ""}
```

```text output
POST /ask
200 OK
{"text":"Про «рейс 7» расскажу позже","tokens":6}

POST /ask
422 Unprocessable Entity
{"detail":[{"type":"string_too_short","loc":["body","text"],"msg":"String should have at least 1 character","input":"","ctx":{"min_length":1}}]}
```

Пустой вопрос до модели не дошёл: его остановила схема, и он ничего не стоил.

```quiz le-q-6001
Зачем модель приходит через `Depends`, а не создаётся внутри функции?
- [x] В тестах подставляют подделку, а в работе один клиент служит всем запросам
- [ ] Так быстрее отвечает модель
- [ ] Иначе FastAPI не запустится
> Тест с настоящей моделью медленный, платный и каждый раз другой.
```

## Один клиент на всю жизнь

Клиент поставщика держит открытые соединения. Создавать его на каждый запрос значит каждый раз заново здороваться. Его заводят при старте и закрывают в конце.

```python
from contextlib import asynccontextmanager

@asynccontextmanager
async def lifespan(app):
    app.state.model = Model(timeout=30, max_retries=2)
    yield
    await app.state.model.close()

app = FastAPI(lifespan=lifespan)
```

```bug le-q-6002
Под нагрузкой сервис замирает целиком, хотя процессор свободен. Какая строка виновата?
---
@app.post("/ask")
async def ask(body: Ask):
    answer = sync_client.create(text=body.text) <-
    return answer
> Обычный вызов внутри `async def` держит весь цикл событий: двадцать секунд не отвечает **никто**. Нужен асинхронный клиент или простой `def`.
```

## Чужая ошибка, свой код

Поставщик отказал. Человеку незачем видеть его внутренности, а странице важно знать, стоит ли **повторить**.

```fastapi run
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse


class ModelBusy(Exception):
    def __init__(self, wait: int):
        self.wait = wait


class ModelRefused(Exception):
    pass


app = FastAPI()


@app.exception_handler(ModelBusy)
async def busy(request: Request, error: ModelBusy):
    return JSONResponse({"code": "busy", "text": "Много вопросов, попробуйте чуть позже"},
                        status_code=503, headers={"Retry-After": str(error.wait)})


@app.exception_handler(ModelRefused)
async def refused(request: Request, error: ModelRefused):
    return JSONResponse({"code": "refused", "text": "С этим вопросом не помогу"}, status_code=422)


@app.post("/ask/{mood}")
async def ask(mood: str):
    if mood == "busy":
        raise ModelBusy(wait=5)
    if mood == "refused":
        raise ModelRefused
    return {"text": "ответ"}
---
POST /ask/busy

POST /ask/refused

POST /ask/good
```

```text output
POST /ask/busy
503 Service Unavailable
Retry-After: 5
{"code":"busy","text":"Много вопросов, попробуйте чуть позже"}

POST /ask/refused
422 Unprocessable Entity
{"code":"refused","text":"С этим вопросом не помогу"}

POST /ask/good
200 OK
{"text":"ответ"}
```

```pairs le-q-6003
Соедини случай и код ответа.
Поставщик перегружен, стоит повторить = 503 и Retry-After
Человек исчерпал свой предел = 429
Вопрос слишком длинный = 422
Модель не успела за отведённое время = 504
> По коду страница решает сама: подождать, показать подсказку или сдаться.
```

## Не заплатить дважды

Телефон в лифте отправил вопрос, ответа не дождался и отправил снова. Сервис честно ответит дважды и дважды заплатит. Помогает **ключ запроса**: страница придумывает его один раз и повторяет вместе с вопросом.

```fastapi run
from fastapi import FastAPI, Header

app = FastAPI()
done: dict[str, dict] = {}
spent = 0


@app.post("/ask")
async def ask(idempotency_key: str = Header()):
    global spent
    if idempotency_key not in done:
        spent += 1
        done[idempotency_key] = {"text": f"ответ {spent}"}
    return done[idempotency_key] | {"paid": spent}
---
POST /ask
Idempotency-Key: а1

POST /ask
Idempotency-Key: а1

POST /ask
Idempotency-Key: б2
```

```text output
POST /ask
200 OK
{"text":"ответ 1","paid":1}

POST /ask
200 OK
{"text":"ответ 1","paid":1}

POST /ask
200 OK
{"text":"ответ 2","paid":2}
```

Второй запрос получил тот же ответ бесплатно. В настоящем сервисе словарь заменяет таблица с уникальным ключом и сроком жизни.

```quiz le-q-6004
Два одинаковых запроса пришли **одновременно**, ответа ещё нет. Спасёт ли словарь?
- [ ] Да, ключ ведь один
- [x] Нет: оба увидят, что ключа нет, и оба пойдут к модели
- [ ] Да, если сервер быстрый
> Сначала записывают ключ со статусом «в работе», и только тот, у кого запись удалась, идёт к модели.
```

## Жив и готов

Две проверки, два вопроса. **Жив** ли процесс: не завис ли он сам. **Готов** ли принимать людей: открыта ли база.

```fastapi run
from fastapi import FastAPI, Response

app = FastAPI()
base_works = False


@app.get("/healthz")
async def alive():
    return {"alive": True}


@app.get("/readyz")
async def ready(response: Response):
    if not base_works:
        response.status_code = 503
    return {"base": base_works}
---
GET /healthz

GET /readyz
```

```text output
GET /healthz
200 OK
{"alive":true}

GET /readyz
503 Service Unavailable
{"base":false}
```

```quiz le-q-6005
Поставщик модели лежит. Что должна ответить проверка «жив»?
- [x] Что процесс жив: перезапуск нашего сервиса поставщика не починит
- [ ] Что процесс мёртв
- [ ] Ничего
> Иначе система начнёт перезапускать здоровые копии по кругу, и к чужой аварии добавится своя.
```

```fill le-q-6006
Общий срок на весь ответ короче, чем терпение человека.
---
async with asyncio.[[timeout|sleep|gather]](45):
    return await service.answer(body)
> Повторы, инструменты и вторая попытка вместе должны уложиться в этот срок.
```

```order le-q-6007
Запрос вошёл в сервис. Расставь путь.
1. узнать, кто это, и проверить его предел
2. проверить форму вопроса
3. занять ключ запроса
4. собрать историю и позвать модель со сроком
5. сохранить ответ, токены и версию промпта
6. ответить
> Дешёвые проверки впереди. Деньги тратятся только на четвёртом шаге.
```

```work
Сервис важнее модели
В вакансиях AI-инженера FastAPI, PostgreSQL и Docker стоят рядом с агентами не случайно. Большая часть кода вокруг помощника обычная: вход, лимиты, история, ошибки, журнал. На собеседовании часто просят «спроектировать чат-сервис», и слушают как раз это: где хранится история, что будет при отказе поставщика, как не заплатить дважды. Про промпт спросят в конце, если останется время.
```

## Что запомнить

- Маршрут, правила и поставщик живут отдельно, модель приходит снаружи.
- Чужие ошибки переводятся в свои коды: повторить, подождать или исправить.
- Ключ запроса спасает от двойной оплаты, а «жив» и «готов» это разные вопросы.
