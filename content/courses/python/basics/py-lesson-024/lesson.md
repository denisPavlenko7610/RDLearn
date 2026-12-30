# Чтение и запись JSON

В файл можно положить только текст. А у тебя словарь со списком внутри. Формат **JSON** умеет записать такую структуру текстом и вернуть её обратно. На нём говорят сайты, игры, программы на любых языках.

## Архив Горизонта

В двух сохранениях один и тот же прогресс. В старом файле уровень пришёл строкой вместо числа.

## Структура становится текстом

`dumps` превращает данные в строку, `loads` — строку в данные. Буква `s` на конце — от слова string.

```python run
import json

save = {"level": 2, "items": ["ключ"], "done": True, "boss": None}
text = json.dumps(save, ensure_ascii=False)
print(text)
print(type(text))

again = json.loads(text)
print(again["items"][0], again == save)
```

```text output
{"level": 2, "items": ["ключ"], "done": true, "boss": null}
<class 'str'>
ключ True
```

Превращение данных в текст называют **сериализацией**, обратное — разбором.

```pairs
Соедини Python с JSON.
True = true
None = null
словарь = объект {}
список = массив []
"ключ" = строка только в двойных кавычках
> В JSON нет кортежей, множеств, дат и комментариев.
```

```quiz py-q-167
Что произойдёт с кортежем при JSON-кодировании и обратном чтении?
- [x] Вернётся список
- [ ] Сохранится кортеж
- [ ] Вернётся строка
> JSON-массив читается как список.
```

```fill py-q-168
Выбери пропущенную часть.
---
text = json.[[dumps|loads]]({"level": 2})
> Наличие ключа не подтверждает его тип. Проверь, что level имеет тип int.
```

```compare python
record = json.loads(text)
=== javascript typescript
const record = JSON.parse(text);
> JSON.parse выполняет роль loads.
=== java
var record = mapper.readTree(text);
> Здесь mapper — экземпляр ObjectMapper из Jackson.
=== csharp
using var record = System.Text.Json.JsonDocument.Parse(text);
> JsonDocument хранит разобранное дерево.
=== c cpp
/* C/C++: разбор через выбранную JSON-библиотеку */
> В стандартной библиотеке C и C++ нет универсального JSON-парсера.
=== php
$record = json_decode($text, true, 512, JSON_THROW_ON_ERROR);
> true просит массивы для объектов, флаг включает исключение при ошибке.
=== go
err := json.Unmarshal([]byte(text), &record)
> Результат записывается в объявленное значение record.
=== kotlin
val record = Json.parseToJsonElement(text)
> Здесь Json — объект из kotlinx.serialization.
=== swift
let record = try JSONSerialization.jsonObject(with: data)
> Foundation разбирает Data в представление JSON.
=== rust
let record: serde_json::Value = serde_json::from_str(text)?;
> serde_json возвращает разобранное значение или ошибку.
```

Для людей добавляют отступы, а `ensure_ascii=False` оставляет русские буквы читаемыми.

```python run
import json

save = {"level": 2, "items": ["ключ", "карта"]}
print(json.dumps(save, ensure_ascii=False, indent=2))
print(json.dumps({"имя": "Рен"}))
```

```text output
{
  "level": 2,
  "items": [
    "ключ",
    "карта"
  ]
}
{"\u0438\u043c\u044f": "\u0420\u0435\u043d"}
```

```predict py-q-551
Что выведет программа?
---
import json

data = json.loads("[1, 2.5, true, null, \"да\"]")
print(data)
= [1, 2.5, True, None, 'да']
> Каждое значение стало родным для Python.
```

## Что не помещается

```python run crash
import json

print(json.dumps({"tags": {"новый", "срочно"}}))
```

Множество превратить нельзя: сначала сделай список. С датами так же, их записывают строкой.

```python run
import json
from datetime import date

note = {"day": date(2032, 6, 4).isoformat(), "tags": sorted({"срочно", "новый"})}
text = json.dumps(note, ensure_ascii=False)
print(text)

back = json.loads(text)
print(date.fromisoformat(back["day"]).year)
```

```text output
{"day": "2032-06-04", "tags": ["новый", "срочно"]}
2032
```

```predict py-q-552
Что выведет программа?
---
import json

table = {1: "болт", 2: "гайка"}
back = json.loads(json.dumps(table))
print(1 in back, "1" in back)
= False True
> Ключи в JSON всегда строки. Единица вернулась текстом, и поиск по числу больше не работает.
```

```bug
Игра сохранилась, а после загрузки предмет не находится. Где подвох?
---
import json
save = {"slots": {1: "ключ"}}  <-
again = json.loads(json.dumps(save))
print(again["slots"].get(1))
> После разбора ключ стал `"1"`. Храни список пар или переводи ключи обратно в числа.
```

## Сохранить в файл

```python run
import json
from pathlib import Path

path = Path("save.json")
save = {"hero": "Рен", "level": 2}

path.write_text(json.dumps(save, ensure_ascii=False, indent=2), encoding="utf-8")
loaded = json.loads(path.read_text(encoding="utf-8"))
print(loaded["hero"], loaded["level"] + 1)
```

```text output
Рен 3
```

Есть и `json.dump` с `json.load` без буквы `s`: они сразу пишут в открытый файл и читают из него.

```fill py-q-553
Файл уже открыт. Что вставить?
---
import json
with open("save.json", encoding="utf-8") as file:
    save = json.[[load|loads|dumps]](file)
> Без `s` функция работает с файлом, с `s` — со строкой.
```

## Файл испорчен

Сохранение могли поправить руками, обрезать, подменить. Разбор честно падает и показывает место.

```python run crash
import json

json.loads("{'level': 2}")
```

```python run
import json

def load(text):
    try:
        return json.loads(text)
    except json.JSONDecodeError as error:
        print(f"строка {error.lineno}, знак {error.colno}: {error.msg}")
        return None

print(load('{"level": 2,}'))
print(load('{"level": 2}'))
```

```text output
строка 1, знак 12: Illegal trailing comma before end of object
None
{'level': 2}
```

`try` пробует выполнить блок, `except` ловит ошибку названного вида. Подробно о них — в отдельном модуле.

```quiz py-q-554
Почему `{'level': 2}` не читается, хотя это обычный словарь Python?
- [ ] Не хватает запятой
- [ ] Числа нужно писать строкой
- [x] В JSON строки пишут только в двойных кавычках
> Не собирай JSON руками из f-строки. `dumps` расставит всё сам.
```

## Проверить, что внутри

Текст разобрался, но это ещё не значит, что в нём то, что нужно.

```python run
import json

record = json.loads('{"level": "2"}')
print("level" in record)
print(record["level"] * 3)
```

```text output
True
222
```

Ключ на месте, а уровень — строка. Вместо шести вышло `222`. Проверяй и наличие, и тип.

```python run
def problems(save):
    """Список того, что не так с сохранением."""
    if not isinstance(save, dict):
        return ["нужен объект"]
    found = []
    if type(save.get("level")) is not int:
        found.append("level: нужно целое число")
    if not isinstance(save.get("items"), list):
        found.append("items: нужен список")
    return found

print(problems({"level": 2, "items": []}))
print(problems({"level": "2"}))
print(problems([1, 2]))
```

```text output
[]
['level: нужно целое число', 'items: нужен список']
['нужен объект']
```

```quiz py-q-555
Почему для уровня стоит `type(...) is int`, а не `isinstance`?
- [x] `True` для `isinstance` тоже целое число, а уровнем быть не должно
- [ ] Так быстрее
- [ ] `isinstance` не знает `int`
> `isinstance(True, int)` вернёт `True`. Редкая, но настоящая ловушка.
```

```predict py-q-556
Что выведет программа?
---
save = {"items": None}
print(save.get("items", []))
print(save.get("items") or [])
= None
= []
> Ключ есть, и в нём `None`, поэтому запасное значение `get` не сработало. А `or` заменил и `None`.
```

## Два сохранения Рена

Старые файлы хранили уровень строкой. Напишем загрузку, которая понимает оба вида и всегда возвращает новый.

```python run
import json

VERSION = 2

def upgrade(save):
    """Привести старое сохранение к нынешнему виду."""
    save = dict(save)
    if save.get("version", 1) < 2:
        save["level"] = int(save["level"])
        save.setdefault("items", [])
        save["version"] = 2
    return save

old = '{"level": "7"}'
new = '{"version": 2, "level": 7, "items": ["карта"]}'

for text in (old, new):
    save = upgrade(json.loads(text))
    print(save["version"], save["level"] + 1, save["items"])
```

```text output
2 8 []
2 8 ['карта']
```

```quiz py-q-557
Зачем в файле поле `version`?
- [ ] Чтобы файл был длиннее
- [ ] Его требует JSON
- [x] Чтобы знать, какие переделки нужны этому файлу
> Формат ещё не раз изменится, а старые сохранения у людей останутся.
```

```order
Собери безопасное сохранение: сначала во временный файл, потом замена.
1. text = json.dumps(save)
2. temporary = path.with_suffix(".tmp")
3. temporary.write_text(text, encoding="utf-8")
4. temporary.replace(path)
> Если питание пропадёт посреди записи, старый файл останется целым.
```

```work
Формат живёт дольше программы
Через год сохранения откроет новая версия. Поэтому внутрь кладут номер версии и читают поля через `get`. И даты: JSON их не знает, договариваются на строку вида `2026-12-30T09:00:00Z`.
```

## Что запомнить

- `json.dumps` делает из данных текст, `json.loads` — данные из текста. Без `s` — сразу с файлом.
- Кортеж вернётся списком, ключи-числа — строками. Множества и даты превращай сам.
- `ensure_ascii=False` сохраняет кириллицу, `indent=2` — для людей.
- Битый текст даёт `JSONDecodeError`: лови его.
- После разбора проверяй наличие полей и их типы.
- В файл клади номер версии.
