# Настройки модуля

Зададим значения по умолчанию и позволим их менять.

## Архив Горизонта

Порог тревоги был вбит числом в десяти местах.

```lua run
local function new_monitor(options)
    options = options or {}
    local limit = options.limit
    if limit == nil then limit = 8 end

    return function(value)
        return value > limit
    end
end

print(new_monitor()(9), new_monitor({limit = 20})(9))
```

```text output
true	false
```

Настройка передаётся таблицей. Отсутствующие поля получают значения по умолчанию. Так порог меняют в одном месте.

```quiz lua-q-134
Что вернёт new_monitor()(9) при пороге по умолчанию 8?
- [x] true
- [ ] false
- [ ] nil
> 9 больше 8.
```

## Проверять настройки

```lua run
local function new_monitor(options)
    local limit = options.limit or 8
    assert(type(limit) == "number", "limit должен быть числом")
    return limit
end

local ok, why = pcall(new_monitor, {limit = "много"})
print(ok)
```

```text output
false
```

Неверную настройку лучше отклонить при создании, а не получить странную ошибку позже.

```quiz lua-q-135
Когда проверять настройки?
- [x] При создании
- [ ] При каждом вызове
- [ ] Никогда
> Ошибка проявится рядом с причиной.
```

## Найди ошибку

```lua run crash
local function new_monitor(options)
    return options.limit or 8
end

print(new_monitor())
```

Без аргумента `options` равен `nil`, и чтение поля падает. Начни с `options = options or {}`.

```fill lua-q-1833
Настройку silent могут передать как false. Как подставить значение по умолчанию true?
---
local silent = options.silent
[[if silent == nil then silent = true end|silent = silent or true|if not silent then silent = true end]]
> Два других способа превращают честное `false` в `true`: выключить настройку станет невозможно.
```

```work
Числа отдают дизайнеру
Скорость, урон, цена лежат в `config.lua` отдельно от кода. Их крутят десять раз на дню, не открывая логику. При загрузке проверяют имена: опечатка `sped` иначе тихо станет `nil`.
```

## Что запомнить

- Настройки передают таблицей.
- Отсутствующие поля заполняют по умолчанию.
- Проверяют при создании.
