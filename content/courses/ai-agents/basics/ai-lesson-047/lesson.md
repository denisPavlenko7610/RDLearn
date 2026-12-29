# Реестр инструментов

Соберём инструменты агента в одном месте с описанием и проверкой.

## Архив Горизонта

Инструменты агента разбросаны по файлам. Никто не может ответить, что он вообще умеет делать на станции.

## Описание для модели

```python run
tools = {
    "read_pressure": {"about": "давление в отсеке", "params": {"bay": str}},
    "list_bays": {"about": "список отсеков", "params": {}},
}

for name, tool in tools.items():
    print(name, "-", tool["about"], sorted(tool["params"]))
```

```text output
read_pressure - давление в отсеке ['bay']
list_bays - список отсеков []
```

Реестр — словарь всех разрешённых инструментов. У каждого есть имя, описание и параметры с типами. Описание модель читает, чтобы выбрать инструмент, поэтому оно должно быть ясным. Обычно параметры записывают в формате JSON Schema.

```quiz ai-q-214
Зачем инструменту понятное описание?
- [x] По нему модель решает, когда его вызывать
- [ ] Оно заменяет проверку аргументов
- [ ] Без него функция не запустится в Python
> Описание — часть запроса, который видит модель.
```

## Один вход для всех вызовов

```python run
def read_pressure(bay):
    return f"{bay}: 98"

registry = {"read_pressure": (read_pressure, {"bay": str})}

def dispatch(name, args):
    if name not in registry:
        return "нет инструмента"
    function, params = registry[name]
    if set(args) != set(params) or not all(isinstance(args[key], params[key]) for key in params):
        return "неверные аргументы"
    return function(**args)

print(dispatch("read_pressure", {"bay": "B2"}))
print(dispatch("read_pressure", {"bay": 2}))
print(dispatch("drop_all", {}))
```

```text output
B2: 98
неверные аргументы
нет инструмента
```

`dispatch` — единственная дверь к инструментам. Здесь проверяют имя, набор аргументов и типы. Такой список разрешённого называют **allowlist**: всё, чего в нём нет, запрещено.

```fill ai-q-215
Отклони неизвестный инструмент.
---
if name [[not in|in|==]] registry:
    return "нет инструмента"
> Всё, чего нет в реестре, не выполняется.
```

## Найди ошибку

```python run
name = "erase"
blocked = ["delete", "drop"]
print("запрещено" if name in blocked else "выполняю")
```

```text output
выполняю
```

Список запрещённого не предусмотрит всего. Перечисляй разрешённое: `if name not in allowed`.

## Что запомнить

- Все инструменты живут в одном реестре с описаниями.
- Вызов идёт только через dispatch с проверками.
- Разрешённое перечисляют явно.
