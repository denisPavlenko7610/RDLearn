# Валидация

Отклоним неверную строку с понятной причиной.

## Архив Горизонта

Позывной «; DROP TABLE» принимали как имя.

```lua run
local function callsign(text)
    if #text < 2 or #text > 12 then
        return nil, "длина"
    end
    if not string.match(text, "^[A-Za-z0-9_-]+$") then
        return nil, "символы"
    end
    return text
end

print(callsign("Kai_7"))
print(callsign("x"))
print(callsign("Kai 7"))
```

```text output
Kai_7
nil	длина
nil	символы
```

Проверяют длину и набор знаков. Шаблон с `^` и `$` описывает всю строку целиком. Разрешают известное, а не запрещают плохое.

```quiz lua-q-182
Что надёжнее: список запрещённых или разрешённых знаков?
- [x] Разрешённых
- [ ] Запрещённых
- [ ] Всё равно
> О незнакомом вредном знаке список запретов не знает.
```

## Причина отказа

```lua run
local function check(value)
    if value == "" then return false, "пусто" end
    return true
end

local ok, why = check("")
print(ok, why)
```

```text output
false	пусто
```

Причина помогает человеку исправить ввод, а программе — записать его в журнал.

```quiz lua-q-183
Зачем возвращать причину отказа?
- [x] Чтобы было что исправить
- [ ] Чтобы функция выглядела длиннее
- [ ] Без неё Lua не вернёт false
> Отказ без объяснения трудно устранить.
```

## Найди ошибку

```lua run
local function valid(text)
    return string.match(text, "%w+") ~= nil
end

print(valid("!!abc!!"))
```

```text output
true
```

Без `^` и `$` хватает одного куска из букв. Привяжи шаблон к краям.

## Что запомнить

- Проверяют длину и знаки.
- Шаблон привязывают к краям.
- Причину отказа называют.
