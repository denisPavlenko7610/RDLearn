# Реплики NPC

Пустим в игру только те слова и действия, которые разрешили заранее.

## Архив Горизонта

Торговец в симуляторе по просьбе игрока «подарил» ему весь склад: ответ модели выполнялся как команда.

## Список разрешённого

Модель предлагает реплику и действие. Игра принимает только действия из своего списка:

```python run
import json

ALLOWED = {"none", "open_shop", "give_hint"}

def check(reply):
    try:
        data = json.loads(reply)
        line, action = data["line"], data["action"]
    except (json.JSONDecodeError, KeyError, TypeError):
        return "запасная реплика", "none"
    if not isinstance(line, str) or len(line) > 80 or action not in ALLOWED:
        return "запасная реплика", "none"
    return line, action

print(check('{"line": "Заходи!", "action": "open_shop"}'))
print(check('{"line": "Держи всё!", "action": "give_all"}'))
```

```text output
('Заходи!', 'open_shop')
('запасная реплика', 'none')
```

Проверяют формат, длину реплики и действие. Ничего из ответа не исполняют как код: действие — это имя из списка, а что за ним стоит, решает игра.

```quiz ai-q-254
Почему нельзя выполнять команду из ответа модели через eval?
- [x] Ответ может зависеть от игрока и сделать что угодно
- [ ] eval работает слишком медленно
- [ ] Модель не умеет писать код
> Чужой текст никогда не становится кодом.
```

## В Unity

`JsonUtility` разбирает JSON в класс. Проверки после разбора всё равно нужны:

```csharp
[Serializable]
public class NpcReply
{
    public string line;
    public string action;
}

var reply = JsonUtility.FromJson<NpcReply>(json);
var ok = reply != null && !string.IsNullOrEmpty(reply.line) && reply.line.Length <= 80
         && (reply.action == "none" || reply.action == "open_shop");
```

Неверный JSON вызывает исключение, поэтому разбор оборачивают в `try`. Запрос к модели идёт асинхронно: кадр игры не должен ждать ответа.

```order ai-q-255
Расставь путь реплики.
1. получить ответ модели
2. разобрать JSON
3. проверить действие по списку
4. показать реплику и выполнить действие игры
> До проверки ответ ничего не меняет.
```

## Найди ошибку

```python run
reply = {"line": "Бери", "action": "give_all"}
blocked = {"delete_save"}
if reply["action"] not in blocked:
    print("выполняю", reply["action"])
```

```text output
выполняю give_all
```

Список запретов не знает о новых выдумках модели. Нужен список разрешённого.

## Что запомнить

- Действия берутся только из разрешённого списка.
- Ответ модели не исполняется как код.
- На любой сбой есть запасная реплика.
