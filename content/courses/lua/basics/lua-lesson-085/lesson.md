# Тестирование модуля

Проверим модуль отдельно от остальной программы.

## Архив Горизонта

Чтобы проверить расчёт топлива, приходилось запускать всю станцию.

```lua run
local function make_fuel(sensor)
    return {
        low = function() return sensor() < 10 end,
    }
end

assert(make_fuel(function() return 5 end).low() == true)
assert(make_fuel(function() return 50 end).low() == false)
assert(make_fuel(function() return 10 end).low() == false)
print("модуль проверен")
```

```text output
модуль проверен
```

Модулю дают подставной датчик. Проверяют обе стороны условия и границу. Настоящее оборудование не нужно.

```quiz lua-q-138
Какие значения проверить для условия sensor() < 10?
- [x] Меньше, больше и ровно 10
- [ ] Только 5
- [ ] Только 100
> Граница проверяется отдельно.
```

## Считать провалы

```lua run
local function check(name, got, want)
    if got ~= want then
        print("провал:", name, got, want)
        return 1
    end
    return 0
end

local failed = check("a", 1 + 1, 2) + check("b", 2 * 2, 5)
print("провалов", failed)
```

```text output
провал:	b	4	5
провалов	1
```

Функция-проверка называет, что именно не совпало.

```quiz lua-q-139
Что полезнее в сообщении о провале?
- [x] Имя проверки, что получили и что ждали
- [ ] Слово «ошибка»
- [ ] Номер версии
> Так сразу видно место.
```

## Найди ошибку

```lua run
local function low(v) return v < 10 end
local ok = low(5) == true and low(50) == false
print(ok, low(10))
```

```text output
true	false
```

Всё проходит, но граница не в тесте: `low(10)` никто не проверял. Добавь её в проверку.

```bug lua-q-1853
Все проверки зелёные, хотя модуль сломан. Какая строка ничего не проверяет?
---
local function low(level) return level > 10 end
local function test_low()
    local result = low(5)
    assert(result == low(5)) <-
end
test_low()
print("прошло")
> Функцию сравнили с ней самой. Ожидаемое значение пишут руками: `assert(result == true)`.
```

## Что запомнить

- Модуль проверяют с подставными зависимостями.
- Проверяют обе стороны и границу.
- Сообщение называет ожидаемое и полученное.
