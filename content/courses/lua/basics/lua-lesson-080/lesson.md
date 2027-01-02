# Метатаблицы

Узнаем, как таблица может «подставить» значения, которых в ней нет.

## Архив Горизонта

Десять панелей копировали одни и те же настройки, и правка добралась только до девяти.

Метатаблица — вторая таблица, задающая поведение первой. Поле `__index` говорит, где искать отсутствующий ключ. В окружении этого курса `setmetatable` не дан, поэтому пример выполни на своём компьютере:

```lua
local defaults = {color = "серый", size = 2}
local panel = setmetatable({size = 5}, {__index = defaults})
print(panel.color, panel.size)
```

```text
серый	5
```

Своё поле `size` имеет приоритет, а `color` берётся из `defaults`. Изменение `defaults` сразу видно всем панелям.

```quiz lua-q-128
Откуда берётся panel.color?
- [x] Из таблицы по __index
- [ ] Копируется при создании
- [ ] Из глобальных переменных
> __index спрашивают, когда своего поля нет.
```

То же без метатаблицы делает функция:

```lua run
local defaults = {color = "серый", size = 2}
local panel = {size = 5}

local function get(key)
    local value = panel[key]
    if value == nil then
        return defaults[key]
    end
    return value
end

print(get("color"), get("size"))
```

```text output
серый	5
```

```quiz lua-q-129
Почему проверяют value == nil, а не not value?
- [x] false тоже настоящее значение
- [ ] Так короче
- [ ] nil нельзя сравнить
> not value заменило бы и false.
```

## Найди ошибку

```lua run
local defaults = {enabled = true}
local panel = {enabled = false}
local value = panel.enabled or defaults.enabled
print(value)
```

```text output
true
```

Выключенная панель получила `true`: `or` считает `false` отсутствием. Проверяй `== nil`.

```predict lua-q-1803
Поле есть, но в нём false. Что вернёт каждый способ?
---
local defaults = {sound = true}
local panel = {sound = false}
local first = panel.sound or defaults.sound
local second = panel.sound
if second == nil then second = defaults.sound end
print(first, second)
= true	false
> `__index` ведёт себя как второй способ: заглядывает в запасную таблицу только при `nil`.
```

```compare lua
local defaults = {size = 2}
local panel = setmetatable({}, {__index = defaults})
defaults.size = 4
print(panel.size)
=== python
from collections import ChainMap
defaults = {"size": 2}
panel = ChainMap({}, defaults)
defaults["size"] = 4
print(panel["size"])
> ChainMap ищет ключ по очереди в двух словарях. Запись panel["size"] = 5 добавила бы собственное значение в первый словарь.
=== javascript typescript
const defaults = { size: 2 };
const panel = Object.create(defaults);
defaults.size = 4;
console.log(panel.size);
> Объект defaults служит прототипом. Пока у panel нет собственного поля size, чтение находит текущее значение в прототипе.
=== java
var panel = new HashMap<String, Integer>();
int size = panel.getOrDefault("size", defaults.get("size"));
> Общий словарь передаёт запасное значение при чтении. Если настройки изменятся позже, для нового результата выражение нужно вычислить снова.
=== csharp
int size = panel.TryGetValue("size", out var own) ? own : defaults["size"];
> Для двух словарей явно выбираем источник размера. Даже ноль считается собственным значением.
=== cpp
int size = panel.contains("size") ? panel.at("size") : defaults.at("size");
> В C++20 проверка contains не добавляет запись в словарь. Пока ключ отсутствует, берём текущий размер из defaults.
=== c
int size = panel.has_size ? panel.size : defaults.size;
> Флаг в структуре показывает, задано ли поле. Так можно отличить явно заданный ноль от отсутствующего размера.
=== php
$size = $panel["size"] ?? $defaults["size"];
> Оператор ?? берёт запасное значение, если ключа нет или его значение равно null. Собственный ноль сохраняется.
=== go
size, ok := panel["size"]
if !ok { size = defaults["size"] }
> Второй результат чтения карты отличает отсутствующий ключ от собственного размера 0.
=== kotlin
val size = panel["size"] ?: defaults.getValue("size")
> Если чтение вернуло null, берём размер из общих настроек. Для числового нуля запасное значение не понадобится.
=== swift
let size = panel["size"] ?? defaults.size
> Если словарь панели не содержит ключа, берём размер из структуры общих настроек.
=== rust
let size = panel.get("size").unwrap_or_else(|| &defaults["size"]);
> Для двух карт с числовыми значениями get возвращает Option. При отсутствии ключа замыкание получает ссылку на общий размер.
```

```work
Так устроено наследование в Lua
`setmetatable(panel, { __index = defaults })`: не нашёл у себя, посмотрел там. На этой строке держатся все классы в Lua. Осторожно с таблицами внутри общих значений: они общие по-настоящему.
```

## Что запомнить

- `__index` подставляет отсутствующее.
- Своё значение важнее.
- `false` — тоже значение.
