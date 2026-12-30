# Проект: MCP-инструменты RDLearn

Дадим помощнику каталог уроков через сервер, который умеет только читать.

## Архив Горизонта

Учебный помощник предлагал урок, которого в курсе не было. Каталога у него не было вовсе.

## Сервер каталога

```python run
LESSONS = {"py-1": "Переменные", "py-2": "Условия"}

def server(message):
    method, params = message["method"], message.get("params", {})
    if method == "tools/list":
        return {"result": {"tools": [{"name": "lesson_list"}, {"name": "lesson_title"}]}}
    name, args = params.get("name"), params.get("arguments", {})
    if name == "lesson_list":
        text = ", ".join(sorted(LESSONS))
    elif name == "lesson_title" and args.get("id") in LESSONS:
        text = LESSONS[args["id"]]
    else:
        return {"result": {"content": [{"type": "text", "text": "нет урока"}], "isError": True}}
    return {"result": {"content": [{"type": "text", "text": text}], "isError": False}}

call = {"method": "tools/call", "params": {"name": "lesson_title", "arguments": {"id": "py-2"}}}
print(server(call)["result"]["content"][0]["text"])
```

```text output
Условия
```

Инструменты только читают. Функции записи в сервере нет вовсе, поэтому испортить каталог через него нельзя. Незнакомое имя инструмента в настоящем сервере даёт ошибку протокола; здесь для краткости оба случая отвечают одинаково.

## Клиент

```python run
def find(server, lesson_id):
    reply = server({"method": "tools/call",
                    "params": {"name": "lesson_title", "arguments": {"id": lesson_id}}})
    result = reply["result"]
    text = result["content"][0]["text"]
    return None if result["isError"] else text

fake = lambda message: {"result": {"content": [{"type": "text", "text": "Циклы"}], "isError": False}}
print(find(fake, "py-3"))
```

```text output
Циклы
```

Клиент принимает сервер как функцию, поэтому проверяется с подставным. Помощник называет только те уроки, которые вернул сервер.

```quiz ai-q-278
Что гарантирует, что каталог нельзя изменить через сервер?
- [x] В сервере нет ни одного инструмента записи
- [ ] Запрос к модели запрещает изменения
- [ ] Каталог маленький
> Нет функции — нечего вызывать.
```

```pairs ai-q-279
Соедини часть и задачу.
lesson_list = перечислить уроки
lesson_title = вернуть название по id
isError = отказ инструмента
клиент = вызвать и разобрать ответ
> Каталог читают, а не угадывают.
```

## Найди ошибку

```python run
lessons = {"py-1": "Переменные"}
print(lessons.get("py-9", "Урок про всё"))
```

```text output
Урок про всё
```

Значение по умолчанию выдумывает несуществующий урок. Возвращай отказ.

```work
Свой сервис внутри чужого чата
Люди уже сидят в своём помощнике, и ходить на ещё один сайт им лень. Поэтому сервисы приходят к ним через MCP. Начинают с чтения: поиск, статус, ссылка. Действия добавляют позже, со входом и вопросом перед каждым.
```

## Что запомнить

- Сервер каталога только читает.
- Отказ отличают от результата.
- Помощник называет то, что есть.
