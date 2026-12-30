# async и await

Программа часто не считает, а **ждёт**: ответа сервера, датчика, базы. Пока ждёшь одного, можно спросить остальных. В Python для этого есть два слова: `async` и `await`.

## Архив Горизонта

Кай опрашивал три насоса по очереди и каждый раз ждал ответа. Пока молчал первый, второй мог уже гореть.

## Ждать по очереди

Три насоса отвечают по секунде. Спросим одного за другим.

```python run
import time

def poll(name):
    time.sleep(0.1)
    return f"{name}: в порядке"

start = time.perf_counter()
for name in ["A", "B", "C"]:
    print(poll(name))
print("прошло", round(time.perf_counter() - start, 1))
```

```text output
A: в порядке
B: в порядке
C: в порядке
прошло 0.3
```

Три ожидания сложились. А ведь вопросы можно было отправить все сразу и ждать самого медленного.

```quiz py-q-796
Чем занят процессор, пока программа спит?
- [x] Ничем: она просто ждёт
- [ ] Считает
- [ ] Отправляет вопросы
> Это время и можно отдать другим делам.
```

## Функция, которую можно приостановить

`async def` создаёт **корутину**: функцию, которая умеет останавливаться и продолжать. Останавливается она на слове `await` — «подожди здесь, а пока пусть работают другие».

```python run
import asyncio

async def poll(name):
    await asyncio.sleep(0.1)
    return f"{name}: в порядке"

async def main():
    print(await poll("A"))

asyncio.run(main())
```

```text output
A: в порядке
```

`asyncio.run` запускает **цикл событий**. Он следит, кто чего ждёт, и будит тех, кто дождался.

```walk
async def main():
    print("старт")
    answer = await poll("A")
    print(answer)
asyncio.run(main())
---
Описали корутину, пока ничего не работает
> 1
Цикл запущен, `main` начала выполняться
> 5, 2
`main` остановилась здесь и отдала управление циклу
> 3
Ответ готов: цикл разбудил `main`, и она пошла дальше
> 3-4
```

```quiz py-q-233
Что происходит при вызове async-функции без await?
- [x] Создаётся объект корутины, код внутри ещё не выполняется
- [ ] Функция выполняется целиком
- [ ] Программа падает
> Корутину нужно запустить циклом событий.
```

```python run
import asyncio

async def ping():
    return "pong"

coro = ping()
print(type(coro).__name__)
coro.close()

print(asyncio.run(ping()))
```

```text output
coroutine
pong
```

Вызов без `await` дал саму корутину, а не ответ. Забытый `await` — самая частая ошибка здесь.

```python run broken
def main():
    await asyncio.sleep(1)
```

`await` разрешён только внутри `async def`.

```pairs
Соедини место с тем, как получить ответ корутины.
внутри async-функции = await poll("A")
в самом низу программы = asyncio.run(main())
несколько сразу = await asyncio.gather(...)
> `asyncio.run` в программе обычно один, на самом верху.
```

## Спросить всех сразу

`gather` запускает несколько корутин вместе и ждёт всех.

```python run
import asyncio
import time

async def poll(name, seconds):
    await asyncio.sleep(seconds)
    print("ответил", name)
    return name

async def main():
    start = time.perf_counter()
    names = await asyncio.gather(poll("A", 0.3), poll("B", 0.1), poll("C", 0.2))
    print(names)
    print("прошло", round(time.perf_counter() - start, 1))

asyncio.run(main())
```

```text output
ответил B
ответил C
ответил A
['A', 'B', 'C']
прошло 0.3
```

Ответили они в порядке готовности, а в списке стоят в том порядке, в котором их назвали. И прошло столько, сколько ждали самого медленного.

```predict py-q-234
Два ожидания по 3 секунды запущены через gather. Сколько примерно пройдёт?
---
seconds = [3, 3]
print(max(seconds))
= 3
> Конкурентные ожидания идут одновременно, поэтому важно самое долгое.
```

```predict py-q-797
Что выведет программа?
---
import asyncio
import time

async def main():
    start = time.perf_counter()
    await asyncio.sleep(0.1)
    await asyncio.sleep(0.2)
    print(round(time.perf_counter() - start, 1))

asyncio.run(main())
= 0.3
> Два `await` подряд ждут по очереди: 0,1 + 0,2. Слово `async` само ничего не ускоряет.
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

```bug
Насосов двадцать, а опрос идёт двадцать секунд. Какая строка виновата?
---
async def main():
    answers = []
    for name in names:
        answers.append(await poll(name))  <-
    return answers
> `await` в цикле ждёт каждого. Собери корутины и отдай `gather`: `await asyncio.gather(*(poll(n) for n in names))`.
```

```order
Собери опрос всех насосов сразу.
1. async def main():
2.     jobs = [poll(name) for name in ["A", "B", "C"]]
3.     answers = await asyncio.gather(*jobs)
4.     print(answers)
5. asyncio.run(main())
> Корутины созданы, звёздочка раскрыла список, `gather` дождался всех.
```

## Кто сейчас работает

Поток один, и в каждый миг выполняется одна корутина. Переключение бывает **только** на `await`.

```predict py-q-798
Что выведет программа?
---
import asyncio

async def count(name):
    for n in range(2):
        print(name, n)
        await asyncio.sleep(0)

async def main():
    await asyncio.gather(count("A"), count("B"))

asyncio.run(main())
= A 0
= B 0
= A 1
= B 1
> `sleep(0)` не ждёт, а уступает очередь. Поэтому строки чередуются.
```

```predict py-q-799
Что выведет программа?
---
import asyncio

async def count(name):
    for n in range(2):
        print(name, n)

async def main():
    await asyncio.gather(count("A"), count("B"))

asyncio.run(main())
= A 0
= A 1
= B 0
= B 1
> Внутри нет ни одного `await`, уступить негде. Сначала целиком A, потом B.
```

Поэтому обычный `time.sleep` внутри корутины останавливает **всех**.

```python run
import asyncio
import time

async def bad(name):
    time.sleep(0.1)
    return name

async def main():
    start = time.perf_counter()
    await asyncio.gather(bad("A"), bad("B"), bad("C"))
    print("прошло", round(time.perf_counter() - start, 1))

asyncio.run(main())
```

```text output
прошло 0.3
```

```pairs
Соедини то, что делают внутри корутины, с тем, мешает ли оно другим.
await asyncio.sleep(1) = не мешает
time.sleep(1) = замерли все
долгий расчёт на секунду = тоже замерли все
await к асинхронной библиотеке = не мешает и ждёт ответа
> Обычные `requests` тоже замораживают цикл. Для корутин берут `httpx` или `aiohttp`.
```

```python run
import asyncio
import time

def old_library(name):
    time.sleep(0.01)
    return f"{name} готов"

async def main():
    print(await asyncio.to_thread(old_library, "отчёт"))

asyncio.run(main())
```

```text output
отчёт готов
```

Старую функцию, которая ждёт по-старому, `to_thread` уводит в отдельный поток, чтобы цикл не замер.

```quiz py-q-800
Какую программу асинхронность не ускорит?
- [ ] Ту, что ждёт базу и сеть
- [x] Ту, что без остановки считает
- [ ] Ту, что ждёт сто серверов
> Ускоряется ожидание, а не вычисление.
```

## Если один не ответил

По умолчанию первая же ошибка вылетит из `gather`. Чтобы получить и ответы, и ошибки, попроси вернуть их списком.

```python run
import asyncio

async def poll(name):
    await asyncio.sleep(0.1)
    if name == "B":
        raise ConnectionError("нет связи")
    return "в порядке"

async def main():
    names = ["A", "B", "C"]
    results = await asyncio.gather(*(poll(n) for n in names), return_exceptions=True)
    for name, result in zip(names, results):
        if isinstance(result, Exception):
            print(name, "ОШИБКА:", result)
        else:
            print(name, result)

asyncio.run(main())
```

```text output
A в порядке
B ОШИБКА: нет связи
C в порядке
```

```quiz py-q-801
Что будет без `return_exceptions=True`?
- [x] `await gather` выбросит `ConnectionError`, и остальных ответов ты не увидишь
- [ ] B просто пропадёт из списка
- [ ] Вместо ответа B придёт `None`
> Для отчёта о насосах лучше знать обо всех.
```

```fill py-q-802
Нужно дождаться всех, даже если кто-то упадёт. Что вставить?
---
async def main():
    return await asyncio.gather(*jobs, return_exceptions=[[True|False|None]])
> Ошибки окажутся в списке на своих местах.
```

## Что внутри цикла

Никакого волшебства: цикл — это очередь. Корутину можно подтолкнуть руками через `send`.

```python run
class Pause:
    def __await__(self):
        yield

async def poll(name, waits):
    for _ in range(waits):
        print("ждёт", name)
        await Pause()
    print("ответ", name)

queue = [poll("A", 2), poll("B", 1)]
while queue:
    coro = queue.pop(0)
    try:
        coro.send(None)
        queue.append(coro)
    except StopIteration:
        pass
```

```text output
ждёт A
ждёт B
ждёт A
ответ B
ответ A
```

Взяли первую, выполнили до `await`, поставили в конец. Так же работает и `asyncio`, только он ещё знает, кто чего ждёт.

```quiz py-q-803
На что похожа корутина из прошлых уроков?
- [x] На генератор: тоже замирает и продолжает с того же места
- [ ] На словарь
- [ ] На класс
> Когда-то корутины в Python и делали из генераторов.
```

## Опрос Кая

Все насосы сразу, молчащие отдельно, время — по самому медленному.

```python run
import asyncio
import time

PUMPS = {"A": (0.2, 71), "B": (0.1, 48), "C": (0.3, None), "D": (0.1, 95)}

async def poll(name):
    delay, value = PUMPS[name]
    await asyncio.sleep(delay)
    if value is None:
        raise ConnectionError("не отвечает")
    return value

async def main():
    start = time.perf_counter()
    answers = await asyncio.gather(*map(poll, PUMPS), return_exceptions=True)
    for name, answer in zip(PUMPS, answers):
        match answer:
            case Exception():
                print(f"{name}: {answer}")
            case int() if answer > 90:
                print(f"{name}: {answer}°, ПЕРЕГРЕВ")
            case _:
                print(f"{name}: {answer}°")
    print(f"весь опрос: {time.perf_counter() - start:.1f} с")

asyncio.run(main())
```

```text output
A: 71°
B: 48°
C: не отвечает
D: 95°, ПЕРЕГРЕВ
весь опрос: 0.3 с
```

```quiz py-q-804
Насосов стало сто, каждый отвечает за 0,3 секунды. Сколько займёт опрос?
- [x] Около 0,3 секунды
- [ ] 30 секунд
- [ ] 3 секунды
> Но сто вопросов разом могут и уронить узел связи. Как их ограничить, узнаешь через урок.
```

```work
Один обычный вызов тормозит всех
Внутри `async` функции поставили `time.sleep` или обычный `requests.get`, и замер весь сервер, все посетители сразу. Поэтому берут `asyncio.sleep` и `httpx`. Если библиотека не умеет ждать вежливо, её уводят в поток: `asyncio.to_thread`.
```

## Что запомнить

- `async def` — корутина. Вызов её не запускает: нужен `await` или `asyncio.run`.
- `await` подряд — ждём по очереди, `gather` — вместе.
- Переключение бывает только на `await`. `time.sleep` и долгий расчёт замораживают всех.
- `return_exceptions=True` вернёт и ответы, и ошибки.
- `asyncio.to_thread` спасает со старыми функциями.
