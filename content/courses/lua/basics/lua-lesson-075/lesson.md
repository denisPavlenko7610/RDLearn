# Обратный вызов

Отдадим функцию, которую вызовут позже, когда придёт время.

## Архив Горизонта

Зоя проверяла связь в цикле и не отвечала на остальное, пока не дождётся ответа.

```lua run
local queue = {}

local function request(name, on_done)
    table.insert(queue, function()
        on_done("ответил " .. name)
    end)
end

request("склад", function(reply) print(reply) end)
print("запрос отправлен")
for _, task in ipairs(queue) do task() end
```

```text output
запрос отправлен
ответил склад
```

Callback — функция, которую передают, чтобы её вызвали по готовности. Запрос только записывает задачу; ответ обрабатывается позже.

```quiz lua-q-118
Когда вызывается on_done?
- [x] Когда задачу из очереди выполнят
- [ ] Сразу в request
- [ ] Никогда
> request лишь сохраняет функцию.
```

```quiz lua-q-119
Почему «запрос отправлен» печатается раньше ответа?
- [x] Ответ обрабатывается после
- [ ] Lua печатает строки в обратном порядке
- [ ] print ждёт
> Callback выполняется позже.
```

## Ошибки в обратном вызове

```lua run
local function run(callback)
    local ok = pcall(callback, "данные")
    if not ok then print("сбой в callback") end
end

run(function() error("x") end)
run(function(data) print(data) end)
```

```text output
сбой в callback
данные
```

Чужой callback может упасть, поэтому его вызывают под `pcall`.

## Найди ошибку

```lua run
local saved
local function request(on_done)
    saved = on_done
end

request(function() print("готово") end)
print("конец")
```

```text output
конец
```

Callback сохранили и забыли вызвать. Где-то должен быть `saved()`.

```order lua-q-1753
Программа отправила запрос и передала callback. Что происходит дальше?
1. request кладёт функцию в очередь
2. программа печатает «запрос отправлен»
3. ответ готов, задачу достают из очереди
4. callback получает ответ и печатает его
> Между первым и четвёртым шагом программа свободна и может заниматься другими делами.
```

## Что запомнить

- Callback вызывают по готовности.
- Сохранённую функцию нужно вызвать.
- Чужие callback защищают.
