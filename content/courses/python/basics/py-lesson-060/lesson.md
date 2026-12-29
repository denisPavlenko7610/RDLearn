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

## asyncio.Queue

```python
import asyncio

async def worker(queue, done):
    while True:
        job = await queue.get()
        done.append(job)
        queue.task_done()

async def main():
    queue, done = asyncio.Queue(maxsize=2), []
    task = asyncio.create_task(worker(queue, done))
    for job in [1, 2, 3]:
        await queue.put(job)
    await queue.join()
    task.cancel()
    print(done)

asyncio.run(main())
```

```text
[1, 2, 3]
```

`join` ждёт, пока на каждое задание не придёт `task_done`. Обработчик потом отменяют. `maxsize` тормозит производителя, когда очередь полна, и память не растёт без предела. С Python 3.13 знак конца можно заменить методом `queue.shutdown()`: ожидающие обработчики получат исключение `QueueShutDown`. Для потоков есть `queue.Queue` с тем же замыслом.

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

## Найди ошибку

```python run crash
from collections import deque

queue = deque(["ящик"])
while True:
    job = queue.popleft()
    print(job)
```

Знака конца нет, и после последнего задания `popleft` из пустой очереди падает. Добавь знак конца или проверяй, что очередь не пуста.

## Что запомнить

- Очередь разделяет создание и выполнение заданий.
- Каждому обработчику нужен свой знак конца.
- Ограниченная очередь не даёт памяти расти.
