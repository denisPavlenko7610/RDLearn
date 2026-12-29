# Замыкания

Пусть функция помнит переменные места, где она была создана.

## Архив Горизонта

Марку нужен был счётчик для каждой двери, а глобальная переменная была одна.

```lua run
local function counter()
    local n = 0
    return function()
        n = n + 1
        return n
    end
end

local door = counter()
print(door(), door(), door())
```

```text output
1	2	3
```

Замыкание — функция вместе с переменными, которые она взяла из окружающего кода. `n` не исчезла после возврата из `counter`: на неё ссылается внутренняя функция.

```quiz lua-q-072
Почему n не пропадает после завершения counter()?
- [x] Её использует возвращённая функция
- [ ] Она глобальная
- [ ] Lua копирует значение в print
> Переменная живёт, пока на неё кто-то ссылается.
```

## Настройка при создании

```lua run
local function make_fee(rate)
    return function(weight)
        return weight * rate
    end
end

local cheap, costly = make_fee(1), make_fee(5)
print(cheap(10), costly(10))
```

```text output
10	50
```

Одна заготовка даёт разные функции: каждая запомнила свою `rate`.

```quiz lua-q-073
Чему равно costly(2)?
- [x] 10
- [ ] 2
- [ ] 5
> Умножает на запомненную пятёрку.
```

## Найди ошибку

```lua run
local functions = {}
local i = 1
while i <= 3 do
    functions[i] = function() return i end
    i = i + 1
end
print(functions[1](), functions[3]())
```

```text output
4	4
```

Все функции смотрят на одну переменную `i`, а она уже равна 4. Объяви копию внутри тела: `local j = i`.

```fill lua-q-1523
Каждая кнопка должна помнить свой номер. Что поставить в тело цикла while?
---
local buttons, i = {}, 1
while i <= 3 do
    [[local number = i|number = i|local i = i + 1]]
    buttons[i] = function() return number end
    i = i + 1
end
> Глобальная `number` одна на всех, и кнопки запомнят последнее значение. В цикле `for` переменная на каждом шаге новая, там копия не нужна.
```

## Что запомнить

- Замыкание помнит внешние переменные.
- Каждый вызов заготовки создаёт новое состояние.
- Функции в цикле могут делить одну переменную.
