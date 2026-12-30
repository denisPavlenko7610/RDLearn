# Timeout и semaphore

Ограничим два ресурса: сколько ждать и сколько делать одновременно.

## Архив Горизонта

Сорок датчиков опросили разом, и узел связи лёг. На следующий день один молчащий датчик задержал отчёт на час.

## Сорок вопросов разом

`gather` честно отправит всё сразу. Посмотрим, сколько запросов висит одновременно.

```python run
import asyncio

active = peak = 0

async def poll(n):
    global active, peak
    active += 1
    peak = max(peak, active)
    await asyncio.sleep(0.1)
    active -= 1

async def main():
    await asyncio.gather(*(poll(n) for n in range(40)))
    print("одновременно:", peak)

asyncio.run(main())
```

```text output
одновременно: 40
```

Сервер столько не выдержит. Нужен вахтёр у двери: внутрь не больше пяти.

**Semaphore** — счётчик свободных мест. Вошёл — место занято, вышел — освободилось. Мест нет — ждёшь.

```python run
import asyncio
import time

active = peak = 0

async def poll(n, limit):
    global active, peak
    async with limit:
        active += 1
        peak = max(peak, active)
        await asyncio.sleep(0.1)
        active -= 1

async def main():
    limit = asyncio.Semaphore(5)
    start = time.perf_counter()
    await asyncio.gather(*(poll(n, limit) for n in range(40)))
    print("одновременно:", peak)
    print("прошло", round(time.perf_counter() - start, 1))

asyncio.run(main())
```

```text output
одновременно: 5
прошло 0.8
```

```quiz py-q-814
Почему вышло 0,8 секунды?
- [ ] Случайно
- [x] 40 вопросов по 5 — это 8 заходов по 0,1
- [ ] 40 · 0,1
> Быстрее, чем по одному, и не так опасно, как все сразу.
```

```quiz py-q-237
Зачем ограничивать число одновременных запросов?
- [x] Чтобы не перегрузить сервер и свои ресурсы
- [ ] Чтобы каждый запрос шёл дольше
- [ ] Чтобы не писать await
> Тысяча запросов разом похожа на атаку.
```

```fill py-q-238
Не больше трёх одновременных запросов.
---
limit = asyncio.Semaphore([[3|0|100]])
> Число задаёт, сколько задач войдут в блок вместе.
```

```walk
async def poll(n, limit):
    async with limit:
        return await fetch(n)
---
Задача запущена, но в дверь ещё не вошла
> 1
Есть место — входим, нет — ждём здесь
> 2
Работаем. При выходе, даже с ошибкой, место вернётся само
> 3
```

```bug
Ограничение не работает: все сорок снова идут разом. Где ошибка?
---
async def poll(n):
    limit = asyncio.Semaphore(5)  <-
    async with limit:
        await fetch(n)
> У каждого своя дверь. Semaphore создают один раз и передают всем.
```

## Не ждать вечно

Датчик молчит, а программа терпеливо ждёт. Поставим предел.

```python run
import asyncio

async def sensor(delay):
    await asyncio.sleep(delay)
    return "ответ"

async def main():
    for delay in (0.1, 50):
        try:
            async with asyncio.timeout(1):
                print(await sensor(delay))
        except TimeoutError:
            print("нет ответа")

asyncio.run(main())
```

```text output
ответ
нет ответа
```

Опоздавшая операция не просто забыта, а **отменена**: `finally` внутри неё сработает.

```predict py-q-815
Что выведет программа?
---
import asyncio

async def slow():
    try:
        await asyncio.sleep(100)
    finally:
        print("убрал за собой")

async def main():
    try:
        await asyncio.wait_for(slow(), timeout=1)
    except TimeoutError:
        print("время вышло")

asyncio.run(main())
= убрал за собой
= время вышло
> `wait_for` — то же самое для одного ожидания.
```

```pairs
Соедини, что ограничиваем, с инструментом.
сколько сразу = Semaphore
как долго один = timeout вокруг одного запроса
как долго всё вместе = timeout вокруг gather
сколько раз = цикл с попытками
> Обычно нужны все четыре.
```

```quiz py-q-816
Какой предел поставить датчику, который обычно отвечает за 0,2 секунды?
- [x] Секунду-две: с запасом, но не вечность
- [ ] 0,2 секунды ровно
- [ ] Час
> Слишком маленький предел сам создаёт ошибки, слишком большой ничего не даёт.
```

## Место, которое не вернули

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

Ошибка случилась между «занял» и «вернул», и место потеряно навсегда. Поэтому берут `async with`, а не `acquire` и `release` руками.

```quiz py-q-817
Через час работы программа замерла: все ждут места. Что случилось?
- [ ] Сервер выключен
- [x] Места терялись при ошибках, пока не кончились
- [ ] Кончилась память
> Такое ищут долго: программа жива, а ничего не делает.
```

## Повторить с паузой

Не ответил — подожди и спроси ещё. Каждый раз пауза дольше, чтобы не добивать уставший сервер.

```python run
import asyncio

answers = iter([None, None, "21°"])

async def ask():
    answer = next(answers)
    if answer is None:
        raise ConnectionError("нет связи")
    return answer

async def with_retry(attempts=4, pause=0.1):
    for attempt in range(1, attempts + 1):
        try:
            return await ask()
        except ConnectionError as error:
            if attempt == attempts:
                raise
            print(f"попытка {attempt}: {error}, жду {pause:.1f}")
            await asyncio.sleep(pause)
            pause *= 2

print(asyncio.run(with_retry()))
```

```text output
попытка 1: нет связи, жду 0.1
попытка 2: нет связи, жду 0.2
21°
```

```quiz py-q-818
Зачем к паузе ещё добавляют немного случайности?
- [ ] Чтобы было дольше
- [x] Чтобы тысяча программ не проснулась в одну и ту же секунду
- [ ] Для красоты
> Иначе сервер поднимется и тут же упадёт под общим напором.
```

```quiz py-q-819
Какой запрос нельзя просто повторять?
- [x] «Списать 100 монет»: первый мог дойти, а потерялся только ответ
- [ ] «Показать погоду»
- [ ] «Показать остаток»
> Таким запросам дают уникальный номер, чтобы сервер узнал повтор.
```

```predict py-q-820
Что выведет программа?
---
pause = 0.5
total = 0
for attempt in range(4):
    total += pause
    pause = min(pause * 2, 3)
print(total, pause)
= 6.5 3
> 0,5 + 1 + 2 + 3. Рост остановили на трёх секундах.
```

## Где поставить предел времени

```python run crash
import asyncio

async def poll(limit):
    async with asyncio.timeout(1):
        async with limit:
            await asyncio.sleep(0.6)
            print("готово")

async def main():
    limit = asyncio.Semaphore(1)
    await asyncio.gather(poll(limit), poll(limit))

asyncio.run(main())
```

Второй датчик ни в чём не виноват: он полсекунды стоял в очереди, и это время вычли из его предела.

```quiz py-q-821
Как исправить?
- [ ] Увеличить предел до часа
- [ ] Убрать `Semaphore`
- [x] Поставить `timeout` внутри `async with limit`
> Тогда отсчёт начнётся, когда датчик вошёл в дверь.
```

```order
Собери запрос с ограничением мест и времени.
1. async def poll(name, limit):
2.     async with limit:
3.         async with asyncio.timeout(2):
4.             return await fetch(name)
> Сначала место, потом часы.
```

## Узел связи цел

Сорок датчиков, по восемь за раз, секунда на каждого. Молчащие не задерживают отчёт.

```python run
import asyncio
import time

SILENT = {7, 23}
active = peak = 0

async def fetch(number):
    await asyncio.sleep(60 if number in SILENT else 0.1)
    return 20 + number % 5

async def poll(number, limit):
    global active, peak
    async with limit:
        active += 1
        peak = max(peak, active)
        try:
            async with asyncio.timeout(1):
                return await fetch(number)
        except TimeoutError:
            return None
        finally:
            active -= 1

async def main():
    limit = asyncio.Semaphore(8)
    start = time.perf_counter()
    values = await asyncio.gather(*(poll(n, limit) for n in range(1, 41)))
    silent = [n for n, value in enumerate(values, start=1) if value is None]
    good = [value for value in values if value is not None]
    print("ответили", len(good), "молчат", silent)
    print("одновременно не больше", peak)
    print("уложились в 3 секунды:", time.perf_counter() - start < 3)

asyncio.run(main())
```

```text output
ответили 38 молчат [7, 23]
одновременно не больше 8
уложились в 3 секунды: True
```

```quiz py-q-822
Что было бы без `timeout`?
- [ ] Ничего
- [ ] Датчики ответили бы
- [x] Отчёт ждал бы молчащих минуту, а настоящие молчат вечно
> Два ограничения, и ни узел, ни отчёт больше не страдают.
```

```work
У каждого похода в сеть есть срок
В библиотеке `requests` срока по умолчанию нет вообще: может ждать вечно. Поэтому `timeout` пишут всегда. Общее правило такое: предел на время, предел на число одновременных и предел на число повторов.
```

## Что запомнить

- `Semaphore(5)` один на всех: внутри не больше пяти. Занимай через `async with`.
- `asyncio.timeout(1)` отменяет опоздавших и бросает `TimeoutError`.
- Предел времени ставь внутри `async with limit`.
- Повторяй с растущей паузой и только то, что безопасно повторять.
