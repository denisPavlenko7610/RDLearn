# Очереди: производитель и потребитель

Свяжем того, кто создаёт задания, с теми, кто их выполняет.

## Архив Горизонта

Приёмщик кричал задания через весь склад. Половину слышали двое, половину — никто.

## Очередь и знак конца

```python run
from collections import deque

queue = deque()
for job in ["ящик 1", "ящик 2", "ящик 3"]:
    queue.append(job)
queue.append(None)

while True:
    job = queue.popleft()
    if job is None:
        break
    print("обработан", job)
print("смена окончена")
```

```text output
обработан ящик 1
обработан ящик 2
обработан ящик 3
смена окончена
```

Производитель кладёт задания в конец, потребитель берёт из начала — порядок сохраняется. Особое значение в конце, здесь `None`, говорит потребителю остановиться. Обработчиков несколько — столько же знаков конца.

```quiz py-q-241
Два обработчика читают одну очередь. Сколько знаков конца нужно?
- [x] Два, по одному на каждого
- [ ] Один на всех
- [ ] Ни одного
> Каждый забирает свой знак, иначе второй ждёт вечно.
```

```walk
queue = deque()
queue.append("ящик 1")
queue.append("ящик 2")
job = queue.popleft()
queue.append("ящик 3")
---
Пустая очередь
> 1
Новые встают в конец
> 2-3
Берём того, кто пришёл первым: ящик 1
> 4
Третий встал за вторым
> 5
```

```pairs
Соедини участника с его делом.
производитель = кладёт задания
очередь = хранит их по порядку
потребитель = берёт и выполняет
знак конца = говорит, что больше не будет
> Производитель и потребитель не знают друг о друге, только об очереди.
```

```quiz py-q-830
Зачем нужна очередь, если можно просто вызвать функцию?
- [x] Приём не ждёт, пока закончится выполнение
- [ ] Так короче
- [ ] Функции нельзя вызывать
> Заказ приняли за миг, а готовят десять минут. Кассир при этом свободен.
```

```quiz py-q-831
Почему `deque`, а не обычный список?
- [ ] Список не хранит порядок
- [ ] `deque` короче
- [x] `list.pop(0)` каждый раз сдвигает все элементы
> На трёх ящиках разницы нет, на миллионе — огромная.
```

## Очередь, которая умеет ждать

`asyncio.Queue` сама приостанавливает потребителя, когда заданий нет.

```python run
import asyncio

async def worker(queue):
    while True:
        job = await queue.get()
        if job is None:
            print("смена окончена")
            return
        await asyncio.sleep(0.1)
        print("обработан", job)

async def main():
    queue = asyncio.Queue()
    task = asyncio.create_task(worker(queue))
    for job in ["ящик 1", "ящик 2"]:
        print("привезли", job)
        await queue.put(job)
        await asyncio.sleep(0.05)
    await queue.put(None)
    await task

asyncio.run(main())
```

```text output
привезли ящик 1
привезли ящик 2
обработан ящик 1
обработан ящик 2
смена окончена
```

Второй ящик привезли, пока первый ещё обрабатывали. Никто никого не задержал.

## Несколько потребителей

Очередь одна, рабочих двое. Каждый берёт следующий свободный ящик, и ни один не достанется двоим.

```python run
import asyncio
import time

async def worker(name, queue, done):
    while True:
        job = await queue.get()
        if job is None:
            return
        await asyncio.sleep(0.1)
        done.append(f"{name}{job}")

async def main():
    queue, done = asyncio.Queue(), []
    for job in range(1, 7):
        queue.put_nowait(job)
    for _ in range(2):
        queue.put_nowait(None)
    start = time.perf_counter()
    await asyncio.gather(worker("A", queue, done), worker("B", queue, done))
    print(done)
    print("прошло", round(time.perf_counter() - start, 1))

asyncio.run(main())
```

```text output
['A1', 'B2', 'A3', 'B4', 'A5', 'B6']
прошло 0.3
```

```quiz py-q-832
Рабочих стало три. Что ещё поменять в программе?
- [ ] Ничего
- [ ] Порядок ящиков
- [x] Число знаков конца: их должно быть три
> Иначе третий будет ждать вечно, и программа не закончится.
```

```predict py-q-242
Что напечатает код?
---
from collections import deque
queue = deque([1, 2, 3])
queue.popleft()
queue.append(4)
print(list(queue))
= [2, 3, 4]
> Берут спереди, добавляют сзади.
```

## Когда складывают быстрее, чем разбирают

Очередь без предела съест всю память. `maxsize` заставит производителя подождать.

```python run
import asyncio

async def main():
    queue = asyncio.Queue(maxsize=2)
    log = []

    async def producer():
        for n in range(1, 5):
            await queue.put(n)
            log.append(f"+{n}")
        await queue.put(None)

    async def consumer():
        while (job := await queue.get()) is not None:
            await asyncio.sleep(0.1)
            log.append(f"-{job}")

    await asyncio.gather(producer(), consumer())
    print(" ".join(log))

asyncio.run(main())
```

```text output
+1 +2 +3 -1 +4 -2 -3 -4
```

Производитель положил двоих и остановился. Дальше — только когда освободится место.

```quiz py-q-833
Что лучше, если очередь переполнена, а новый заказ пришёл?
- [ ] Увеличить память
- [x] Зависит от дела: подождать, отказать или выбросить самое старое
- [ ] Всегда выбросить
> Заказ в кафе — честно отказать. Показания датчика — оставить самые свежие.
```

## Дождаться, пока всё сделано

Вместо знаков конца можно считать готовые задания: `task_done` — «сделал», `join` — «подожди, пока сделают все».

```python run
import asyncio

async def worker(queue, done):
    while True:
        job = await queue.get()
        try:
            await asyncio.sleep(0.01)
            done.append(job * 10)
        finally:
            queue.task_done()

async def main():
    queue, done = asyncio.Queue(), []
    tasks = [asyncio.create_task(worker(queue, done)) for _ in range(2)]
    for job in range(5):
        queue.put_nowait(job)
    await queue.join()
    for task in tasks:
        task.cancel()
    print(sorted(done))

asyncio.run(main())
```

```text output
[0, 10, 20, 30, 40]
```

```bug
Программа не заканчивается, хотя все ящики обработаны. Где ошибка?
---
async def worker(queue):
    while True:
        job = await queue.get()
        if job == "пустой":
            continue  <-
        await handle(job)
        queue.task_done()
> Для пустого ящика `task_done` не вызвали, и `join` ждёт его до сих пор. Ставь `task_done` в `finally`.
```

В новом Python (с 3.13) есть и `queue.shutdown()`: он закрывает очередь, и ожидающие получают ошибку `QueueShutDown`.

## Пустая очередь

```python run crash
from collections import deque

queue = deque(["ящик"])
while True:
    job = queue.popleft()
    print(job)
```

Никто не сказал остановиться, и из пустой очереди взять нечего. Нужен знак конца или проверка `while queue:`.

```pairs
Соедини очередь с тем, где она живёт.
collections.deque = внутри одной функции
asyncio.Queue = между корутинами
queue.Queue = между потоками
RabbitMQ, Kafka = между программами и серверами
> Последние переживут перезапуск: задания хранятся на диске. О них есть отдельный курс.
```

## Сначала срочное

`PriorityQueue` отдаёт не того, кто раньше пришёл, а того, у кого меньше номер важности.

```python run
import asyncio

async def main():
    queue = asyncio.PriorityQueue()
    for item in [(2, "подмести"), (0, "потушить пожар"), (1, "принять груз")]:
        queue.put_nowait(item)
    while not queue.empty():
        level, job = queue.get_nowait()
        print(level, job)

asyncio.run(main())
```

```text output
0 потушить пожар
1 принять груз
2 подмести
```

```predict py-q-834
Что выведет программа?
---
import heapq

jobs = []
for item in [(2, "b"), (1, "z"), (1, "a")]:
    heapq.heappush(jobs, item)
print(heapq.heappop(jobs)[1], heapq.heappop(jobs)[1])
= a z
> При равной важности сравнивается второе поле. Чтобы сохранить порядок прихода, между ними кладут счётчик.
```

## Если задание не получилось

```python run
import asyncio

async def handle(job, attempt):
    if job == "разбитый ящик" or (job == "мокрый ящик" and attempt == 1):
        raise ValueError(job)
    return job

async def main():
    queue = asyncio.Queue()
    broken = []
    for job in ["ящик", "мокрый ящик", "разбитый ящик"]:
        queue.put_nowait((job, 1))
    while not queue.empty():
        job, attempt = queue.get_nowait()
        try:
            print("готов", await handle(job, attempt))
        except ValueError:
            if attempt < 3:
                queue.put_nowait((job, attempt + 1))
            else:
                broken.append(job)
    print("отложены:", broken)

asyncio.run(main())
```

```text output
готов ящик
готов мокрый ящик
отложены: ['разбитый ящик']
```

```quiz py-q-835
Зачем отдельный список отложенных?
- [x] Плохое задание не должно крутиться вечно и не должно пропасть
- [ ] Для красоты
- [ ] Чтобы программа упала
> На серверах это «очередь мёртвых писем»: её потом разбирает человек.
```

## Склад без крика

Приёмщик ставит задания в очередь, трое разбирают. Каждый ящик — ровно одному.

```python run
import asyncio
from collections import Counter

async def receive(queue, boxes):
    for number in range(1, boxes + 1):
        await queue.put(f"ящик {number}")
        await asyncio.sleep(0.02)

async def worker(name, speed, queue, done):
    while True:
        job = await queue.get()
        try:
            await asyncio.sleep(speed)
            done.append((name, job))
        finally:
            queue.task_done()

async def main():
    queue, done = asyncio.Queue(maxsize=5), []
    crew = {"Рен": 0.03, "Мира": 0.05, "Дельта": 0.09}
    tasks = [asyncio.create_task(worker(n, s, queue, done)) for n, s in crew.items()]
    await receive(queue, 12)
    await queue.join()
    for task in tasks:
        task.cancel()

    jobs = [job for _, job in done]
    print("всего", len(jobs), "разных", len(set(jobs)))
    fastest = Counter(name for name, _ in done).most_common(1)[0][0]
    print("больше всех сделал", fastest)

asyncio.run(main())
```

```text output
всего 12 разных 12
больше всех сделал Рен
```

```quiz py-q-836
Почему быстрый сделал больше, хотя никто не делил работу?
- [ ] Ему дали больше
- [ ] Случайно
- [x] Он чаще освобождался и брал следующий ящик сам
> Очередь сама выравнивает нагрузку. Поэтому её так любят.
```

```work
Очередь снаружи программы
Письма и отчёты не считают прямо в ответе сайта: кладут задание в очередь и сразу говорят «готовим». Берёт его отдельный работник. В Python для этого любят Celery, а для маленького проекта хватает таблицы в базе.
```

## Что запомнить

- Производитель кладёт, потребитель берёт. Друг о друге они не знают.
- `asyncio.Queue` ждёт сама. Знаков конца — по числу потребителей, или `join` с `task_done` в `finally`.
- `maxsize` не даёт очереди расти без предела.
- `PriorityQueue` отдаёт сначала важное.
- Неудачное задание повторяют несколько раз и откладывают, а не теряют.
