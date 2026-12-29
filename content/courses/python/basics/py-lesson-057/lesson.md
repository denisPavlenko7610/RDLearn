# Tasks и отмена

Запустим работу в фоне и остановим её так, чтобы ничего не осталось открытым.

## Архив Горизонта

Опрос отменили, а шлюз остался открытым: корутина не успела дойти до строки закрытия.

## finally выполняется и при отмене

```python run
class Pause:
    def __await__(self):
        yield

async def watch(log):
    log.append("открыт")
    try:
        while True:
            await Pause()
    finally:
        log.append("закрыт")

log = []
coro = watch(log)
coro.send(None)
coro.close()
print(log)
```

```text output
['открыт', 'закрыт']
```

**Отмена** — это исключение, которое возникает в корутине на месте `await`. Блок `finally` и `async with` успевают освободить ресурс. Здесь роль отмены играет `close()`.

## Task в asyncio

Task — корутина, уже поставленная в цикл: она выполняется, пока остальной код ждёт своё. Пример для своего компьютера:

```python
import asyncio

async def watch():
    try:
        await asyncio.sleep(10)
    finally:
        print("шлюз закрыт")

async def main():
    task = asyncio.create_task(watch())
    await asyncio.sleep(0.01)
    task.cancel()
    try:
        await task
    except asyncio.CancelledError:
        print("опрос отменён")

asyncio.run(main())
```

```text
шлюз закрыт
опрос отменён
```

`cancel()` только просит остановиться. Дождись задачу через `await`, чтобы уборка закончилась. `CancelledError` не глотай молча внутри задачи: после уборки пропусти его дальше.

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

Ссылку на задачу сохраняют в переменной или наборе: задачу без ссылок сборщик мусора может удалить. `asyncio.TaskGroup` делает это сам и отменяет соседей, если одна задача упала.

## Найди ошибку

```python run
log = []

def watch():
    log.append("открыт")
    raise KeyboardInterrupt
    log.append("закрыт")

try:
    watch()
except KeyboardInterrupt:
    print(log)
```

```text output
['открыт']
```

Строка закрытия стоит после места остановки и не выполняется. Перенеси закрытие в `finally`.

## Что запомнить

- Отмена возникает внутри корутины на `await`.
- Ресурсы освобождают в `finally` или `async with`.
- Отменённую задачу дожидаются.
