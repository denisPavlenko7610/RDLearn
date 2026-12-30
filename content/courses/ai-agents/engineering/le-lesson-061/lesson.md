# Ответ по словам

Двадцать секунд пустого экрана и двадцать секунд появляющихся слов это одно и то же время и два разных чувства. Поэтому ответы отдают **потоком**. Технология простая, SSE, а вот мелочей вокруг хватает: обрыв, отмена, ошибка на середине, сервер, который копит слова.

## Архив Горизонта

Иона диктовала радиограмму с корабля. Связь пропала на слове «груз». На берегу три дня спорили, что было дальше: «груз цел» или «груз сбежал». С тех пор каждое слово передают с номером.

## Два времени

Смотрят на два числа: сколько до **первого** слова и сколько слов в секунду потом.

```fastapi run
import asyncio

async def model(words, first, each):
    await asyncio.sleep(first)
    for word in words:
        yield word
        await asyncio.sleep(each)

async def measure():
    clock = asyncio.get_running_loop().time
    started, first, count = clock(), None, 0
    async for _ in model("рейс семь уходит в полдень".split(), 1.2, 0.05):
        first = first or clock() - started
        count += 1
    print(f"первое слово: {first:.2f} с, весь ответ: {clock() - started:.2f} с, слов: {count}")

asyncio.run(measure())
```

```text output
первое слово: 1.20 с, весь ответ: 1.45 с, слов: 5
```

```quiz le-q-6101
Что сильнее влияет на время до первого слова?
- [x] Длина запроса, поиск и очередь перед моделью
- [ ] Длина ответа
- [ ] Скорость экрана
> Всё, что происходит до модели, человек проводит перед пустым экраном. Поэтому шаги показывают: «ищу в правилах…».
```

## Не просто слова

В потоке едут не только слова: шаги, источники, конец с ценой. Каждому событию дают **тип** и номер. Данные описываем классами: страница знает форму заранее.

```fastapi run
import asyncio

from fastapi import FastAPI
from fastapi.sse import EventSourceResponse, ServerSentEvent
from pydantic import BaseModel


class Text(BaseModel):
    text: str


class Done(BaseModel):
    tokens: int
    sources: list[str]


app = FastAPI()


@app.get("/ask", response_class=EventSourceResponse)
async def ask():
    yield ServerSentEvent(event="step", data=Text(text="ищу в правилах"), id="1")
    await asyncio.sleep(0.02)
    for number, word in enumerate(["Рейс", " семь", " в полдень"], 2):
        yield ServerSentEvent(event="word", data=Text(text=word), id=str(number))
    yield ServerSentEvent(event="done", data=Done(tokens=9, sources=["правила, стр. 4"]), id="5")
---
GET /ask
```

```text output
GET /ask
200 OK
Content-Type: text/event-stream; charset=utf-8
Cache-Control: no-cache
event: step
data: {"text":"ищу в правилах"}
id: 1
event: word
data: {"text":"Рейс"}
id: 2
event: word
data: {"text":" семь"}
id: 3
event: word
data: {"text":" в полдень"}
id: 4
event: done
data: {"tokens":9,"sources":["правила, стр. 4"]}
id: 5
```

```pairs le-q-6102
Соедини событие и что с ним делает страница.
step = показывает «ищу в правилах» вместо пустоты
word = дописывает текст
done = убирает мигание, рисует источники
error = говорит, что ответ оборвался, и предлагает повторить
> Без явного `done` страница не отличит конец ответа от обрыва связи.
```

## Ошибка на середине

Код 200 уже ушёл вместе с первым словом. Назад его не забрать, поэтому беда едет таким же событием.

```fastapi run
from fastapi import FastAPI
from fastapi.sse import EventSourceResponse, ServerSentEvent

app = FastAPI()


async def model():
    yield "Рейс"
    yield " семь"
    raise ConnectionError("поставщик закрыл связь")


@app.get("/ask", response_class=EventSourceResponse)
async def ask():
    try:
        async for word in model():
            yield ServerSentEvent(event="word", raw_data=word)
        yield ServerSentEvent(event="done", data={})
    except ConnectionError:
        yield ServerSentEvent(event="error", data={"code": "broken", "retry": True})
---
GET /ask
```

```text output
GET /ask
200 OK
Content-Type: text/event-stream; charset=utf-8
Cache-Control: no-cache
event: word
data: Рейс
event: word
data:  семь
event: error
data: {"code": "broken", "retry": true}
```

```bug le-q-6103
При обрыве человек видит половину ответа и думает, что это весь ответ. Чего не хватает?
---
async def ask():
    try:
        async for word in model():
            yield word
    except ConnectionError:
        log.error("обрыв") <-
> Ошибка осталась в журнале, странице о ней не сказали. Поток просто закончился, как удачный.
```

## Человек ушёл

Вкладку закрыли, а модель пишет дальше и считает деньги. FastAPI остановит генератор, когда связь пропала, но вызов модели надо закрыть **самому**: в `finally`.

```fastapi run
import asyncio

class Stream:
    def __init__(self):
        self.closed, self.made = False, 0

    async def words(self):
        while True:
            self.made += 1
            yield "слово"
            await asyncio.sleep(0)

    async def close(self):
        self.closed = True

async def respond(stream):
    try:
        async for word in stream.words():
            yield word
    finally:
        await stream.close()

async def main():
    stream = Stream()
    reply = respond(stream)
    for _ in range(3):
        await anext(reply)
    await reply.aclose()
    print("слов создано:", stream.made, "связь закрыта:", stream.closed)

asyncio.run(main())
```

```text output
слов создано: 3 связь закрыта: True
```

```predict le-q-6104
Человек ушёл на пятом слове из пятисот, вызов не закрыли. Сколько слов оплачено зря?
---
print(500 - 5)
= 495
> На одном ответе копейки. На тысяче уходов в день уже заметная строка в счёте.
```

## Продолжить с места

Связь моргнула. Браузерный `EventSource` подключится сам и пришлёт `Last-Event-ID`: номер последнего, что видел. Но для этого слова нужно где-то **хранить**. Поэтому ответ пишет отдельная работа, а подключения только читают.

```fastapi run
from fastapi import FastAPI, Header
from fastapi.sse import EventSourceResponse, ServerSentEvent

app = FastAPI()
SAVED = {"17": ["Рейс", " семь", " в", " полдень"]}


@app.get("/answers/{answer_id}", response_class=EventSourceResponse)
async def read(answer_id: str, last_event_id: int = Header(default=0)):
    for number, word in enumerate(SAVED[answer_id][last_event_id:], last_event_id + 1):
        yield ServerSentEvent(event="word", raw_data=word, id=str(number))
---
GET /answers/17
Last-Event-ID: 2
```

```text output
GET /answers/17
200 OK
Content-Type: text/event-stream; charset=utf-8
Cache-Control: no-cache
event: word
data:  в
id: 3
event: word
data:  полдень
id: 4
```

```quiz le-q-6105
Что ещё даёт отдельная работа, кроме продолжения?
- [ ] Модель отвечает быстрее
- [x] Можно открыть тот же ответ с телефона, и обрыв связи не обрывает работу
- [ ] Ответ становится короче
> Зато теперь отмену надо присылать отдельно: закрытая вкладка больше не значит «не нужно».
```

## Кто копит слова

На твоём компьютере слова бегут по одному, а на сервере приходят одной кучей через двадцать секунд. Обычно виноват посредник: nginx, сжатие или облачный балансировщик **копит** ответ, прежде чем отдать.

```fill le-q-6106
Nginx понимает просьбу не копить прямо из заголовка ответа.
---
response.headers["X-Accel-Buffering"] = "[[no|yes|gzip]]"
> И ещё одна мелочь: раз в 15 секунд посылают пустой комментарий, чтобы посредник не закрыл «молчащую» связь. FastAPI делает это за тебя.
```

## Проверить до показа

Ограничители из прошлого раздела смотрели на **готовый** ответ. А здесь слова уже на экране. Компромисс: держать у себя небольшой хвост и проверять его целиком, прежде чем отпустить.

```fastapi run
def release(chunks, bad, tail):
    buffer = ""
    for chunk in chunks:
        buffer += chunk
        if bad in buffer:
            yield buffer[: buffer.index(bad)] + "[скрыто]"
            return
        if len(buffer) > tail:
            yield buffer[:-tail]
            buffer = buffer[-tail:]
    yield buffer

print(list(release(["Код от ", "двери: 20", "77, не ", "говори"], "2077", tail=4)))
print(list(release(["Рейс ", "в полдень"], "2077", tail=4)))
```

```text output
['Код', ' от двери', ': [скрыто]']
['Р', 'ейс в пол', 'день']
```

Секрет пришёл двумя кусками, но ни один не проскочил: хвост длиной с сам секрет держали у себя.

```order le-q-6107
Ответ «приходит кучей». Расставь поиск причины.
1. проверить сервис напрямую, минуя посредников
2. убедиться, что модель сама отдаёт поток
3. посмотреть на буфер посредника
4. выключить сжатие для этого адреса
> Команда `curl -N` показывает поток без задержек со стороны самой программы.
```

```work
Не всё нужно лить потоком
Поток хорош для длинного текста, который читает человек. Для кнопки «определить тему письма» он только мешает: ответ короткий, нужен целиком и по схеме. Для ответа с деньгами и ценами часто честнее показать шаги потоком, а сам текст отдать сразу после проверки. Спроси себя: будет ли человек читать это по мере появления? Нет, значит, поток не нужен.
```

## Что запомнить

- Время до первого слова важнее полного, а шаги показывают до слов.
- События имеют тип и номер, ошибка и конец приходят отдельными событиями.
- Ушёл человек, закрой вызов модели; нужно продолжение, храни слова отдельно.
