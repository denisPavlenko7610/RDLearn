# Timeout и semaphore

Ограничим два ресурса: сколько ждать и сколько делать одновременно.

## Архив Горизонта

Сорок датчиков опросили разом, и узел связи лёг. На следующий день один молчащий датчик задержал отчёт на час.

## Semaphore: не больше N сразу

```python run
class Pause:
    def __await__(self):
        yield

active, peak = 0, 0
free = 2

async def poll(steps):
    global active, peak, free
    while free == 0:
        await Pause()
    free -= 1
    active += 1
    peak = max(peak, active)
    for _ in range(steps):
        await Pause()
    active -= 1
    free += 1

coros = [poll(2) for _ in range(5)]
while coros:
    for coro in list(coros):
        try:
            coro.send(None)
        except StopIteration:
            coros.remove(coro)
print("одновременно:", peak)
```

```text output
одновременно: 2
```

Semaphore — счётчик свободных мест. Занял место — поработал — вернул. В asyncio это `async with asyncio.Semaphore(2):`, и место возвращается даже при ошибке.

```quiz py-q-237
Зачем ограничивать число одновременных запросов?
- [x] Чтобы не перегрузить сервер и свои ресурсы
- [ ] Чтобы каждый запрос шёл дольше
- [ ] Чтобы не писать await
> Тысяча запросов разом похожа на атаку.
```

## Timeout: не дольше T

```python
import asyncio

async def sensor(delay):
    await asyncio.sleep(delay)
    return "ответ"

async def main():
    for delay in (0.01, 5):
        try:
            print(await asyncio.wait_for(sensor(delay), timeout=0.05))
        except TimeoutError:
            print("нет ответа")

asyncio.run(main())
```

```text
ответ
нет ответа
```

`wait_for` отменяет опоздавшую операцию и бросает `TimeoutError`. С Python 3.11 есть и блок `async with asyncio.timeout(5):` для нескольких ожиданий подряд.

```fill py-q-238
Не больше трёх одновременных запросов.
---
limit = asyncio.Semaphore([[3|0|100]])
> Число задаёт, сколько задач войдут в блок вместе.
```

## Найди ошибку

```python run
free = 1

def use(value):
    global free
    free -= 1
    result = 10 // value
    free += 1
    return result

try:
    use(0)
except ZeroDivisionError:
    print("свободно:", free)
```

```text output
свободно: 0
```

Ошибка случилась между захватом и возвратом, и место потеряно навсегда. Возвращай его в `finally` или пользуйся `async with`.

```work
У каждого похода в сеть есть срок
В библиотеке `requests` срока по умолчанию нет вообще: может ждать вечно. Поэтому `timeout` пишут всегда. Общее правило такое: предел на время, предел на число одновременных и предел на число повторов.
```

## Что запомнить

- Semaphore ограничивает число одновременных операций.
- Timeout ограничивает ожидание одной.
- Занятое место возвращают при любом исходе.
