# Кеш модулей

Узнаем, почему модуль выполняется один раз.

## Архив Горизонта

Счётчик подключений показывал один, хотя модуль подключали три части.

```lua
package.preload["counter"] = function()
    print("модуль загружается")
    return {value = 0}
end

local a = require("counter")
local b = require("counter")
a.value = 5
print(b.value, a == b)
```

```text
модуль загружается
5	true
```

Второй `require` не выполняет файл снова: результат лежит в `package.loaded`. Все подключившие получают одну и ту же таблицу, поэтому состояние модуля общее.

```quiz lua-q-132
Сколько раз выполнится файл модуля при трёх require?
- [x] Один
- [ ] Три
- [ ] Ни разу
> Результат кешируется.
```

## Тот же приём своими руками

```lua run
local cache = {}
local loads = 0

local function get(name)
    if cache[name] == nil then
        loads = loads + 1
        cache[name] = {name = name}
    end
    return cache[name]
end

print(get("a") == get("a"), loads)
```

```text output
true	1
```

Кеш — таблица «имя → результат». Вычисление делается только при первом обращении.

```quiz lua-q-133
Что будет, если кешировать значение false?
- [x] Проверка == nil сохранит кеш, а not cache[name] повторит загрузку
- [ ] Ничего особенного
- [ ] Ошибка
> false — тоже значение.
```

## Найди ошибку

```lua run
local cache = {}
local loads = 0
local function get(name)
    if not cache[name] then
        loads = loads + 1
        cache[name] = false
    end
    return cache[name]
end

get("x")
get("x")
print(loads)
```

```text output
2
```

`false` считается отсутствием, и загрузка повторилась. Сравнивай с `nil`.

```pairs lua-q-1823
Соедини действие и то, что произойдёт с модулем в кеше.
первый require("pumps") = файл выполняется, результат запоминается
второй require("pumps") = возвращается та же таблица
запись из package.loaded стёрли = следующий require выполнит файл заново
> Последний приём используют, чтобы перечитать исправленный модуль без перезапуска программы.
```

```work
Правлю, а ничего не меняется
Файл изменили, `require` отдаёт старое: оно уже в памяти. Во время разработки сбрасывают `package.loaded[name] = nil`. Это же свойство используют нарочно: один общий модуль настроек на всю программу.
```

## Что запомнить

- `require` выполняет файл один раз.
- Модуль и его состояние общие.
- Кеш проверяют через `== nil`.
