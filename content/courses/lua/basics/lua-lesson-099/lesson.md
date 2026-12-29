# Диагностика по шагам

Оставим след, по которому видно, где программа сошла с пути.

## Архив Горизонта

Итог отличался на единицу, и никто не знал, на каком шаге.

```lua run
local trace = {}

local function step(name, value)
    table.insert(trace, name .. "=" .. value)
    return value
end

local total = step("start", 10)
total = step("add", total + 5)
total = step("half", total // 2)
print(table.concat(trace, ", "))
```

```text output
start=10, add=15, half=7
```

Трасса — список шагов с промежуточными значениями. По ней находят первый шаг, где значение неверно.

```quiz lua-q-166
Что искать в трассе?
- [x] Первый шаг с неверным значением
- [ ] Самый последний шаг
- [ ] Самую длинную строку
> Ошибка начинается там.
```

## Делить пополам

```lua run
local expected = {10, 15, 7}
local got = {10, 15, 8}
for i = 1, #expected do
    if expected[i] ~= got[i] then
        print("расхождение на шаге", i)
        break
    end
end
```

```text output
расхождение на шаге	3
```

Сравнивают ожидаемую и полученную трассу. Первое расхождение указывает на виновную строку.

```quiz lua-q-167
Почему важно именно первое расхождение?
- [x] Дальнейшие могут быть следствием
- [ ] Оно самое большое
- [ ] Остальные не печатаются
> Причина раньше следствий.
```

## Найди ошибку

```lua run
local trace = {}
local function step(v) table.insert(trace, v) end
step(1)
step(2)
trace = {}
print(#trace)
```

```text output
0
```

Трассу очистили перед выводом. Печатай до сброса.

```predict lua-q-1993
Ожидалось 5, 10, 13. Что запишет трасса?
---
local trace = {}
local function step(name, value)
    trace[#trace + 1] = name .. "=" .. value
    return value
end
local x = step("вход", 5)
x = step("вдвое", x * x)
x = step("плюс 3", x + 3)
print(table.concat(trace, ", "))
= вход=5, вдвое=25, плюс 3=28
> Первое расхождение на втором шаге: вместо удвоения число умножили само на себя. Третий шаг ошибся следом.
```

## Что запомнить

- Трасса — значения по шагам.
- Ищут первое расхождение.
- Трассу читают до очистки.
