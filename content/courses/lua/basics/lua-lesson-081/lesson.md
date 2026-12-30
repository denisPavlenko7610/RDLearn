# require

Разложим программу по файлам и подключим нужный.

## Архив Горизонта

Один файл на две тысячи строк открывали все и сразу. Правки затирали друг друга.

Файл-модуль возвращает таблицу, а `require` выполняет его и отдаёт эту таблицу. В окружении этого курса `require` не дан, поэтому пример запускай на своём компьютере. `package.preload` здесь заменяет отдельный файл:

```lua
package.preload["pumps"] = function()
    local pumps = {}
    function pumps.start(name)
        return "запущен " .. name
    end
    return pumps
end

local pumps = require("pumps")
print(pumps.start("A"))
```

```text
запущен A
```

В настоящем проекте код из функции лежит в файле `pumps.lua`, а имя в `require` — это имя файла без расширения.

```quiz lua-q-130
Что возвращает require?
- [x] То, что вернул файл-модуль
- [ ] Всегда true
- [ ] Имя файла
> Модуль отдаёт значение через return.
```

## Зависимости явно

```lua run
local function make_report(pumps)
    return {
        line = function(name)
            return pumps.start(name) .. "."
        end,
    }
end

local fake = {start = function(name) return "тест " .. name end}
print(make_report(fake).line("A"))
```

```text output
тест A.
```

Если часть получает модуль параметром, в проверке вместо настоящего можно дать подставной.

```quiz lua-q-131
Зачем передавать модуль параметром?
- [x] Чтобы подставить другой в проверке
- [ ] Чтобы ускорить require
- [ ] Без этого нельзя вызвать функцию
> Код не привязан к конкретному файлу.
```

## Найди ошибку

```lua run
local function load_module()
    local m = {}
    function m.hello() return "привет" end
end

local m = load_module()
print(m)
```

```text output
nil
```

Модуль забыл `return m`, и подключающий получает `nil`. Добавь `return m` в конце.

```bug lua-q-1813
Модуль подключили, но вместо таблицы пришло true. Какая строка в конце файла pumps.lua должна быть другой?
---
local pumps = {}
function pumps.start(name)
    return "запущен " .. name
end
print(pumps) <-
> Последней строкой файла должно быть `return pumps`. Когда файл ничего не вернул, `require` отдаёт `true`.
```

```work
Папка рассказывает о проекте
`enemies/bat.lua`, `ui/shop.lua`, `data/items.lua`: новичок находит нужное без вопросов. В Roblox вместо файлов модули внутри дерева, а с Rojo это снова обычные файлы, и их можно держать в Git.
```

## Что запомнить

- Модуль возвращает таблицу.
- `require` выполняет файл и отдаёт результат.
- Зависимости удобно передавать параметром.
