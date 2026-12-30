# async и await

Научимся ждать несколько вещей сразу, не заводя несколько программ.

## Архив Горизонта

Кай опрашивал три насоса по очереди и каждый раз ждал ответа. Пока молчал первый, второй мог уже гореть.

## Корутина и ручной цикл

`async def` создаёт корутину — функцию, которую можно приостановить на `await` и продолжить позже. Сам вызов ничего не выполняет: кто-то должен двигать корутину. Это делает цикл событий. Чтобы увидеть его устройство, напишем крошечный свой.

```python run
class Pause:
    def __await__(self):
        yield

def run_all(*coros):
    queue = list(enumerate(coros))
    results = [None] * len(coros)
    while queue:
        index, coro = queue.pop(0)
        try:
            coro.send(None)
            queue.append((index, coro))
        except StopIteration as stop:
            results[index] = stop.value
    return results

async def poll(name, waits):
    for _ in range(waits):
        print("ждёт", name)
        await Pause()
    print("ответ", name)
    return name

print(run_all(poll("A", 2), poll("B", 1)))
```

```text output
ждёт A
ждёт B
ждёт A
ответ B
ответ A
['A', 'B']
```

Пока «A» ждёт, выполняется «B». Всё происходит в одном потоке: переключение бывает только на `await`.

```quiz py-q-233
Что происходит при вызове async-функции без await?
- [x] Создаётся объект корутины, код внутри ещё не выполняется
- [ ] Функция выполняется целиком
- [ ] Программа падает
> Корутину нужно запустить циклом событий.
```

## Настоящий asyncio

В обычной программе цикл уже есть в библиотеке `asyncio`. Этот пример запускай на своём компьютере: встроенный в страницу запуск его не выполняет.

```python
import asyncio

async def poll(name, seconds):
    await asyncio.sleep(seconds)
    return name

async def main():
    print(await asyncio.gather(poll("A", 0.02), poll("B", 0.01)))

asyncio.run(main())
```

```text
['A', 'B']
```

`asyncio.run` запускает цикл, `gather` ждёт несколько корутин вместе и возвращает результаты в порядке аргументов. Два `await` подряд ждали бы по очереди, и времена сложились бы.

```predict py-q-234
Два ожидания по 3 секунды запущены через gather. Сколько примерно пройдёт?
---
seconds = [3, 3]
print(max(seconds))
= 3
> Конкурентные ожидания идут одновременно, поэтому важно самое долгое.
```

```compare python
async def main():
    a, b = await asyncio.gather(poll("A"), poll("B"))
=== javascript typescript
const [a, b] = await Promise.all([poll("A"), poll("B")]);
> Promise начинает работать сразу при создании, корутина Python — нет.
=== java
var a = CompletableFuture.supplyAsync(() -> poll("A"));
> Ещё есть виртуальные потоки: обычный блокирующий код.
=== csharp
var results = await Task.WhenAll(Poll("A"), Poll("B"));
> Task из async-метода уже запущен.
=== c cpp
auto a = std::async(std::launch::async, poll, "A");
> В C++20 есть корутины, но цикл событий дают библиотеки.
=== php
// в стандартной библиотеке цикла событий нет
> Используют расширения или библиотеки; есть Fiber.
=== go
go poll("A")
> Горутины не требуют await, результаты передают каналами.
=== kotlin
val a = async { poll("A") }
a.await()
> Корутины из библиотеки kotlinx.coroutines.
=== swift
async let a = poll("A")
async let b = poll("B")
> async let запускает обе задачи сразу.
=== rust
let (a, b) = join!(poll("A"), poll("B"));
> Нужен исполнитель, например tokio.
```

## Найди ошибку

```python run
async def ping():
    return "pong"

coro = ping()
print(type(coro).__name__)
coro.close()
```

```text output
coroutine
```

Ожидали `pong`, а получили саму корутину: её не дождались. Внутри другой async-функции пиши `await ping()`, снаружи — `asyncio.run(ping())`.

```work
Один обычный вызов тормозит всех
Внутри `async` функции поставили `time.sleep` или обычный `requests.get`, и замер весь сервер, все посетители сразу. Поэтому берут `asyncio.sleep` и `httpx`. Если библиотека не умеет ждать вежливо, её уводят в поток: `asyncio.to_thread`.
```

## Что запомнить

- Вызов async-функции создаёт корутину.
- Переключение бывает только на `await`.
- `gather` ждёт несколько вещей вместе.
