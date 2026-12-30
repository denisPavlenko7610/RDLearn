# Простой цикл событий

Соберём обработчики, очередь и лимит в один маленький диспетчер.

## Архив Горизонта

Симулятору смены нужен был один порядок: пришло событие, нашли обработчик, выполнили, взяли следующее.

```lua run
local handlers = {}
local queue = {}

local function on(name, handler)
    handlers[name] = handler
end

local function emit(name)
    table.insert(queue, name)
end

local function run(limit)
    local done = 0
    while #queue > 0 and done < limit do
        local name = table.remove(queue, 1)
        local handler = handlers[name]
        if handler then
            handler()
        else
            print("пропущено", name)
        end
        done = done + 1
    end
    return done
end

on("start", function() print("старт"); emit("check") end)
on("check", function() print("проверка") end)
emit("start")
emit("smoke")
print(run(10))
```

```text output
старт
пропущено	smoke
проверка
3
```

`on` регистрирует обработчик, `emit` ставит событие в очередь, `run` разбирает. Обработчик «start» добавил «check», и оно выполнилось после всего, что уже стояло в очереди.

```quiz lua-q-058
Почему «проверка» напечаталась после «пропущено smoke»?
- [x] check встал в конец очереди после smoke
- [ ] check выполняется медленнее
- [ ] Порядок случайный
> Очередь разбирают по порядку.
```

## Ошибка в обработчике

```lua run
local function safe(handler)
    local ok = pcall(handler)
    if not ok then
        print("обработчик упал")
    end
end

safe(function() error("сбой") end)
safe(function() print("следующий работает") end)
```

```text output
обработчик упал
следующий работает
```

Если один обработчик падает, диспетчер должен жить дальше. Ошибку при этом записывают.

```quiz lua-q-059
Зачем оборачивать обработчик в pcall?
- [x] Чтобы один сбой не останавливал всю очередь
- [ ] Чтобы обработчик работал быстрее
- [ ] Без этого его нельзя вызвать
> Сбой одного не должен быть сбоем всех.
```

## Найди ошибку

```lua run
local queue = {"a"}
local done = 0
while #queue > 0 and done < 3 do
    local name = queue[1]
    done = done + 1
end
print(done, #queue)
```

```text output
3	1
```

Событие прочитали, но не убрали из очереди, поэтому оно обрабатывалось снова. Бери через `table.remove(queue, 1)`.

```pairs lua-q-1453
Соедини часть диспетчера и её обязанность.
таблица handlers = помнит, кто отвечает на событие
список queue = хранит порядок событий
функция emit = ставит событие в очередь и сразу возвращается
лимит в run = не даёт цепочке событий длиться вечно
> По такой схеме устроены игровые циклы, браузеры и серверы.
```

```work
Ты уже внутри него
В движках этот цикл написан за тебя: `love.update(dt)` или `Heartbeat` вызывают твой код каждый кадр. Скорость умножают на `dt`, время кадра. Забыл, и на быстром компьютере герой летает.
```

## Что запомнить

- `on`, `emit` и `run` — три части диспетчера.
- Событие убирают из очереди.
- Сбой обработчика не останавливает очередь.
