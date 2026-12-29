# Запуск во внешней среде

Подготовим сценарий к чужой программе и проверим его у себя.

## Архив Горизонта

Сценарий проверили только на столе и отдали сразу на станцию.

```lua run
local fake_host = {
    log = function(text) print("[fake]", text) end,
    pressure = function() return 9 end,
}

local function script(host)
    if host.pressure() > 8 then
        host.log("тревога")
    else
        host.log("норма")
    end
end

script(fake_host)
```

```text output
[fake]	тревога
```

Сценарий получает хост параметром. У себя подставляют `fake_host`, в настоящей программе — настоящий. Различия между средами остаются в одном объекте.

```quiz lua-q-158
Зачем нужен fake_host?
- [x] Проверить сценарий без настоящей программы
- [ ] Ускорить сценарий
- [ ] Заменить Lua
> Настоящий хост недоступен при разработке.
```

## Чек-лист перед запуском

```lua run
local checks = {
    {"версия Lua", true},
    {"нужные функции есть", true},
    {"проверен на подставном хосте", false},
}

for _, item in ipairs(checks) do
    print((item[2] and "[x] " or "[ ] ") .. item[1])
end
```

```text output
[x] версия Lua
[x] нужные функции есть
[ ] проверен на подставном хосте
```

Перед отправкой проверяют версию, доступные функции и поведение на подставном хосте.

```quiz lua-q-159
Что проверить прежде всего?
- [x] Версию и доступные функции хоста
- [ ] Цвет редактора
- [ ] Число комментариев
> От них зависит, запустится ли код.
```

## Найди ошибку

```lua run
local host = {pressure = function() return 9 end}
local function script(h)
    return h.pressure > 8
end
print(pcall(script, host))
```

```text output
false	lesson.lua:3: attempt to compare number with function
```

Функцию сравнили с числом, забыв скобки. Пиши `h.pressure() > 8`.

```bug lua-q-1953
Проверка на подставном хосте прошла, а на станции сценарий упал. Какая строка обходит адаптер?
---
local function script(host)
    local level = host.pressure()
    if level > 8 then
        host.log("тревога")
        station.siren(true) <-
    end
end
> `station` взяли из глобального имени, а не из `host`. В подставном хосте такой вызов не виден, пока тест не дойдёт до тревоги.
```

## Что запомнить

- Хост передают параметром.
- Проверяют на подставном.
- Перед запуском сверяют версию и функции.
