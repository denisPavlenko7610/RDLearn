# Диспетчеризация

Выберем действие по имени через таблицу вместо цепочки `if`.

## Архив Горизонта

Список команд рос, а `elseif` растянулся на два экрана.

```lua run
local actions = {
    open = function() return "открыто" end,
    close = function() return "закрыто" end,
}

local function run(name)
    local action = actions[name]
    if not action then
        return "неизвестная команда"
    end
    return action()
end

print(run("open"))
print(run("dance"))
```

```text output
открыто
неизвестная команда
```

Таблица связывает имя и функцию. Новая команда — новая строка, а `run` не меняется.

```quiz lua-q-104
Что меняется при добавлении команды?
- [x] Только таблица actions
- [ ] Функция run
- [ ] Весь файл
> Диспетчер остаётся прежним.
```

## Аргументы команды

```lua run
local actions = {
    add = function(a, b) return a + b end,
    mul = function(a, b) return a * b end,
}

local function apply(name, a, b)
    local action = actions[name]
    return action and action(a, b) or "нет"
end

print(apply("add", 2, 3), apply("mul", 2, 3))
```

```text output
5	6
```

Диспетчер передаёт аргументы дальше, не зная, что делает функция.

```quiz lua-q-105
Что проверить перед вызовом actions[name]?
- [x] Что функция существует
- [ ] Что имя короткое
- [ ] Что аргументы чётные
> Неизвестное имя даст nil.
```

## Найди ошибку

```lua run crash
local actions = {open = function() return "ok" end}
print(actions["close"]())
```

Команды нет, вызывается `nil`. Проверь `actions[name]`.

```predict lua-q-1683
Команда существует, но её результат — false. Что напечатает диспетчер?
---
local actions = {
    locked = function() return false end,
}
local function run(name)
    local action = actions[name]
    return action and action() or "нет команды"
end
print(run("locked"))
= нет команды
> Приём `a and b or c` снова подвёл: результат ложен, и подставился запасной ответ. Здесь нужен `if not action then`.
```

```work
Справка пишется сама
В таблице рядом с функцией держат описание: `heal = { run = …, about = "лечит героя" }`. Команда `/help` проходит по таблице и печатает. Добавил команду, и справка уже знает о ней.
```

## Что запомнить

- Таблица вместо длинной цепочки.
- Неизвестное имя проверяют.
- Диспетчер передаёт аргументы дальше.
