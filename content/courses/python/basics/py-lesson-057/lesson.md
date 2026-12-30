# Tasks и отмена

Запустим работу в фоне и остановим её так, чтобы ничего не осталось открытым.

## Архив Горизонта

Опрос отменили, а шлюз остался открытым: корутина не успела дойти до строки закрытия.

## Работа в фоне

`create_task` ставит корутину в цикл и сразу идёт дальше. Она работает, пока остальные ждут.

```python run
import asyncio

async def watch(name):
    for n in range(3):
        print(name, "замер", n)
        await asyncio.sleep(0.1)
    return f"{name} закончил"

async def main():
    task = asyncio.create_task(watch("датчик"))
    print("занимаюсь своим")
    await asyncio.sleep(0.15)
    print("ещё занимаюсь")
    print(await task)

asyncio.run(main())
```

```text output
занимаюсь своим
датчик замер 0
датчик замер 1
ещё занимаюсь
датчик замер 2
датчик закончил
```

```walk
task = asyncio.create_task(watch("датчик"))
print("занимаюсь своим")
await asyncio.sleep(0.15)
print(await task)
---
Задача в очереди, но ещё не началась
> 1
`main` продолжает работать
> 2
Первый `await`: теперь работает датчик
> 3
Дождались задачу и взяли её ответ
> 4
```

```pairs
Соедини запись с тем, что она делает.
watch("A") = создаёт корутину, никто её не запускает
await watch("A") = запускает и ждёт
asyncio.create_task(watch("A")) = запускает и не ждёт
await task = ждёт запущенную раньше
> Задача (Task) — это корутина, которую цикл уже взял в работу.
```

```predict py-q-805
Что выведет программа?
---
import asyncio

async def job():
    print("работа")

async def main():
    asyncio.create_task(job())
    print("начало")
    await asyncio.sleep(0)
    print("конец")

asyncio.run(main())
= начало
= работа
= конец
> Задача дождалась первого `await` в `main`.
```

```predict py-q-806
Что выведет программа?
---
import asyncio

async def job():
    await asyncio.sleep(1)
    print("работа готова")

async def main():
    task = asyncio.create_task(job())
    print("main закончилась")

asyncio.run(main())
= main закончилась
> Задачу никто не дождался. Программа кончилась, и её отменили на полпути.
```

## Попросить остановиться

`cancel` не убивает задачу, а **просит**. В том месте, где она ждала, возникает исключение `CancelledError`.

```python run
import asyncio

async def watch():
    print("шлюз открыт")
    try:
        await asyncio.sleep(10)
    finally:
        print("шлюз закрыт")

async def main():
    task = asyncio.create_task(watch())
    await asyncio.sleep(0.1)
    task.cancel()
    try:
        await task
    except asyncio.CancelledError:
        print("опрос отменён")

asyncio.run(main())
```

```text output
шлюз открыт
шлюз закрыт
опрос отменён
```

Блок `finally` успел всё закрыть. `async with` сработал бы так же.

```quiz py-q-235
Где надёжнее всего освобождать ресурс отменяемой задачи?
- [x] В finally или async with
- [ ] Последней строкой после цикла
- [ ] Нигде, цикл уберёт сам
> Последняя строка при отмене не выполнится.
```

```order py-q-236
Расставь отмену фоновой задачи.
1. создать задачу
2. попросить отмену через cancel
3. дождаться задачу
4. продолжить основную работу
> Без ожидания задача может не успеть убрать за собой.
```

```python run crash
import asyncio

async def watch():
    print("шлюз открыт")
    await asyncio.sleep(10)
    print("шлюз закрыт")

async def main():
    task = asyncio.create_task(watch())
    await asyncio.sleep(0.1)
    task.cancel()
    await task

asyncio.run(main())
```

Строка закрытия стояла после `await` и не выполнилась. А ошибку отмены никто не поймал.

```bug
Задача не останавливается, сколько ни отменяй. Почему?
---
async def watch():
    while True:
        try:
            await asyncio.sleep(1)
        except asyncio.CancelledError:
            print("не хочу")  <-
> Отмену проглотили, и цикл пошёл дальше. После уборки обязателен `raise`.
```

```quiz py-q-807
Почему `except Exception` не поймает отмену?
- [x] `CancelledError` не входит в `Exception`: так сделано нарочно
- [ ] Это ошибка Python
- [ ] Поймает
> Чтобы широкий `except` не мешал остановить программу.
```

## Группа задач

Держать задачи по одной неудобно. `TaskGroup` ждёт всех, а если одна упала, отменяет остальных.

```python run
import asyncio

async def load(name, seconds):
    try:
        await asyncio.sleep(seconds)
        print("загружено", name)
        return name
    except asyncio.CancelledError:
        print("отменено", name)
        raise

async def main():
    async with asyncio.TaskGroup() as group:
        a = group.create_task(load("карта", 0.2))
        b = group.create_task(load("погода", 0.1))
    print(a.result(), b.result())

asyncio.run(main())
```

```text output
загружено погода
загружено карта
карта погода
```

Из блока `async with` нельзя выйти, пока не закончатся все задачи. Забытых не остаётся.

```python run
import asyncio

async def load(name, seconds):
    try:
        await asyncio.sleep(seconds)
        if name == "погода":
            raise ConnectionError("нет связи")
        print("загружено", name)
    except asyncio.CancelledError:
        print("отменено", name)
        raise

async def main():
    try:
        async with asyncio.TaskGroup() as group:
            group.create_task(load("карта", 0.3))
            group.create_task(load("погода", 0.1))
    except* ConnectionError as errors:
        print("причина:", errors.exceptions[0])

asyncio.run(main())
```

```text output
отменено карта
причина: нет связи
```

```quiz py-q-808
Почему ловим через `except*` со звёздочкой?
- [ ] Так быстрее
- [ ] Это опечатка
- [x] Упасть могли сразу несколько задач, и ошибки приходят группой
> Группу ошибок ты уже видел в уроке о `finally`.
```

```pairs
Соедини задачу с инструментом.
нужны все ответы, без любого нет смысла = TaskGroup
нужны ответы тех, кто смог = gather с return_exceptions
одна фоновая работа на всё время = create_task и сохранить ссылку
> В новом коде начинай с `TaskGroup`.
```

```fill py-q-809
Запусти две загрузки вместе. Что вставить?
---
async def main():
    async with asyncio.[[TaskGroup()|gather()|run()]] as group:
        group.create_task(load("карта"))
        group.create_task(load("погода"))
> Блок закончится, когда закончатся обе.
```

## Потерянная задача

Цикл держит задачу слабо: если на неё никто не ссылается, она может исчезнуть посреди работы. И её ошибку никто не увидит.

```python run
import asyncio

background = set()

def start(coro):
    task = asyncio.create_task(coro)
    background.add(task)
    task.add_done_callback(background.discard)
    return task

async def beep(n):
    await asyncio.sleep(0.1 * n)
    print("сигнал", n)

async def main():
    for n in range(3):
        start(beep(n))
    print("в фоне:", len(background))
    await asyncio.sleep(0.5)
    print("в фоне:", len(background))

asyncio.run(main())
```

```text output
в фоне: 3
сигнал 0
сигнал 1
сигнал 2
в фоне: 0
```

```quiz py-q-810
Зачем `add_done_callback`?
- [x] Убрать законченную задачу из набора, чтобы он не рос
- [ ] Запустить её ещё раз
- [ ] Чтобы увидеть ответ
> Функция сработает, когда задача закончится любым способом.
```

## Кто первый

Иногда нужен любой ответ, самый быстрый. Остальные просят остановиться.

```python run
import asyncio

async def ask(server, seconds):
    await asyncio.sleep(seconds)
    return server

async def main():
    tasks = [asyncio.create_task(ask(s, t)) for s, t in [("север", 0.3), ("порт", 0.1), ("юг", 0.2)]]
    done, pending = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
    print("ответил", done.pop().result())
    for task in pending:
        task.cancel()
    await asyncio.gather(*pending, return_exceptions=True)
    print("остановлено", len(pending))

asyncio.run(main())
```

```text output
ответил порт
остановлено 2
```

```predict py-q-811
Что выведет программа?
---
import asyncio

async def job(n):
    await asyncio.sleep(n / 10)
    return n

async def main():
    tasks = [asyncio.create_task(job(n)) for n in (3, 1, 2)]
    async for task in asyncio.as_completed(tasks):
        print(await task)

asyncio.run(main())
= 1
= 2
= 3
> `as_completed` отдаёт задачи по мере готовности. Удобно, чтобы показывать ответы сразу.
```

## Остановка посреди важного

```quiz py-q-812
Задача списывает деньги, а её отменили между двумя записями. Чем это грозит?
- [ ] Ничем
- [ ] Программа зависнет
- [x] Первая запись сделана, вторая нет
> Важные записи делают одной операцией базы, либо закрывают от отмены через `asyncio.shield`.
```

```order
Расставь правильное завершение программы.
1. Перестать брать новые задания
2. Попросить фоновые задачи остановиться
3. Дождаться, пока они приберутся
4. Закрыть соединения
> На серверах это называют мягкой остановкой.
```

## Шлюз Кая

Опрос идёт в фоне, пока человек работает. По команде он останавливается, и шлюз закрывается всегда.

```python run
import asyncio
from contextlib import asynccontextmanager

log = []

@asynccontextmanager
async def gate(name):
    log.append(f"{name} открыт")
    try:
        yield
    finally:
        await asyncio.sleep(0.05)
        log.append(f"{name} закрыт")

async def patrol(name):
    async with gate(name):
        for n in range(100):
            log.append(f"{name}: обход {n}")
            await asyncio.sleep(0.1)

async def main():
    task = asyncio.create_task(patrol("G4"))
    await asyncio.sleep(0.25)
    task.cancel()
    try:
        await task
    except asyncio.CancelledError:
        log.append("патруль остановлен")

asyncio.run(main())
print("\n".join(log))
```

```text output
G4 открыт
G4: обход 0
G4: обход 1
G4: обход 2
G4 закрыт
патруль остановлен
```

```quiz py-q-813
Почему «закрыт» стоит раньше, чем «патруль остановлен»?
- [ ] Уборка быстрее
- [x] `await task` дождался, пока задача закончит уборку
- [ ] Случайно
> Без этого `await` программа могла бы уйти дальше с открытым шлюзом.
```

```work
Все вместе или никто
В новом коде задачи запускают через `asyncio.TaskGroup`: одна упала, остальные отменяются, и ошибка не теряется. Одинокий `create_task` без сохранённой ссылки сборщик мусора имеет право убрать прямо посреди работы.
```

## Что запомнить

- `create_task` запускает в фоне. Храни ссылку на задачу и дождись её.
- `cancel` просит: на месте `await` возникает `CancelledError`. Прибери в `finally` и пропусти его дальше.
- `TaskGroup` ждёт всех и отменяет соседей при ошибке. Ошибки ловит `except*`.
- `as_completed` — по мере готовности, `wait` — до первого.
