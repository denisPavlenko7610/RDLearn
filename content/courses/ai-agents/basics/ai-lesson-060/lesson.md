# MCP client

Напишем сторону, которая находит инструменты, вызывает их и переживает отказы.

## Архив Горизонта

Сервер обновили и переименовали инструмент. Клиент неделю вызывал старое имя и писал «всё готово».

## Сначала список, потом вызов

```python run
def server(message):
    if message["method"] == "tools/list":
        return {"result": {"tools": [{"name": "stock_read"}]}}
    name = message["params"]["name"]
    if name != "stock_read":
        return {"error": {"code": -32602, "message": "неизвестный инструмент"}}
    return {"result": {"content": [{"type": "text", "text": "3"}], "isError": False}}

def call(name):
    listed = server({"method": "tools/list"})["result"]["tools"]
    if name not in {tool["name"] for tool in listed}:
        return "инструмента нет"
    reply = server({"method": "tools/call", "params": {"name": name, "arguments": {}}})
    if "error" in reply:
        return "ошибка протокола"
    result = reply["result"]
    text = result["content"][0]["text"]
    return f"не получилось: {text}" if result["isError"] else text

print(call("stock_read"))
print(call("stock"))
```

```text output
3
инструмента нет
```

**Discovery** — это узнать список возможностей до вызова. Клиент проверяет три вещи по очереди: есть ли инструмент, нет ли ошибки протокола, не сообщил ли инструмент о неудаче.

```order ai-q-240
Расставь проверки клиента.
1. инструмент есть в списке
2. в ответе нет поля error
3. isError равен false
4. использовать текст результата
> Успех объявляют только после всех проверок.
```

## Отмена и таймаут

Долгий вызов ограничивают по времени. Отменяя запрос, клиент stdio посылает уведомление `notifications/cancelled` с номером запроса, а в HTTP-транспорте новой редакции достаточно закрыть поток ответа. Отмена не гарантирует, что действие не успело выполниться.

```python run
def wait(ticks, limit):
    for tick in range(1, ticks + 1):
        if tick > limit:
            return {"method": "notifications/cancelled", "params": {"requestId": 5}}
    return "ответ получен"

print(wait(2, 3))
print(wait(10, 3)["method"])
```

```text output
ответ получен
notifications/cancelled
```

После отмены действия с побочным эффектом проверь состояние или повтори с тем же ключом операции.

```quiz ai-q-241
Клиент отменил вызов «создать заявку». Что известно?
- [x] Заявка могла успеть создаться
- [ ] Заявки точно нет
- [ ] Заявка точно есть
> Поэтому нужны проверка состояния или идемпотентность.
```

## Найди ошибку

```python run
reply = {"result": {"content": [{"type": "text", "text": "нет доступа"}], "isError": True}}
if "error" not in reply:
    print("успех")
```

```text output
успех
```

Проверена только ошибка протокола. Инструмент не справился и сообщил об этом в `isError`.

```work
Список спрашивают каждый раз
Инструменты на сервере появляются и исчезают, поэтому список берут при подключении, а не из памяти. Много серверов сразу тоже плохо: описания занимают место ещё до первого вопроса. Подключают те, что нужны этой задаче.
```

## Что запомнить

- Перед вызовом узнают список инструментов.
- Есть ошибки протокола и ошибки инструмента.
- Отмена не отменяет уже сделанное.
