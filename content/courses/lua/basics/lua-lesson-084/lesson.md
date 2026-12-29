# Циклические зависимости

Узнаем, что бывает, когда два модуля нуждаются друг в друге.

## Архив Горизонта

Модуль дверей звал модуль тревоги, а тот снова двери. Запуск зависал на ошибке.

```lua
package.preload["doors"] = function()
    local alarm = require("alarm")
    return {name = "двери", alarm = alarm}
end
package.preload["alarm"] = function()
    local doors = require("doors")
    return {name = "тревога", doors = doors}
end

print(pcall(require, "doors") == true)
```

```text
false
```

Каждый ждёт другого, и Lua 5.4 останавливается с ошибкой о переполнении стека. Решение: вынести общее в третий модуль или передавать зависимость параметром после загрузки.

```quiz lua-q-136
Как разорвать цикл модулей?
- [x] Вынести общее или передать зависимость позже
- [ ] Вызвать require дважды
- [ ] Увеличить память
> Ни один не должен ждать другого при загрузке.
```

## Связать после создания

```lua run
local function make_doors()
    local doors = {state = "закрыты"}
    function doors.open()
        doors.state = "открыты"
    end
    return doors
end

local function make_alarm(doors)
    return {fire = function() doors.open(); return doors.state end}
end

print(make_alarm(make_doors()).fire())
```

```text output
открыты
```

Двери не знают о тревоге. Тревоге дали двери параметром. Зависимость идёт в одну сторону.

```quiz lua-q-137
Кто здесь от кого зависит?
- [x] Тревога от дверей
- [ ] Двери от тревоги
- [ ] Оба друг от друга
> Направление одно.
```

## Найди ошибку

```lua run crash
local function a() return 1 + b() end
function b() return 1 + a() end

a()
```

Функции вызывают друг друга без конца. Переполнение стека — признак такого круга.

## Что запомнить

- Два модуля не должны ждать друг друга.
- Общее выносят отдельно.
- Зависимость передают в одну сторону.
