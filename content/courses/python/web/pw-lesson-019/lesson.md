# async def или просто def

FastAPI принимает оба вида функций. Разница видна, когда функция **ждёт**: ответа базы, чужого сервера, файла.

## Архив Горизонта

Кай поставил чайник и стоял рядом, пока не закипит. Потом поставил суп и стоял рядом. Потом спросил, почему в сутках так мало часов. Чайник тактично промолчал.

## Ждать вместе быстрее

Программа трижды спросит чужую службу погоды. Служба игрушечная, но отвечает с задержкой, как настоящая.

```fastapi run
import asyncio
import time

import httpx2
from fastapi import FastAPI

weather = FastAPI()
cities = ["Порт", "Маяк", "Башня"]


@weather.get("/now")
async def now(city: str):
    await asyncio.sleep(0.1)
    return {"город": city, "градусов": len(city)}


async def main():
    transport = httpx2.ASGITransport(app=weather)
    async with httpx2.AsyncClient(transport=transport, base_url="https://weather.example") as client:
        start = time.perf_counter()
        for city in cities:
            await client.get("/now", params={"city": city})
        in_turn = time.perf_counter() - start

        start = time.perf_counter()
        answers = await asyncio.gather(*[client.get("/now", params={"city": city}) for city in cities])
        together = time.perf_counter() - start

        print("вместе быстрее хотя бы вдвое:", in_turn > together * 2)
        print([answer.json() for answer in answers])


asyncio.run(main())
```

```text output
вместе быстрее хотя бы вдвое: True
[{'город': 'Порт', 'градусов': 4}, {'город': 'Маяк', 'градусов': 4}, {'город': 'Башня', 'градусов': 5}]
```

- **`await`** отпускает программу делать другое, пока ответа нет.
- **`asyncio.gather`** начинает все дела сразу и ждёт всех.
- **HTTPX2** это клиент для запросов к чужим серверам, с `await` и без.

```fill pw-q-191
Два независимых запроса, ждём вместе.
---
user, orders = await asyncio.[[gather|sleep|run]](get_user(), get_orders())
> Если второму запросу нужен ответ первого, `gather` не поможет: придётся по очереди.
```

## Как не остановить всех

Все `async def` живут в одном потоке. Пока одна функция занята и **не отпускает**, остальные стоят.

```fastapi run
import asyncio
import time


async def tick():
    for _ in range(3):
        print("тик")
        await asyncio.sleep(0.01)


async def rude():
    print("грубый: занял всё")
    time.sleep(0.05)
    print("грубый: готов")


async def polite():
    print("вежливый: жду")
    await asyncio.sleep(0.05)
    print("вежливый: готов")


async def main():
    await asyncio.gather(tick(), rude())
    print("---")
    await asyncio.gather(tick(), polite())


asyncio.run(main())
```

```text output
тик
грубый: занял всё
грубый: готов
тик
тик
---
тик
вежливый: жду
тик
тик
вежливый: готов
```

`time.sleep` не отпустил поток, и часы замолчали. С `asyncio.sleep` тикали как ни в чём не бывало.

А обычный **`def`** FastAPI сам отправляет в **пул потоков**. Поэтому медленная, но обычная функция никого не держит.

```pairs pw-q-192
Какую функцию написать
обычная SQLAlchemy, файлы, requests = def
httpx2.AsyncClient, asyncpg, вебсокет = async def
тяжёлый расчёт на минуту = отдельный процесс или очередь
> Сомневаешься, пиши `def`: это безопасно.
```

```quiz pw-q-194
В `async def` вызвали обычную SQLAlchemy, запрос к базе длится секунду. Что почувствуют остальные?
- [ ] Ничего: база на другом сервере
- [x] Все ждут эту секунду
- [ ] Получат ошибку 503
> Ожидание было без `await`, поток занят. Убери слово `async`, и маршрут уйдёт в пул потоков.
```

```bug pw-q-193
Один медленный запрос, и весь сервер замирает. Какая строка держит всех?
---
@app.get("/report")
async def report():
    data = requests.get("https://slow.example").json() <-
    return data
> `requests` не умеет `await` и занимает общий поток. Либо `def report()`, либо `await client.get(...)`.
```

```compare fastapi
answers = await asyncio.gather(first(), second())
=== aspnet
await Task.WhenAll(first, second);
> В .NET `await` освобождает поток пула. Блокировать его тоже вредно, но замрут не все сразу.
=== express
const answers = await Promise.all([first(), second()]);
> Поток тоже один, и тяжёлый цикл точно так же остановит всех.
=== django
answers = await asyncio.gather(first(), second())
> Django умеет `async def`, но значительная часть библиотек пока обычная.
=== spring
CompletableFuture.allOf(first, second).join();
> С виртуальными потоками пишут простой код: ожидание больше не занимает поток системы.
```

```work
Сроки и повторы
Чужой сервер однажды не ответит. Клиенту всегда ставят **timeout**, а повторяют только запросы, которые безопасно повторить. Клиент держат один на приложение, а не создают на каждый запрос: так соединения живут и переиспользуются. Для процессорной работы запускают несколько процессов: `fastapi run --workers 4`.
```

## Что запомнить

- `await` отпускает поток, `time.sleep` и `requests` нет.
- Независимое ожидание объединяют через `asyncio.gather`.
- Обычные библиотеки зовут из `def`: FastAPI уведёт их в пул потоков.
