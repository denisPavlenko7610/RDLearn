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

```compare lua
local actions = {open = open, close = close}
local action = actions[command]
if action then action() end
=== python
actions = {"open": open, "close": close}
action = actions.get(command)
if action is not None:
    action()
> Здесь open и close — функции без аргументов. В таблице храним сами функции. Вызываем одну из них только после проверки ключа.
=== javascript typescript
const actions = new Map([["open", open], ["close", close]]);
actions.get(command)?.();
> Map возвращает undefined для неизвестной команды. Оператор ?.() пропускает вызов в этом случае.
=== java
Map<String, Runnable> actions = Map.of("open", this::open, "close", this::close);
Runnable action = actions.get(command);
if (action != null) action.run();
> Ссылки на методы позволяют отложить вызов до выбора команды. Неизвестной строке соответствует null.
=== csharp
var actions = new Dictionary<string, Action> { ["open"] = Open, ["close"] = Close };
if (actions.TryGetValue(command, out var action)) action();
> TryGetValue одновременно проверяет ключ и достаёт делегат. В Lua достаточно проверить результат чтения таблицы.
=== cpp
std::map<std::string, void(*)()> actions{{"open", open}, {"close", close}};
auto it = actions.find(command);
if (it != actions.end()) it->second();
> Здесь open и close — функции без аргументов. В таблице храним сами функции. Вызываем одну из них только после проверки ключа.
=== c
void (*actions[])(void) = {openDoor, closeDoor};
if (command >= 0 && command < 2) actions[command]();
> Здесь команда — целое число. Индекс 0 открывает дверь, 1 закрывает. Проверка границ защищает от обращения за пределы массива.
=== php
$actions = ['open' => $open, 'close' => $close];
if (isset($actions[$command])) $actions[$command]();
> В массиве лежат замыкания. isset проверяет наличие обработчика до вызова.
=== go
actions := map[string]func(){"open": open, "close": close}
if action, ok := actions[command]; ok { action() }
> Здесь open и close — функции без аргументов. В таблице храним сами функции. Вызываем одну из них только после проверки ключа.
=== kotlin
val actions = mapOf("open" to ::open, "close" to ::close)
actions[command]?.invoke()
> Здесь open и close — функции без аргументов. В таблице храним сами функции. Вызываем одну из них только после проверки ключа.
=== swift
let actions: [String: () -> Void] = ["open": open, "close": close]
actions[command]?()
> Здесь open и close — функции без аргументов. В таблице храним сами функции. Вызываем одну из них только после проверки ключа.
=== rust
let actions = std::collections::HashMap::from([("open", open as fn()), ("close", close as fn())]);
if let Some(action) = actions.get(command) { action(); }
> Для команды типа &str проверяем наличие указателя на функцию через Some. Неизвестная команда ничего не запускает.
```

```work
Справка пишется сама
В таблице рядом с функцией держат описание: `heal = { run = …, about = "лечит героя" }`. Команда `/help` проходит по таблице и печатает. Добавил команду, и справка уже знает о ней.
```

## Что запомнить

- Таблица вместо длинной цепочки.
- Неизвестное имя проверяют.
- Диспетчер передаёт аргументы дальше.
