# Копирование

Скопируем таблицу на один уровень и на всю глубину.

## Архив Горизонта

Копию настроек изменили, а вместе с ней изменился оригинал: внутри была ещё таблица.

```lua run
local function shallow(t)
    local copy = {}
    for k, v in pairs(t) do
        copy[k] = v
    end
    return copy
end

local a = {name = "A", limits = {max = 5}}
local b = shallow(a)
b.name = "B"
b.limits.max = 9
print(a.name, a.limits.max)
```

```text output
A	9
```

Поверхностная копия копирует только верхний уровень: вложенные таблицы общие. `pairs` обходит все ключи.

```quiz lua-q-122
Что общего у поверхностной копии с оригиналом?
- [x] Вложенные таблицы
- [ ] Строки и числа верхнего уровня
- [ ] Ничего
> Таблица внутри копируется по ссылке.
```

## Глубокая копия

```lua run
local function deep(t)
    if type(t) ~= "table" then return t end
    local copy = {}
    for k, v in pairs(t) do
        copy[k] = deep(v)
    end
    return copy
end

local a = {limits = {max = 5}}
local b = deep(a)
b.limits.max = 9
print(a.limits.max, b.limits.max)
```

```text output
5	9
```

Функция копирует и вложенные таблицы, вызывая сама себя. Таблицы, ссылающиеся друг на друга по кругу, так копировать нельзя: потребуется запоминать уже скопированное.

```quiz lua-q-123
Когда простая глубокая копия не годится?
- [x] Когда таблицы ссылаются по кругу
- [ ] Когда значений больше десяти
- [ ] Когда ключи строки
> Рекурсия не остановится.
```

## Найди ошибку

```lua run
local a = {list = {1}}
local b = {list = a.list}
table.insert(b.list, 2)
print(#a.list)
```

```text output
2
```

Копия получила тот же список. Скопируй сам `list`.

```predict lua-q-1773
Копия сделана на один уровень. Что напечатает программа?
---
local base = {level = 1, tags = {"a"}}
local copy = {}
for k, v in pairs(base) do copy[k] = v end
copy.level = 2
copy.tags[1] = "z"
copy.tags = {"новый"}
print(base.level, base.tags[1], copy.tags[1])
= 1	z	новый
> Изменение внутри общей таблицы видно обоим. А присваивание `copy.tags` заменило поле только у копии.
```

## Что запомнить

- Поверхностная копия делит вложенное.
- Глубокая копирует рекурсивно.
- Циклические ссылки требуют учёта.
