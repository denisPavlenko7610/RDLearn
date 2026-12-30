# Чтение и запись JSON

Цель — сохранить структуру и проверить её после чтения.

## Архив Горизонта

В двух сохранениях один и тот же прогресс. В старом файле уровень пришёл строкой вместо числа.

## Сохранение текстом

```python run
import json
save = {"level": 2, "items": ["ключ"]}
text = json.dumps(save, ensure_ascii=False)
print(json.loads(text)["items"][0])
```

```text output
ключ
```

JSON хранит объекты с текстовыми ключами, массивы, числа, строки, логические значения и null. Сериализация — перевод данных в текст, разбор — обратное действие. dumps работает со строкой результата, loads принимает строку. ensure_ascii=False оставляет кириллицу читаемой. После разбора проверь форму и типы. bool в Python наследуется от int, поэтому для строгой проверки целого числа можно применить type(value) is int.

```quiz py-q-167
Что произойдёт с кортежем при JSON-кодировании и обратном чтении?
- [x] Вернётся список
- [ ] Сохранится кортеж
- [ ] Вернётся строка
> JSON-массив читается как список.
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

```fill py-q-168
Выбери пропущенную часть.
---
text = json.[[dumps|loads]]({"level": 2})
> Наличие ключа не подтверждает его тип. Проверь, что level имеет тип int.
```

## Найди ошибку

```python run
import json
record = json.loads('{"level": "2"}')
print("level" in record)
```

```text output
True
```

Наличие ключа не подтверждает его тип. Проверь, что level имеет тип int.

```work
Формат живёт дольше программы
Через год сохранения откроет новая версия. Поэтому внутрь кладут номер версии и читают поля через `get`. И даты: JSON их не знает, договариваются на строку вида `2026-12-30T09:00:00Z`.
```

## Что запомнить

- JSON-массив читается как список.
