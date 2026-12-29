# Идемпотентность

Сделаем повтор безопасным.

## Архив Горизонта

Сообщение о поставке дошло дважды, и склад посчитал вдвое.

```lua run
local seen, stock = {}, 0

local function apply(event)
    if seen[event.id] then
        return "повтор"
    end
    seen[event.id] = true
    stock = stock + event.count
    return "принято"
end

print(apply({id = "a1", count = 5}))
print(apply({id = "a1", count = 5}))
print(stock)
```

```text output
принято
повтор
5
```

Операция идемпотентна, если повтор не меняет результат. Для этого событию дают постоянный идентификатор и помнят обработанные.

```quiz lua-q-164
Что происходит при повторе события с тем же id?
- [x] Ничего не меняется
- [ ] Учитывается ещё раз
- [ ] Ошибка
> Идентификатор уже в seen.
```

## Установка вместо прибавления

```lua run
local state = {light = false}
local function set_light(value)
    state.light = value
end

set_light(true)
set_light(true)
print(state.light)
```

```text output
true
```

«Установить» безопасно повторять, «переключить» и «прибавить» — нет.

```quiz lua-q-165
Что безопаснее повторить?
- [x] Установить свет во включённое положение
- [ ] Переключить свет
- [ ] Прибавить к запасу
> Повтор установки даёт тот же результат.
```

## Найди ошибку

```lua run
local seen, total = {}, 0
local function apply(e)
    total = total + e.count
    seen[e.id] = true
end
apply({id = 1, count = 2})
apply({id = 1, count = 2})
print(total)
```

```text output
4
```

Отметку ставят, но не проверяют. Проверь `seen[e.id]` до прибавления.

## Что запомнить

- Повторы случаются.
- Идентификатор события защищает.
- Проверяют до изменения.
