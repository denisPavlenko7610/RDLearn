# Инструменты MCP

Опишем инструмент так, чтобы клиент понял, что он делает и что принимает.

## Архив Горизонта

Инструмент назывался `run`. Модель угадывала, что он запускает, и однажды угадала неверно.

## Описание инструмента

```python run
tool = {
    "name": "stock_read",
    "description": "Вернуть остаток детали на складе. Ничего не меняет.",
    "inputSchema": {
        "type": "object",
        "properties": {"part": {"type": "string"}},
        "required": ["part"],
    },
    "annotations": {"readOnlyHint": True},
}
print(tool["name"], tool["inputSchema"]["required"])
```

```text output
stock_read ['part']
```

`inputSchema` — описание аргументов на языке JSON Schema. `readOnlyHint` подсказывает, что инструмент только читает. Это подсказка сервера, а не гарантия: незнакомому серверу на слово не верят.

```quiz ai-q-234
Можно ли пропустить подтверждение только потому, что у чужого инструмента стоит readOnlyHint?
- [x] Нет, подсказку даёт сам сервер
- [ ] Да, это гарантия протокола
- [ ] Да, если описание длинное
> Доверие к серверу решает человек или политика host.
```

## Локальный тестовый сервер

```python run
STOCK = {"насос": 3}

def handle(message):
    method, params = message["method"], message.get("params", {})
    reply = {"jsonrpc": "2.0", "id": message["id"]}
    if method == "tools/list":
        reply["result"] = {"tools": [{"name": "stock_read"}]}
    elif method == "tools/call" and params.get("name") == "stock_read":
        part = params["arguments"]["part"]
        if part in STOCK:
            reply["result"] = {"content": [{"type": "text", "text": str(STOCK[part])}], "isError": False}
        else:
            reply["result"] = {"content": [{"type": "text", "text": "нет такой детали"}], "isError": True}
    elif method == "tools/call":
        reply["error"] = {"code": -32602, "message": "неизвестный инструмент"}
    else:
        reply["error"] = {"code": -32601, "message": "неизвестный метод"}
    return reply

for part in ["насос", "винт"]:
    call = {"id": 1, "method": "tools/call", "params": {"name": "stock_read", "arguments": {"part": part}}}
    result = handle(call)["result"]
    print(result["isError"], result["content"][0]["text"])
```

```text output
False 3
True нет такой детали
```

Редакция протокола от июля 2026 года требует ещё поле `resultType` в каждом результате: у обычного ответа в нём `"complete"`. В примере оно опущено ради краткости, а от сервера прежней редакции клиент и должен принимать ответ без него.

Ошибок два вида. Неверный метод или имя — ошибка протокола в поле `error`. Инструмент запустился и не справился — обычный результат с `isError: true`, чтобы модель прочитала причину и поправилась.

```pairs ai-q-235
Соедини случай и ответ сервера.
неизвестный метод = поле error
деталь не найдена = результат с isError
успешное чтение = результат с content
описание аргументов = inputSchema
> Причину неудачи инструмента модель должна видеть.
```

## Найди ошибку

```python run crash
def handle(arguments):
    return arguments["part"]

print(handle({}))
```

Сервер доверяет аргументам и падает на пустых. Проверяй обязательные поля и отвечай ошибкой с понятным текстом.

```work
Проверяют на настоящей модели
Описание кажется понятным, пока модель его не прочитала. Дают ей двадцать обычных просьб и смотрят, что выбрала. Чаще всего правят имя и добавляют строку «не используй для…». Проверка обязательных полей остаётся в коде.
```

## Что запомнить

- Имя и описание говорят, что делает инструмент.
- Аргументы проверяет сервер, даже если есть схема.
- Ошибку инструмента возвращают с `isError`.
